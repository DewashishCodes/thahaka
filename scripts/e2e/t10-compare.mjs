import path from 'node:path';
import { here, launch, sleep } from './harness.mjs';
const b = await launch({ wav: path.join(here, 't6.wav'), port: 9342, profile: path.join(here, 'profile-t10') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
let calls = 0;
try {
  await b.intercept(['*/api/health*', '*/api/transcribe*'], async (req) => {
    if (req.url.includes('/api/health')) return { status: 200, body: { stt: { bodhan: true, sarvam: false, groq: true }, llm: false, tts: false, sttDefault: 'bodhan' } };
    calls++;
    return { status: 200, body: { text: `chunk text ${calls}`, provider: 'bodhan', ms: 100 } };
  });
  await b.goto('http://localhost:3000/record');
  await b.waitFor(`document.body.innerText.includes('START')`, 15000);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  await sleep(40000);
  await b.click('STOP');
  await b.waitFor(`location.pathname.startsWith('/set/')`, 10000);
  await b.waitFor(`!!document.querySelector('section[aria-label=Transcript]')`, 120000);
  const setCalls = calls;
  await b.goto('http://localhost:3000/lab');
  await b.waitFor(`document.body.innerText.includes('Compare providers')`, 10000);
  await b.click('Compare providers');
  await b.waitFor(`document.querySelectorAll('select[aria-label="Set to compare"] option').length > 1`, 5000);
  await b.eval(`(() => { const s = document.querySelector('select[aria-label="Set to compare"]'); s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await b.waitFor(`[...document.querySelectorAll('article[data-provider]')].every(a => !a.innerText.includes('Transcribing'))  && document.querySelector('article[data-provider=groq]').innerText.includes('₹')`, 60000);
  const cols = await b.eval(`Object.fromEntries([...document.querySelectorAll('article[data-provider]')].map(a => [a.dataset.provider, a.innerText.split(String.fromCharCode(10)).join(' | ')]))`);
  for (const [k, v] of Object.entries(cols)) console.log(`  ${k}: ${v}`);
  check('bodhan + groq columns transcribed', /chunk text/.test(cols.bodhan) && /chunk text/.test(cols.groq));
  check('sarvam says key not set', /key not set/.test(cols.sarvam));
  check('cost and timing shown', /₹\d/.test(cols.bodhan) && /₹\d/.test(cols.groq));
  check('each provider got the chunks', calls - setCalls >= 2, `${calls - setCalls} compare calls`);
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 600));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
