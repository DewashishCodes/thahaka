import fs from 'node:fs';
const SR = 16000;
function readWav(f) {
  const b = fs.readFileSync(f);
  let o = 12;
  while (o < b.length) { const id = b.toString('ascii', o, o + 4); const len = b.readUInt32LE(o + 4); if (id === 'data') { const s = new Float32Array(len / 2); for (let i = 0; i < s.length; i++) s[i] = b.readInt16LE(o + 8 + i * 2) / 32768; return s; } o += 8 + len; }
  throw new Error('no data chunk');
}
const noise = (sec, amp) => Float32Array.from({ length: sec * SR }, () => (Math.random() * 2 - 1) * amp);
const gain = (x, g) => x.map((v) => v * g);
function claps(sec) { // dense random clap transients
  const x = noise(sec, 0.004);
  for (let t = 0; t < sec * SR; t += Math.floor(SR / 25 * (0.5 + Math.random()))) {
    const len = 80 + Math.floor(Math.random() * 120), a = 0.3 + Math.random() * 0.4;
    for (let i = 0; i < len && t + i < x.length; i++) x[t + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / 40);
  }
  return x;
}
const speech = readWav('speech.wav'), haha = readWav('haha.wav');
const parts = [['room', noise(8, 0.004)], ['speech', gain(speech, 1)], ['room', noise(3, 0.004)], ['haha', gain(haha, 1.5)], ['room', noise(3, 0.004)], ['applause', claps(5)], ['room', noise(4, 0.004)], ['speech2', gain(speech.subarray(0, SR * 8), 1)], ['room', noise(5, 0.004)]];
let t = 0; const total = parts.reduce((a, [, x]) => a + x.length, 0); const out = new Float32Array(total);
for (const [name, x] of parts) { out.set(x, t); if (name !== 'room') console.log(`${name.padEnd(9)} ${(t / SR).toFixed(1)}–${((t + x.length) / SR).toFixed(1)} s`); t += x.length; }
const buf = Buffer.alloc(44 + total * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + total * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(total * 2, 40);
out.forEach((v, i) => buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
fs.writeFileSync('composite.wav', buf);
console.log(`total ${(total / SR).toFixed(1)} s`);
