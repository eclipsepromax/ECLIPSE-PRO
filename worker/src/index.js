import { tgWebhook, payWebhook, adminApprove, adminReject } from './tgbot.js';
import { REDEEM_UI } from './redeemadmin.js';
import { ADMIN_HTML as ADMIN_UI } from './admin.js';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type,authorization',
  'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS'
};
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
const html = (h) => new Response(h, { headers: { 'content-type': 'text/html;charset=utf-8' } });

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newKey() {
  const b = crypto.getRandomValues(new Uint8Array(15));
  const c = [...b].map(x => ALPHABET[x % ALPHABET.length]);
  return 'ECL-' + [0, 5, 10].map(i => c.slice(i, i + 5).join('')).join('-');
}
const norm = (k) => String(k || '').trim().toUpperCase().replace(/\s+/g, '');
const licId = (k) => 'lic:' + norm(k);
const adminOk = (req, env) => (req.headers.get('authorization') || '') === 'Bearer ' + env.ADMIN_PASS;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;

    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });

    /* ---------- public ---------- */

    if (p === '/api/activate' && req.method === 'POST') {
      const { key, deviceId, deviceLabel } = await req.json().catch(() => ({}));
      const k = norm(key);
      if (!k || !deviceId) return json({ error: 'key and deviceId required' }, 400);

      const raw = await env.LICENSES.get(licId(k));
      if (!raw) return json({ error: 'Invalid license key' }, 404);
      const lic = JSON.parse(raw);
      if (lic.revoked) return json({ error: 'License revoked' }, 403);

      const now = Date.now();
      if (lic.expiresAt && now > lic.expiresAt) return json({ error: 'License expired' }, 410);

      if (lic.deviceId && lic.deviceId !== deviceId) {
        return json({ error: 'Key already activated on another device' }, 409);
      }

      if (!lic.deviceId) {
        lic.deviceId = deviceId;
        lic.deviceLabel = deviceLabel || 'unknown';
        lic.activatedAt = now;
        lic.expiresAt = now + (lic.durationMs || 86400000);
        await env.LICENSES.put(licId(k), JSON.stringify(lic));
      }
      return json({ ok: true, expiresAt: lic.expiresAt });
    }

    if (p === '/api/verify' && req.method === 'POST') {
      const { key, deviceId } = await req.json().catch(() => ({}));
      const raw = await env.LICENSES.get(licId(key));
      if (!raw) return json({ ok: false, error: 'Invalid license key' }, 404);
      const lic = JSON.parse(raw);
      if (lic.revoked) return json({ ok: false, error: 'License revoked' }, 403);
      if (lic.deviceId !== deviceId) return json({ ok: false, error: 'Device mismatch' }, 409);
      if (Date.now() > lic.expiresAt) return json({ ok: false, error: 'License expired' }, 410);
      return json({ ok: true, expiresAt: lic.expiresAt });
    }

    
/* ---------- telegram bot ---------- */

const botOk = (req, env) => (req.headers.get('x-bot-key') || '') === env.BOT_KEY;
const normCode = (c) => String(c || '').replace(/[\s-]/g, '').toUpperCase();
const validCode = (c) => /^[A-Z0-9]{12,20}$/.test(c);

async function rateOk(env, tgId) {
  const k = 'rl:' + tgId;
  const n = parseInt((await env.LICENSES.get(k)) || '0');
  if (n >= 5) return false;
  await env.LICENSES.put(k, String(n + 1), { expirationTtl: 3600 });
  return true;
}

async function makeKey(env, extra) {
  const key = newKey();
  const lic = {
    key, createdAt: Date.now(), activatedAt: null, expiresAt: null,
    deviceId: null, deviceLabel: null, revoked: false,
    note: extra.note || 'telegram', source: 'telegram', durationMs: extra.durationMs || 86400000,
    tgId: extra.tgId || null, tgUser: extra.tgUser || null
  };
  await env.LICENSES.put(licId(key), JSON.stringify(lic));
  return key;
}

if (p === '/api/bot/redeem' && req.method === 'POST') {
if (!botOk(req, env)) return json({ error: 'unauthorized' }, 401);
const { code } = await req.json().catch(() => ({}));
if (!env.REDEEM_AGENT_URL) return json({ ok: false, error: 'agent_off' }, 503);
try {
const r = await fetch(env.REDEEM_AGENT_URL.replace(/\/$/, '') + '/redeem', {
method: 'POST',
headers: { 'content-type': 'application/json', 'x-agent-key': env.REDEEM_AGENT_TOKEN || '' },
body: JSON.stringify({ code: String(code || '') }),
signal: AbortSignal.timeout(45000)
});
const d = await r.json().catch(() => ({}));
return json({ ok: true, status: d.status || 'unknown', text: d.text || '' });
} catch {
return json({ ok: false, error: 'agent_down' }, 503);
}
}

