// Record the composite clip through the fake mic, STOP, auto-analysis, then inspect stored frames per segment.
import fs from 'node:fs';
import path from 'node:path';
import { here, launch, sleep } from './harness.mjs';

// Prepend 13 s of room so the room check + countdown don't eat the clip.
const src = fs.readFileSync(path.join(here, process.env.CLIPFILE ?? 'composite.wav'));
const sr = src.readUInt32LE(24);
const pre = Buffer.alloc(13 * sr * 2);
for (let i = 0; i < pre.length / 2; i++) pre.writeInt16LE(Math.round((Math.random() * 2 - 1) * 0.004 * 32767), i * 2);
const data = Buffer.concat([pre, src.subarray(44)]);
const hdr = Buffer.from(src.subarray(0, 44)); hdr.writeUInt32LE(36 + data.length, 4); hdr.writeUInt32LE(data.length, 40);
const wav = path.join(here, 't6.wav');
fs.writeFileSync(wav, Buffer.concat([hdr, data]));
const clipSec = (src.length - 44) / 2 / sr;

const b = await launch({ wav, port: 9340, profile: path.join(here, 'profile-t8') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
try {
  if (process.env.BLOCK_MODEL) await b.block(['*/models/yamnet/*']);
  await b.goto('http://localhost:3000/record');
  await b.waitFor(`document.body.innerText.includes('START')`, 15000);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  await sleep((clipSec + 1) * 1000);
  await b.click('STOP');
  await b.waitFor(`location.pathname.startsWith('/set/')`, 10000);
  const sawProgress = await b.waitFor(`document.body.innerText.includes('Laughs dhoondh rahe hain')`, 5000).catch(() => false);
  check('progress step shown', sawProgress);
  const t0 = Date.now();
  await b.waitFor(`document.body.innerText.includes('Laughs') && !document.body.innerText.includes('dhoondh')`, 240000);
  const setId = await b.eval(`location.pathname.split('/')[2]`);
  const a = await b.eval(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('thahaka'); r.onsuccess = () => res(r.result); r.onerror = rej; });
    const get = (store, key) => new Promise(r => { const q = db.transaction(store).objectStore(store).get(key); q.onsuccess = () => r(q.result); });
    const all = (store) => new Promise(r => { const q = db.transaction(store).objectStore(store).getAll(); q.onsuccess = () => r(q.result); });
    const an = await get('analyses', ${JSON.stringify(setId)}); const set = await get('sets', ${JSON.stringify(setId)});
    const laughs = (await all('laughs')).filter(l => l.setId === ${JSON.stringify(setId)});
    db.close();
    return { status: set.status, dur: set.durationSec, base: an.baselineDb, detector: an.detector, backend: an.backend, tookMs: an.tookMs, frames: an.frames, laughs };
  })()`);
  check('status ready', a.status === 'ready', `${a.detector}/${a.backend}, ${a.dur.toFixed(1)} s audio analysed in ${(a.tookMs / 1000).toFixed(1)} s, baseline ${a.base.toFixed(1)}`);
  // Clip segments shifted by recording start (~13 s of wav before START -> recording starts ~13.5 s in, so clip starts ~ -0.5 s)
  const off = 13 - (await Promise.resolve(13.5));
  const segs = JSON.parse(process.env.SEGS ?? '{"speech":[8,26.1],"haha":[29.1,34.4],"applause":[37.4,42.4],"speech2":[46.4,54.4],"room":[0,7]}');
  for (const [name, [s, e]] of Object.entries(segs)) {
    const fr = a.frames.filter((_, i) => i * 0.48 >= s + off + 0.5 && i * 0.48 + 0.96 <= e + off - 0.5);
    const mean = (k) => (fr.reduce((x, f) => x + f[k], 0) / Math.max(1, fr.length)).toFixed(2);
    const max = (k) => Math.max(...fr.map((f) => f[k])).toFixed(2);
    console.log(`  ${name.padEnd(9)} frames=${String(fr.length).padStart(3)}  speech ${mean('speech')}  laugh mean ${mean('laugh')} max ${max('laugh')}  applause mean ${mean('applause')} max ${max('applause')}  dB ${mean('db')}`);
  }
  console.log('  laughs: ' + JSON.stringify(a.laughs.map((l) => [l.start, l.end, l.kind, l.uncertain])));
  const plot = await b.eval(`!!document.querySelector('canvas[role=img]')`);
  check('laugh plot rendered on set page', plot);
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 600));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
