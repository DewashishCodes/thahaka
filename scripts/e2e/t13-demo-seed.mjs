import path from 'node:path';
import { here, launch, sleep } from './harness.mjs';
const b = await launch({ wav: path.join(here, 't4.wav'), port: 9345, profile: path.join(here, 'profile-t13') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
try {
  await b.goto('http://localhost:3000/');
  await b.waitFor(`document.body.innerText.includes('Test bundle')`, 10000);
  check('home card shows the credit label', true);
  await b.goto('http://localhost:3000/set/demo');
  await b.waitFor(`!!document.querySelector('audio')`, 10000);
  await sleep(1500);
  const a = await b.eval(`(() => { const a = document.querySelector('audio'); return { src: a.getAttribute('src'), dur: a.duration, err: a.error?.code ?? null }; })()`);
  check('demo audio plays from /demo/demo-set.ogg', a.src === '/demo/demo-set.ogg' && a.err === null && a.dur > 30, JSON.stringify(a));
  const px = await b.eval(`(() => { const c = document.querySelector('canvas[role=img]'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; })()`);
  check('waveform drawn from bundled analysis', px > 2000, `${px} px`);
  console.log('  parts:', JSON.stringify(await b.eval(`({ summary: !!document.querySelector('section[aria-label=Summary]'), jokes: document.querySelectorAll('article[data-joke]').length, transcript: !!document.querySelector('section[aria-label=Transcript]') })`)));
  check('report renders (summary + jokes + transcript)', await b.eval(`!!document.querySelector('section[aria-label=Summary]') && document.querySelectorAll('article[data-joke]').length > 0 && !!document.querySelector('section[aria-label=Transcript]')`));
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 500));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