if (p === '/api/bot/claim' && req.method === 'POST') {
  if (!botOk(req, env)) return json({ error: 'unauthorized' }, 401);
  const { code, tgId, tgUser } = await req.json().catch(() => ({}));
  const c = normCode(code);
  if (!validCode(c)) return json({ error: 'bad_format' }, 400);
  if (!(await rateOk(env, tgId))) return json({ error: 'rate' }, 429);

  const raw = await env.LICENSES.get('code:' + c);
  if (raw) {
    const rec = JSON.parse(raw);
    if (rec.state === 'used') return json({ error: 'used', at: rec.at }, 409);
    if (rec.state === 'pending' && Date.now() - rec.at < 15 * 60 * 1000) {
      if (rec.tgId === tgId) return json({ ok: true, claimId: rec.claimId, resumed: true });
      return json({ error: 'pending' }, 409);
    }
  }
  const claimId = crypto.randomUUID();
  await env.LICENSES.put('code:' + c, JSON.stringify({ state: 'pending', tgId, tgUser, claimId, at: Date.now() }));
  return json({ ok: true, claimId });
}

if (p === '/api/bot/finish' && req.method === 'POST') {
  if (!botOk(req, env)) return json({ error: 'unauthorized' }, 401);
  const { code, claimId, tgId, tgUser, note } = await req.json().catch(() => ({}));
  const c = normCode(code);
  const raw = await env.LICENSES.get('code:' + c);
  if (!raw) return json({ error: 'no_claim' }, 409);
  const rec = JSON.parse(raw);
  if (rec.claimId !== claimId) return json({ error: 'claim_mismatch' }, 409);
  if (rec.state === 'used' && rec.key) return json({ ok: true, key: rec.key, replay: true });

  const key = await makeKey(env, { note: note || ('tg:' + (tgUser || tgId)), tgId, tgUser });
  await env.LICENSES.put('code:' + c, JSON.stringify({ state: 'used', tgId, tgUser, claimId, at: Date.now(), key }));
  return json({ ok: true, key });
}

if (p === '/api/bot/reject' && req.method === 'POST') {
  if (!botOk(req, env)) return json({ error: 'unauthorized' }, 401);
  const { code, claimId, reason } = await req.json().catch(() => ({}));
  const c = normCode(code);
  const raw = await env.LICENSES.get('code:' + c);
  if (raw) {
    const rec = JSON.parse(raw);
    if (rec.claimId === claimId && rec.state !== 'used') await env.LICENSES.delete('code:' + c);
  }
  return json({ ok: true, reason: reason || null });
}

if (p === '/api/bot/gen' && req.method === 'POST') {
  if (!botOk(req, env)) return json({ error: 'unauthorized' }, 401);
  const { count = 1, note = 'manual' } = await req.json().catch(() => ({}));
  const n = Math.min(Math.max(parseInt(count) || 1, 1), 20);
  const keys = [];
  for (let i = 0; i < n; i++) keys.push(await makeKey(env, { note }));
  return json({ ok: true, keys });
}

if (p === '/api/bot/stats' && req.method === 'GET') {
  if (!botOk(req, env)) return json({ error: 'unauthorized' }, 401);
  const list = await env.LICENSES.list({ prefix: 'lic:' });
  let unused = 0, active = 0, expired = 0, revoked = 0;
  for (const k of list.keys) {
    const l = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
    if (l.revoked) revoked++;
    else if (l.expiresAt && Date.now() > l.expiresAt) expired++;
    else if (l.deviceId) active++;
    else unused++;
  }
  return json({ total: list.keys.length, unused, active, expired, revoked });
}

/* ---------- admin ---------- */

    if (p === '/admin') return html(ADMIN_UI);
if (p === '/api/tg/webhook' && req.method === 'POST') return tgWebhook(req, env, ctx);

if (p === '/admin/redeems') return html(REDEEM_UI);

if (p === '/api/admin/redeems' && req.method === 'GET') {
if (!adminOk(req, env)) return json({ error: 'unauthorized' }, 401);
const list = await env.LICENSES.list({ prefix: 'ord:' });
const pending = [];
let today = 0, rejected = 0;
const dayStart = new Date().setUTCHours(0, 0, 0, 0);
for (const k of list.keys) {
const o = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
if (o.state === 'pending' || o.state === 'await_code') pending.push(o);
else if (o.state === 'done' && o.approvedAt && o.approvedAt >= dayStart) today++;
else if (o.state === 'rejected' && o.rejectedAt && o.rejectedAt >= dayStart) rejected++;
}
pending.sort((a, b) => b.at - a.at);
return json({ pending, today, rejected });
}

