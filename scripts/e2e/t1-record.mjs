// Room check -> START -> speak -> clip -> STOP -> playback.
import path from 'node:path';
import { here, launch, makeWav, sleep } from './harness.mjs';

const wav = path.join(here, 't1.wav');
// Timeline from mic open: 0-10 room check (quiet), countdown ~3 s, then recording.
makeWav(wav, [
  { sec: 16, kind: 'noise', amp: 0.004 }, // quiet room ~ -53 dBFS
  { sec: 10, kind: 'noise', amp: 0.15 }, // "talking" ~ -21 dBFS
  { sec: 6, kind: 'clip' }, // shouting into the mic
  { sec: 20, kind: 'noise', amp: 0.004 },
]);

const b = await launch({ wav, profile: path.join(here, 'profile-t1') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
try {
  await b.goto((process.env.BASE ?? 'http://localhost:3000') + '/');
  await b.waitFor(`document.body.innerText.includes('Sample data')`);
  await b.click('Record a set');
  await b.waitFor(`document.body.innerText.includes('Room check')`, 5000);
  check('room check starts', true);
  await b.waitFor(`document.body.innerText.includes('START')`, 15000);
  const chip = await b.eval(`document.body.innerText.match(/Room: \\w+ · -?\\d+ dBFS/)?.[0]`);
  check('room chip after 10 s', /Room: OK/.test(chip ?? ''), chip);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  check('countdown then recording', true);
  // Recording starts ~13.5 s into the wav: talking 16-26, clipping 26-32.
  await sleep(9000);
  const meterTalking = await b.eval(`document.querySelector('[aria-label="Laugh meter"]').getAttribute('aria-valuenow')`);
  check('meter rises while talking', Number(meterTalking) > 40, `meter=${meterTalking}`);
  await sleep(6000);
  const t = await b.text();
  check('clipping banner', t.includes('Too loud, phone mic se door karo.'));
  const wake = await b.eval(`String(window.__wakeLockState ?? 'n/a')`);
  check('wake lock (info)', true, wake);
  await sleep(2000);
  await b.click('STOP');
  await b.waitFor(`location.pathname.startsWith('/set/')`, 10000);
  const setId = await b.eval(`location.pathname.split('/')[2]`);
  check('navigates to set page', setId && setId !== 'demo', setId);
  const info = await b.eval(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('thahaka'); r.onsuccess = () => res(r.result); r.onerror = rej; });
    const tx = db.transaction(['sets', 'chunks']);
    const set = await new Promise(r => { const q = tx.objectStore('sets').get(${JSON.stringify(setId)}); q.onsuccess = () => r(q.result); });
    const n = await new Promise(r => { const q = tx.objectStore('chunks').count(); q.onsuccess = () => r(q.result); });
    db.close();
    return { status: set.status, dur: set.durationSec, base: set.roomBaselineDb, chunks: n };
  })()`);
  check('set saved and analysing/ready', ['pending','analysing','ready'].includes(info.status), JSON.stringify(info));
  check('duration ~19-24 s', info.dur > 17 && info.dur < 26);
  check('>= 4 chunks (5 s each)', info.chunks >= 4);
  await b.waitFor(`!!document.querySelector('audio')`, 5000).catch(() => {});
  const audio = await b.eval(`(async () => { const a = document.querySelector('audio'); if (!a) return null; await new Promise(r => setTimeout(r, 1500)); return { dur: a.duration, err: a.error?.code ?? null, src: a.src.slice(0, 5) }; })()`);
  check('audio element plays back', audio && audio.err === null && audio.dur > 15, JSON.stringify(audio));
  console.log((await b.text()).slice(0, 400));
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 500));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !l.startsWith('debug')).join('\n'));
  b.close();
}
