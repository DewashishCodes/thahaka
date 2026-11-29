import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import { commandRouter } from './command';
import { getHealth } from './health';
import { segmentRouter } from './segment';
import { transcribeRouter } from './transcribe';
import { ttsRouter } from './tts';

// npm start without Docker: read .env from the repo root if it exists (Docker passes env vars instead).
const envFile = path.resolve(__dirname, '../../.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const app = express();
const port = Number(process.env.PORT) || 3000;
// Same relative path from server/src (dev) and server/dist (bundle).
const clientDist = path.resolve(__dirname, '../../client/dist');
const indexHtml = path.join(clientDist, 'index.html');

// gzip text responses (JS, CSS, JSON, the YAMNet model.json); audio and WAV pass through.
app.use(compression());

app.get('/api/health', (_req, res) => {
  res.json(getHealth(process.env));
});

app.use(transcribeRouter());
app.use(segmentRouter());
app.use(ttsRouter());
app.use(commandRouter());

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'not_found' });
});

app.use(express.static(clientDist, { index: false }));

// SPA fallback: any other GET returns index.html so client routes survive a refresh.
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (!fs.existsSync(indexHtml)) {
    res.status(503).type('text').send('Client not built. Run `npm run build`, or use `npm run dev` and open http://localhost:5173.');
    return;
  }
  res.sendFile(indexHtml);
});

app.listen(port, () => {
  console.log(`Thahaka listening on http://localhost:${port}`);
});