if (p === '/api/admin/redeem/approve' && req.method === 'POST') {
if (!adminOk(req, env)) return json({ error: 'unauthorized' }, 401);
const { orderId } = await req.json().catch(() => ({}));
const r = await adminApprove(env, orderId);
return json(r, r.ok ? 200 : 400);
}

if (p === '/api/admin/redeem/reject' && req.method === 'POST') {
if (!adminOk(req, env)) return json({ error: 'unauthorized' }, 401);
const { orderId } = await req.json().catch(() => ({}));
const r = await adminReject(env, orderId);
return json(r, r.ok ? 200 : 400);
}

if (p === '/pay/webhook' && req.method === 'POST') return payWebhook(req, env);
if (p === '/pay/return') return html('<!doctype html><meta charset=utf-8><body style="font:14px system-ui;background:#07090e;color:#e9eef8;display:grid;place-items:center;height:100vh"><div>Payment complete. Telegram ki tirigi vellu - key akkada vastundi.</div>');

    if (p === '/api/admin/login' && req.method === 'POST') {
      const { pass } = await req.json().catch(() => ({}));
      return json({ ok: pass === env.ADMIN_PASS });
    }

    if (p.startsWith('/api/admin/')) {
      if (!adminOk(req, env)) return json({ error: 'unauthorized' }, 401);

      if (p === '/api/admin/stats' && req.method === 'GET') {
      const list = await env.LICENSES.list({ prefix: 'lic:' });
      let unused = 0, active = 0, expired = 0, revoked = 0;
      for (const k of list.keys) {
        const l = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
        if (l.revoked) revoked++;
        else if (l.expiresAt && Date.now() > l.expiresAt) expired++;
        else if (l.deviceId) active++;
        else unused++;
      }
      return json({ total: list.keys.length, unused, active, expired, revoked });
    }

    if (p === '/api/admin/restore' && req.method === 'POST') {
      const { key } = await req.json().catch(() => ({}));
      const raw = await env.LICENSES.get(licId(key));
      if (!raw) return json({ error: 'not found' }, 404);
      const lic = JSON.parse(raw);
      lic.revoked = false;
      await env.LICENSES.put(licId(key), JSON.stringify(lic));
      return json({ ok: true });
    }

    if (p === '/api/admin/bulk' && req.method === 'POST') {
      const { action, keys } = await req.json().catch(() => ({}));
      const list = Array.isArray(keys) ? keys : [];
      let n = 0;
      for (const k of list) {
        const id = licId(k);
        const raw = await env.LICENSES.get(id);
        if (!raw) continue;
        if (action === 'delete') { await env.LICENSES.delete(id); n++; continue; }
        const lic = JSON.parse(raw);
        if (action === 'revoke') lic.revoked = true;
        if (action === 'restore') lic.revoked = false;
        if (action === 'reset') { lic.deviceId = null; lic.deviceLabel = null; lic.activatedAt = null; lic.expiresAt = null; }
        await env.LICENSES.put(id, JSON.stringify(lic));
        n++;
      }
      return json({ ok: true, count: n });
    }

    if (p === '/api/admin/export' && req.method === 'GET') {
      const list = await env.LICENSES.list({ prefix: 'lic:' });
      const lines = ['key,status,device,expires,note,created'];
      for (const k of list.keys) {
        const l = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
        const st = l.revoked ? 'revoked' : (l.expiresAt && Date.now() > l.expiresAt ? 'expired' : (l.deviceId ? 'active' : 'unused'));
        lines.push([l.key, st, (l.deviceLabel || '').replace(/,/g, ' '), l.expiresAt ? new Date(l.expiresAt).toISOString() : '', (l.note || '').replace(/,/g, ' '), new Date(l.createdAt).toISOString()].join(','));
      }
      return new Response(lines.join('\n'), { headers: { 'content-type': 'text/csv;charset=utf-8', 'content-disposition': 'attachment; filename="eclipse-keys.csv"', ...CORS } });
    }

    if (p === '/api/admin/keys' && req.method === 'GET') {
        const list = await env.LICENSES.list({ prefix: 'lic:' });
        const out = [];
        for (const k of list.keys) {
          const raw = await env.LICENSES.get(k.name);
          if (raw) out.push(JSON.parse(raw));
        }
        out.sort((a, b) => b.createdAt - a.createdAt);
        return json(out);
      }

      if (p === '/api/admin/keys' && req.method === 'POST') {
const { count = 1, note = '', durationMs } = await req.json().catch(() => ({}));
const n = Math.min(Math.max(parseInt(count) || 1, 1), 50);
const dm = Math.min(Math.max(parseInt(durationMs) || 86400000, 3600000), 31536000000);
const made = [];
for (let i = 0; i < n; i++) {
const key = newKey();
const rec = { key, note, durationMs: dm, createdAt: Date.now(), activatedAt: null, expiresAt: null, deviceId: null, deviceLabel: null, revoked: false };
await env.LICENSES.put(licId(key), JSON.stringify(rec));
made.push(key);
}
return json({ keys: made });
}

    if (p === '/api/admin/key' && req.method === 'DELETE') {
      const { key } = await req.json().catch(() => ({}));
      await env.LICENSES.delete(licId(key));
      return json({ ok: true });
    }
}

  return json({ error: 'not found' }, 404);
  }
};

