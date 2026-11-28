// Refresh mid-recording -> Home shows "Last set recover karein?" -> recover -> audio plays.
import path from 'node:path';
import { here, launch, makeWav, sleep } from './harness.mjs';

const wav = path.join(here, 't2.wav');
makeWav(wav, [{ sec: 12, kind: 'noise', amp: 0.004 }, { sec: 60, kind: 'noise', amp: 0.1 }]);
const b = await launch({ wav, port: 9335, profile: path.join(here, 'profile-t2') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
try {
  await b.goto('http://localhost:3000/record');
  await b.waitFor(`document.body.innerText.includes('START')`, 15000);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  await sleep(20000);
  await b.reload(); // crash / refresh mid-set
  await b.goto('http://localhost:3000/');
  await b.waitFor(`document.body.innerText.includes('Last set recover karein?')`, 5000);
  check('recovery prompt after refresh', true, (await b.eval(`document.querySelector('[role=alert]').innerText.split(String.fromCharCode(10)).join(' | ')`)));
  await b.click('Haan, recover karo');
  await b.waitFor(`location.pathname.startsWith('/set/')`, 5000);
  check('opens recovered set', true);
  const audio = await b.eval(`(async () => { for (let i = 0; i < 20 && !document.querySelector('audio'); i++) await new Promise(r => setTimeout(r, 200)); const a = document.querySelector('audio'); if (!a) return null; await new Promise(r => setTimeout(r, 1500)); return { dur: a.duration, err: a.error?.code ?? null }; })()`);
  check('recovered audio ~15-20 s', audio && audio.err === null && audio.dur >= 14 && audio.dur <= 21, JSON.stringify(audio));
  await b.waitFor("!!document.querySelector('section[aria-label=Summary]')", 90000);
  check('recovered set analysed', true);
  await b.goto('http://localhost:3000/');
  await sleep(800);
  check('prompt gone, set listed', !(await b.text()).includes('recover karein') && (await b.text()).includes('Untitled set'));
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 400));
} finally {
  console.log('--- console ---\n' + b.logs.join('\n'));
  b.close();
}
