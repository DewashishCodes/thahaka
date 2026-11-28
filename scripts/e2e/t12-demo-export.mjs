import fs from 'node:fs';
import path from 'node:path';
import { here, launch, sleep } from './harness.mjs';
const dl = path.join(here, 'downloads');
fs.rmSync(dl, { recursive: true, force: true });
fs.mkdirSync(dl);
const b = await launch({ wav: path.join(here, 't6.wav'), port: 9344, profile: path.join(here, 'profile-t12') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
try {
  await b.cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
  await b.block(['*/models/yamnet/*']);
  await b.intercept(['*/api/health*', '*/api/transcribe*'], async (req) => {
    if (req.url.includes('/api/health')) return { status: 200, body: { stt: { bodhan: true, sarvam: false, groq: false }, llm: false, tts: false, sttDefault: 'bodhan' } };
    return { status: 200, body: { text: 'Bhai Bangalore ka traffic, matlab kya hi bolun', provider: 'bodhan', ms: 50 } };
  });
  await b.goto('http://localhost:3000/record');
  await b.waitFor(`document.body.innerText.includes('START')`, 30000);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  await sleep(35000);
  await b.click('STOP');
  await b.waitFor(`location.pathname.startsWith('/set/')`, 10000);
  await b.waitFor(`document.body.innerText.includes('Export for demo')`, 90000);
  await b.click('Export for demo');
  for (let i = 0; i < 30 && !fs.readdirSync(dl).some((f) => f.endsWith('.thahaka.json')); i++) await sleep(300);
  const file = fs.readdirSync(dl).find((f) => f.endsWith('.thahaka.json'));
  check('export downloaded', !!file, file ? `${file} ${Math.round(fs.statSync(path.join(dl, file)).size / 1024)} kB` : '');
  const data = JSON.parse(fs.readFileSync(path.join(dl, file), 'utf8'));
  check('export has report rows + audio', data.jokes.length > 0 && data.laughs.length > 0 && data.segments.length > 0 && data.audio.base64.length > 1000, `${data.jokes.length} jokes, ${data.laughs.length} laughs, ${data.segments.length} segments, ${data.audio.mime}`);
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 600));
} finally {
  b.close();
}
