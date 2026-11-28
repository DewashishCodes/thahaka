// Quiet room the whole time: "too far" banner early, then auto-stop after 90 s without speech.
import path from 'node:path';
import { here, launch, makeWav, sleep } from './harness.mjs';

const wav = path.join(here, 't3.wav');
makeWav(wav, [{ sec: 200, kind: 'noise', amp: 0.004 }]);
const b = await launch({ wav, port: 9334, profile: path.join(here, 'profile-t3') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
try {
  await b.goto('http://localhost:3000/record');
  await b.waitFor(`document.body.innerText.includes('START')`, 15000);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  const t0 = Date.now();
  await sleep(10000);
  check('too-far banner at ~10 s', (await b.text()).includes('Phone door hai, paas rakho.'));
  await sleep(25000);
  check('too-far banner gone after 30 s', !(await b.text()).includes('Phone door hai'));
  await b.waitFor(`location.pathname.startsWith('/set/')`, 75000);
  const secs = (Date.now() - t0) / 1000;
  check('auto-stopped and opened set page', secs > 88 && secs < 100, `after ${secs.toFixed(1)} s`);
} catch (e) {
  console.log('FAIL  ' + e.message);
} finally {
  console.log('--- console ---\n' + b.logs.join('\n'));
  b.close();
}
