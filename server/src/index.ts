import express from 'express';
import { getHealth } from './health';

const app = express();
const port = Number(process.env.PORT) || 3000;

app.get('/api/health', (_req, res) => {
  res.json(getHealth(process.env));
});

app.listen(port, () => {
  console.log(`Thahaka listening on http://localhost:${port}`);
});
