// Tiny headless-Chrome harness over CDP with a fake mic fed from a WAV file.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** segments: [{sec, kind:'noise'|'clip'|'silence', amp}] -> 48 kHz mono PCM16 WAV */
export function makeWav(file, segments) {
  const sr = 48000;
  const total = segments.reduce((a, s) => a + Math.round(s.sec * sr), 0);
  const buf = Buffer.alloc(44 + total * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + total * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(total * 2, 40);
  let o = 44, n = 0;
  for (const s of segments) {
    const len = Math.round(s.sec * sr);
    for (let i = 0; i < len; i++, n++) {
      let x = 0;
      if (s.kind === 'noise') x = (Math.random() * 2 - 1) * s.amp;
      if (s.kind === 'clip') x = Math.sin((2 * Math.PI * 200 * n) / sr) > 0 ? 1 : -1; // full-scale square
      buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x * 32767))), o);
      o += 2;
    }
  }
  fs.writeFileSync(file, buf);
}

export async function launch({ wav, port = 9333, profile, deny = false }) {
  fs.rmSync(profile, { recursive: true, force: true });
  const proc = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    deny ? '--deny-permission-prompts' : '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
    `--use-file-for-fake-audio-capture=${wav.replaceAll('\\', '/')}%noloop`,
    '--autoplay-policy=no-user-gesture-required', '--no-first-run',
    ...(process.env.NO_SANDBOX ? ['--no-sandbox'] : []), 'about:blank',
  ], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.some((t) => t.type === 'page')) break; } catch {}
    await sleep(200);
  }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map(); const logs = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.consoleAPICalled') logs.push(`${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (msg.method === 'Fetch.requestPaused' && api.onPaused) api.onPaused(msg.params);
    if (msg.method === 'Runtime.exceptionThrown') logs.push(`EXCEPTION: ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  const api = {
    logs,
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'eval failed');
      return r.result?.result?.value;
    },
    async goto(url) { await send('Page.navigate', { url }); await sleep(800); },
    async reload() { await send('Page.reload', { ignoreCache: true }); await sleep(800); },
    /** Polls a boolean expression until true or timeout. */
    async waitFor(expr, timeoutMs = 15000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeoutMs) { if (await api.eval(expr).catch(() => false)) return true; await sleep(200); }
      throw new Error(`timeout waiting for: ${expr}`);
    },
    text: () => api.eval('document.body.innerText'),
    click: (label) => api.eval(`(() => { const el = [...document.querySelectorAll('button,a')].find(e => e.innerText.trim().includes(${JSON.stringify(label)})); if (!el) throw new Error('no button ${label}'); el.click(); return true; })()`),
    async setFile(selector, file) {
      await send('DOM.enable');
      const doc = await send('DOM.getDocument');
      const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector });
      await send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: [file] });
    },
    /** handler(request) -> {status, headers, body} | null (continue to the real server). */
    async intercept(patterns, handler) {
      api.onPaused = async (p) => {
        const r = await handler(p.request);
        if (!r) return send('Fetch.continueRequest', { requestId: p.requestId });
        const headers = Object.entries({ 'content-type': 'application/json', ...(r.headers ?? {}) }).map(([name, value]) => ({ name, value: String(value) }));
        send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: r.status, responseHeaders: headers, body: Buffer.from(typeof r.body === 'string' ? r.body : JSON.stringify(r.body)).toString('base64') });
      };
      await send('Fetch.enable', { patterns: patterns.map((urlPattern) => ({ urlPattern })) });
    },
    cdp: (method, params) => send(method, params),
    async block(patterns) { await send('Network.enable'); await send('Network.setBlockedURLs', { urls: patterns }); },
    close() { ws.close(); proc.kill(); },
  };
  return api;
}

export const here = path.dirname(fileURLToPath(import.meta.url));
