import Anthropic from '@anthropic-ai/sdk';
import { createServer } from 'node:http';

import { answer, createLimiter, validate } from './advisor.mjs';

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? '0.0.0.0';
const APP_KEY = process.env.APP_KEY ?? '';
const config = {
  model: process.env.MODEL ?? 'claude-opus-5-5',
  fallback: process.env.FALLBACK !== 'off',
};

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY o\'rnatilmagan. Kalit faqat serverda turadi, ilovaga kirmaydi.');
  process.exit(1);
}

const client = new Anthropic({ maxRetries: 2, timeout: 60_000 });
const allow = createLimiter();

const send = (res, status, data) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
};

function readBody(req, limit = 40_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

createServer(async (req, res) => {
  const url = req.url?.split('?')[0];
  if (req.method === 'GET' && url === '/health') return send(res, 200, { ok: true });
  if (req.method !== 'POST' || url !== '/chat') return send(res, 404, { error: 'not found' });

  if (APP_KEY && req.headers['x-app-key'] !== APP_KEY) return send(res, 401, { error: 'unauthorized' });
  // Nginx orqasida ishlaganda haqiqiy IP x-forwarded-for da keladi.
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',')[0].trim();
  if (!allow(ip)) return send(res, 429, { error: 'rate limited' });

  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    return send(res, 400, { error: 'bad json' });
  }
  const problem = validate(body);
  if (problem) return send(res, 400, { error: problem });

  try {
    const result = await answer(client, body, config);
    if (result.refused) return send(res, 200, { reply: null, refused: true });
    if (!result.reply) return send(res, 502, { error: 'empty reply' });
    return send(res, 200, { reply: result.reply });
  } catch (error) {
    // Foydalanuvchiga ichki tafsilot ko'rsatilmaydi.
    console.error('claude xatosi:', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
    return send(res, error instanceof Anthropic.RateLimitError ? 503 : 502, { error: 'upstream' });
  }
}).listen(PORT, HOST, () => console.log(`maslahatchi: http://${HOST}:${PORT} (${config.model})`));
