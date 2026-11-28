import fs from 'node:fs';
import path from 'node:path';
import { here, launch, sleep } from './harness.mjs';
fs.writeFileSync(path.join(here, 'labels.json'), JSON.stringify({ labels: [{ start: 29, end: 34.5 }, { start: 37.5, end: 42.5 }, { start: 100, end: 101 }] }));
const b = await launch({ wav: path.join(here, 't4.wav'), port: 9339, profile: path.join(here, 'profile-t7') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
const count = () => b.eval("Number(document.querySelector('[data-testid=lab-summary]').innerText.match(/([0-9]+) laughs/)[1])");
const slide = (label, v) => b.eval(`(() => { const r = document.querySelector('input[aria-label="${label}"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(r, '${v}'); r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
try {
  await b.goto('http://localhost:3000/lab');
  await b.waitFor(`!!document.querySelector('input[type=file][accept^=audio]')`, 15000);
  await b.setFile('input[type=file][accept^=audio]', path.join(here, 'composite.wav'));
  await b.waitFor(`!!document.querySelector('[data-testid=lab-summary]')`, 120000);
  await b.eval(`[...document.querySelectorAll('input[name=detector]')][1].click()`);
  await sleep(200);
  const energy = await count();
  check('energy detector finds loud stretches', energy >= 3, `${energy} events`);
  await slide('Energy gate (energy detector)', 30);
  await sleep(200);
  const strict = await count();
  check('raising the energy gate removes events live', strict < energy, `${energy} → ${strict}`);
  await slide('Energy gate (energy detector)', 12);
  await slide('Merge gap', 3);
  await sleep(200);
  const merged = await count();
  check('larger merge gap merges events', merged <= energy, `${energy} → ${merged}`);
  await b.setFile('input[type=file][accept="application/json"]', path.join(here, 'labels.json'));
  await b.waitFor(`!!document.querySelector('[data-testid=lab-score]')`, 3000);
  check('precision/recall from imported labels', true, await b.eval(`document.querySelector('[data-testid=lab-score]').innerText`));
  const canvasOk = await b.eval(`(() => { const c = document.querySelector('canvas[role=img]'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; })()`);
  check('plot drew pixels', canvasOk > 1000, `${canvasOk} px`);
} catch (e) {
  console.log('FAIL  ' + e.message);
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
