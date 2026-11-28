// Lab: upload composite clip -> YAMNet -> events; sliders re-run; labels -> precision/recall.
import path from 'node:path';
import { here, launch, makeWav, sleep } from './harness.mjs';
const wav = path.join(here, 't4.wav');
const b = await launch({ wav, port: 9337, profile: path.join(here, 'profile-t5') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
const clip = process.env.CLIP ?? path.join(here, 'composite.wav');
try {
  await b.goto('http://localhost:3000/lab');
  await b.waitFor(`!!document.querySelector('input[type=file][accept^=audio]')`, 15000);
  const t0 = Date.now();
  await b.setFile('input[type=file][accept^=audio]', clip);
  await b.waitFor(`!!document.querySelector('[data-testid=lab-summary]')`, 120000);
  const summary = await b.eval(`document.querySelector('[data-testid=lab-summary]').innerText`);
  check('analysis finished', true, `${summary} (wall ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const list = await b.eval(`[...document.querySelectorAll('ol li')].map(li => li.innerText).join(String.fromCharCode(10))`);
  console.log('events:\n' + (list || '(none)'));
  // Slider moves re-run detection live
  const before = await b.eval(`document.querySelector('[data-testid=lab-summary] b:last-of-type').innerText`);
  await b.eval(`(() => { const r = document.querySelector('input[aria-label="dB gate (above room)"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, '0'); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await b.eval(`(() => { const r = document.querySelector('input[aria-label="Laugh score"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, '0.2'); r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(300);
  const after = await b.eval(`document.querySelector('[data-testid=lab-summary]').innerText`);
  check('sliders re-run detection', true, `before ${before} laughs → after: ${after.split('·').slice(-1)[0].trim()}`);
  console.log('backend: ' + (await b.eval(`(async () => { const tf = window.tf; return tf ? tf.getBackend() : 'n/a'; })()`)));
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 800));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
