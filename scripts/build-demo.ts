/**
 * Builds the committed demo set (PRD §13) from a set exported in the app.
 *
 *   1. Record the set in Thahaka, or upload the recording in Lab -> "Save as a set". Let the report finish (with keys).
 *   2. On the report, "Export for demo" -> put the *.thahaka.json file in demo-src/ (git-ignored).
 *   3. npm run build:demo -- --credit "Demo performer: <name>, used with permission"
 *
 * Writes client/public/demo/demo-set.json and demo-set.ogg (mono Opus, needs ffmpeg on PATH).
 * Only use consented recordings: the builder's own set, or a performer's written OK. No commercial specials.
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { DemoBundle } from '../shared/types';
import type { DemoExport } from '../client/src/sets';

const root = path.resolve(__dirname, '..');
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const fail = (msg: string): never => {
  console.error(`build-demo: ${msg}`);
  process.exit(1);
};

const credit = arg('credit')?.trim();
if (!credit) fail('--credit is required, e.g. --credit "Demo performer: Asha, used with permission" (PRD §13: consent first).');
// Optional: show part of the credit as a link, e.g. --link-text "Asha" --link-url "https://...".
const linkText = arg('link-text')?.trim();
const linkUrl = arg('link-url')?.trim();
if (linkText && !credit!.includes(linkText)) fail('--link-text must appear in --credit.');
if (linkUrl && !/^https:\/\//.test(linkUrl)) fail('--link-url must start with https://.');
const inDir = path.resolve(root, arg('in') ?? 'demo-src');
const outDir = path.resolve(root, arg('out') ?? 'client/public/demo');

const exports = fs.existsSync(inDir)
  ? fs
      .readdirSync(inDir)
      .filter((f) => f.endsWith('.thahaka.json'))
      .map((f) => path.join(inDir, f))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)
  : [];
const file = arg('file') ? path.resolve(root, arg('file')!) : exports[0];
if (!file) fail(`no *.thahaka.json in ${inDir}. Export one from a set's report first.`);
if (!arg('file') && exports.length > 1) console.log(`Using the newest export: ${path.basename(file!)} (pass --file to choose)`);

const data = JSON.parse(fs.readFileSync(file!, 'utf8')) as DemoExport;
if (!data.set || !Array.isArray(data.laughs) || !Array.isArray(data.jokes) || !data.audio?.base64) fail(`${file} is not a Thahaka export`);

// Audio -> mono Opus in Ogg, small enough to commit.
const ext = ({ 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' } as Record<string, string>)[data.audio.mime.split(';')[0]!] ?? 'bin';
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'thahaka-demo-')), `in.${ext}`);
fs.writeFileSync(tmp, Buffer.from(data.audio.base64, 'base64'));
fs.mkdirSync(outDir, { recursive: true });
const ogg = path.join(outDir, 'demo-set.ogg');
const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '32k', ogg], { stdio: 'inherit' });
if (ff.error) fail('ffmpeg not found on PATH. Install it (https://ffmpeg.org/download.html) and re-run.');
if (ff.status !== 0) fail('ffmpeg failed to transcode the audio.');

// Re-key everything to the fixed "demo" id.
const laughId = new Map(data.laughs.map((l, i) => [l.id, `demo-l${i + 1}`]));
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const bundle: Omit<DemoBundle, 'version'> = {
  label: credit!,
  ...(linkText && linkUrl ? { labelLink: { text: linkText, url: linkUrl } } : {}),
  audio: '/demo/demo-set.ogg',
  set: { ...data.set, id: 'demo', isDemo: true, status: 'ready' },
  laughs: data.laughs.map((l) => ({ ...l, id: laughId.get(l.id)!, setId: 'demo' })),
  segments: data.segments.map((s, i) => ({ ...s, id: `demo-s${i + 1}`, setId: 'demo' })),
  jokes: data.jokes.map((j) => ({ ...j, id: `demo-j${j.index}`, setId: 'demo', laughIds: j.laughIds.map((id) => laughId.get(id) ?? id) })),
  ...(data.analysis
    ? {
        analysis: (({ setId: _drop, ...a }) => ({
          ...a,
          frames: a.frames.map((f) => ({ laugh: r3(f.laugh), applause: r3(f.applause), speech: r3(f.speech), db: Math.round(f.db * 10) / 10 })),
        }))(data.analysis),
      }
    : {}),
};
const json = JSON.stringify(bundle);
const version = crypto.createHash('sha1').update(json).update(fs.readFileSync(ogg)).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(outDir, 'demo-set.json'), JSON.stringify({ version, ...bundle }, null, 1) + '\n');

const kb = (f: string) => `${Math.round(fs.statSync(f).size / 1024)} kB`;
console.log(`Demo set written to ${path.relative(root, outDir)}:`);
console.log(`  demo-set.json  ${kb(path.join(outDir, 'demo-set.json'))}  (${bundle.jokes.length} jokes, ${bundle.laughs.length} laughs, ${bundle.segments.length} segments)`);
console.log(`  demo-set.ogg   ${kb(ogg)}`);
console.log(`  label: ${credit}`);
