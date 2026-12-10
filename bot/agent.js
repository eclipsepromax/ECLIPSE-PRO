import 'dotenv/config';
import http from 'http';
import { redeem } from './redeem.js';

const PORT = 7100;
const TOKEN = process.env.REDEEM_AGENT_TOKEN || '';

http.createServer(async (req, res) => {
  const j = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.method !== 'POST' || req.url !== '/redeem') return j({ status: 'error', text: 'nf' }, 404);
  if (TOKEN && req.headers['x-agent-key'] !== TOKEN) return j({ status: 'error', text: 'unauth' }, 401);
  let body = '';
  for await (const c of req) body += c;
  let code = '';
  try { code = String(JSON.parse(body).code || '').trim(); } catch {}
  if (!code) return j({ status: 'error', text: 'no code' }, 400);
  console.log('redeem', code);
  const out = await redeem(code);
  console.log('->', out.status);
  j({ status: out.status, text: out.text });
}).listen(PORT, '127.0.0.1', () => console.log('agent on', PORT));
