// Phase 6: a set stopped while offline waits as "Processing when online", then analyses by itself on 'online'.
// Run with no keys against a built server on :3000.
import path from 'node:path';
import { here, launch, makeWav, sleep } from './harness.mjs';

const wav = path.join(here, 't14.wav');
makeWav(wav, [{ sec: 2, kind: 'silence' }]);
const b = await launch({ wav, port: 9348, profile: path.join(here, 'profile-t15') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
const offline = (on) =>
  b.cdp('Network.emulateNetworkConditions', { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

try {
  await b.cdp('Network.enable');
  await b.goto('http://localhost:3000/');
  await b.waitFor(`document.body.innerText.includes('Record a set')`);
  // A 20 s recording saved as if STOP was pressed: 'pending' with one WAV chunk.
  const id = await b.eval(`(async () => {
    const sr = 16000, n = sr * 20, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (Math.random() * 2 - 1) * (i % sr < sr / 2 ? 6000 : 300), true);
    const id = 'offline-test';
    const db = await new Promise((r) => { const q = indexedDB.open('thahaka'); q.onsuccess = () => r(q.result); });
    await new Promise((r) => {
      const t = db.transaction(['sets', 'chunks'], 'readwrite');
      t.objectStore('sets').put({ id, createdAt: Date.now(), languages: [], durationSec: 20, roomBaselineDb: -60, status: 'pending', isDemo: false, crowdSize: 5 });
      t.objectStore('chunks').put({ setId: id, seq: 0, blob: new Blob([buf], { type: 'audio/wav' }) });
      t.oncomplete = r;
    });
    db.close();
    return id;
  })()`);
  await offline(true);
  await sleep(300);
  check('navigator.onLine is false', (await b.eval('navigator.onLine')) === false);
  await b.eval(`history.pushState({}, '', '/set/${id}'); dispatchEvent(new PopStateEvent('popstate')); true`);
  await b.waitFor(`document.body.innerText.includes('Processing when online')`, 5000);
  check('offline set shows "Processing when online"', true);
  await sleep(1500);
  check('nothing ran while offline', !(await b.text()).includes('Finding laughs'));

  await offline(false);
  await b.waitFor(`document.body.innerText.includes('Finding laughs')`, 10000);
  check('analysis starts by itself on "online"', true);
  await b.waitFor(`!!document.querySelector('section[aria-label=Summary]')`, 60000);
  check('set reaches the report', true);
  const t = await b.text();
  check('crowd 5 -> "Low confidence, small room" shown', t.toLowerCase().includes('low confidence, small room'));
  check('no key -> transcript unavailable, report still renders', t.includes('Transcript unavailable (key not set)'));
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 800));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