const ADMIN_HTML = `<!doctype html><html><head><meta charset="utf-8"><title>Eclipse Pro Admin</title>
<style>
body{font:13px/1.5 -apple-system,system-ui,sans-serif;background:#0b0d12;color:#e6ebf5;padding:20px;max-width:900px;margin:auto}
h1{font-size:16px;margin-bottom:12px}.row{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}
input,button{font:inherit;padding:7px 10px;border-radius:6px;border:1px solid #2b3345;background:#12161f;color:#e6ebf5}
button{background:#4f8cff;border-color:#4f8cff;cursor:pointer;font-weight:600}button:hover{filter:brightness(1.15)}
table{width:100%;border-collapse:collapse;margin-top:14px;font-size:11.5px}
th,td{border-bottom:1px solid #1e2430;padding:6px;text-align:left}
code{background:#1b2230;padding:2px 5px;border-radius:4px}
.bad{color:#ff7b7b}.good{color:#63d68a}.muted{color:#8b95a8}
</style></head><body>
<h1>Eclipse Pro — License Admin</h1>
<div class="row">
  <input id="pass" type="password" placeholder="Admin password" style="width:220px">
  <button onclick="login()">Login</button>
  <button onclick="create(1)">+ 1 key</button>
  <button onclick="create(5)">+ 5 keys</button>
  <button onclick="load()">Refresh</button>
</div>
<input id="note" placeholder="Note (optional)" style="width:100%;margin-bottom:12px">
<div id="out" class="muted">Login chey.</div>
<table id="tbl"></table>
<script>
let PASS = localStorage.getItem('ep_pass') || '';
if (PASS) { document.getElementById('pass').value = PASS; load(); }
function hdr(){ return { 'content-type':'application/json', 'authorization':'Bearer '+PASS }; }
async function login(){
  PASS = document.getElementById('pass').value.trim();
  const r = await fetch('/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pass:PASS})});
  const d = await r.json();
  if (d.ok){ localStorage.setItem('ep_pass',PASS); load(); } else { document.getElementById('out').textContent='Wrong password'; }
}
async function create(n){
  const r = await fetch('/api/admin/keys',{method:'POST',headers:hdr(),body:JSON.stringify({count:n,note:document.getElementById('note').value})});
  const d = await r.json();
  document.getElementById('out').innerHTML = '<b>Generated:</b> ' + (d.keys||[]).map(k=>'<code>'+k+'</code>').join(' ');
  load();
}
async function load(){
  const r = await fetch('/api/admin/keys',{headers:hdr()});
  if (!r.ok) return;
  const rows = await r.json();
  const t = document.getElementById('tbl');
  t.innerHTML = '<tr><th>Key</th><th>Status</th><th>Device</th><th>Expires</th><th></th></tr>';
  for (const k of rows){
    const now = Date.now();
    const st = k.revoked ? '<span class="bad">revoked</span>' : k.expiresAt && now > k.expiresAt ? '<span class="bad">expired</span>' : k.deviceId ? '<span class="good">active</span>' : '<span class="muted">unused</span>';
    t.insertAdjacentHTML('beforeend', '<tr><td><code>'+k.key+'</code></td><td>'+st+'</td><td>'+ (k.deviceLabel||'—') +'</td><td>'+(k.expiresAt?new Date(k.expiresAt).toLocaleString():'—')+'</td><td><button onclick="act(\\''+k.key+'\\',\\'reset\\')">Reset device</button> <button onclick="act(\\''+k.key+'\\',\\'revoke\\')">Revoke</button></td></tr>');
  }
}
async function act(key, what){
  await fetch('/api/admin/'+what,{method:'POST',headers:hdr(),body:JSON.stringify({key})});
  load();
}
</script></body></html>`;
