import path from 'node:path';
import { here, launch, makeWav } from './harness.mjs';
const wav = path.join(here, 't4.wav');
makeWav(wav, [{ sec: 2, kind: 'noise', amp: 0.01 }]);
const b = await launch({ wav, port: 9336, profile: path.join(here, 'profile-t4'), deny: true });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
try {
  await b.goto('http://localhost:3000/record');
  await b.waitFor(`document.body.innerText.includes('Mic ki permission chahiye')`, 8000);
  const t = await b.text();
  check('denied explainer shown', true);
  check('desktop + android steps', t.includes('Microphone → Allow') && t.includes('Site settings'));
  await b.click('Tab tak Demo set dekho');
  await b.waitFor(`location.pathname === '/set/demo'`, 3000);
  check('no not-found flash', !(await b.text()).includes('Set nahi mila'));
  await b.waitFor(`document.body.innerText.includes('Sample Open Mic')`, 5000);
  check('demo still usable', true);
} catch (e) { console.log('FAIL  ' + e.message); console.log((await b.text().catch(() => '')).slice(0, 300)); }
finally { b.close(); }
