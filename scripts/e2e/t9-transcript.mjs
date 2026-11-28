// Transcript flow with a fake provider intercepted in the browser (no real key needed).
import fs from 'node:fs';
import path from 'node:path';
import { here, launch, sleep } from './harness.mjs';

const MOCK = !process.env.NOKEY;
const wav = path.join(here, 't6.wav'); // 13 s room + composite clip (made by t6)
const b = await launch({ wav, port: 9341, profile: path.join(here, `profile-t9-${MOCK ? 'mock' : 'nokey'}`) });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
const log = [];
try {
  if (MOCK) {
    let n = 0;
    await b.intercept(['*/api/health*', '*/api/transcribe*'], async (req) => {
      if (req.url.includes('/api/health')) return { status: 200, body: { stt: { bodhan: true, sarvam: false, groq: false }, llm: false, tts: false, sttDefault: 'bodhan' } };
      n++;
      log.push(`${Date.now()} call ${n}`);
      if (n === 1) return { status: 429, headers: { 'retry-after': '1' }, body: { error: 'rate_limited', provider: 'bodhan' } };
      if (n === 3) return { status: 502, body: { error: 'provider_error', provider: 'bodhan', detail: 'HTTP 401' } };
      return { status: 200, body: { text: `नमस्ते दोस्तों ${n}`, textRoman: `namaste doston ${n}`, provider: 'bodhan', ms: 300 } };
    });
  }
  await b.goto('http://localhost:3000/record');
  await b.waitFor(`document.body.innerText.includes('START')`, 15000);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  await sleep(61000);
  await b.click('STOP');
  await b.waitFor(`location.pathname.startsWith('/set/')`, 10000);
  if (!MOCK) {
    await b.waitFor(`document.body.innerText.includes('Transcript unavailable (key not set)')`, 90000);
    check('no key: "Transcript unavailable (key not set)"', true);
    check('no key: laughs still shown', await b.eval(`!!document.querySelector('canvas[role=img]') && document.body.innerText.includes('Laughs')`));
  } else {
    const t0 = Date.now();
    await b.waitFor(`!!document.querySelector('section[aria-label=Transcript]') && !!document.querySelector('section[aria-label=Summary]')`, 120000);
    const lines = await b.eval(`[...document.querySelectorAll('section[aria-label=Transcript] li')].map(li => li.innerText.replace(String.fromCharCode(10), ' '))`);
    console.log('  transcript:', JSON.stringify(lines));
    console.log('  calls:', log.length, log.map((l) => l.split(' ').slice(1).join(' ')).join(', '));
    check('429 retried after Retry-After', log.length >= 3);
    check('Roman shown by default', lines.some((l) => l.includes('namaste doston')));
    check('502 without Retry-After -> untranscribed', lines.some((l) => l.includes('(untranscribed)')));
    await b.click('Original script');
    await sleep(200);
    check('original-script toggle', (await b.eval(`document.querySelector('section[aria-label=Transcript]').innerText`)).includes('नमस्ते'));
    await b.eval(`document.querySelectorAll('section[aria-label=Transcript] li button')[1].click()`);
    await sleep(800);
    const at = await b.eval(`document.querySelector('audio').currentTime`);
    check('tap a line seeks audio', at > 1, `currentTime=${at.toFixed(1)}`);
    const segs = await b.eval(`(async () => { const db = await new Promise(r => { const q = indexedDB.open('thahaka'); q.onsuccess = () => r(q.result); }); const all = await new Promise(r => { const q = db.transaction('segments').objectStore('segments').getAll(); q.onsuccess = () => r(q.result); }); db.close(); return all.filter(s => s.setId !== 'demo').map(s => [s.start, s.end, s.status]); })()`);
    console.log('  segments:', JSON.stringify(segs));
    check('every chunk <= 28 s', segs.every(([s, e]) => e - s <= 28.001));
  }
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 700));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
