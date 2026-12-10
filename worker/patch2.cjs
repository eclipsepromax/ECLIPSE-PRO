const fs = require('fs');
let s = fs.readFileSync('src/index.js', 'utf8');

if (!s.includes("from './admin.js'")) s = "import { ADMIN_HTML as ADMIN_UI } from './admin.js';\n" + s;
if (s.includes('html(ADMIN_HTML)')) s = s.replace('html(ADMIN_HTML)', 'html(ADMIN_UI)');
if (s.includes('now + 24 * 60 * 60 * 1000')) s = s.replace('now + 24 * 60 * 60 * 1000', 'now + (lic.durationMs || 86400000)');

const startMark = "if (p === '/api/admin/keys' && req.method === 'POST') {";
if (s.includes(startMark) && !s.includes('durationMs: dm')) {
  const i = s.indexOf(startMark);
  const j = s.indexOf('return json({ keys: made });', i);
  const k = s.indexOf('\n}', j);
  if (j < 0 || k < 0) throw new Error('keys block tail not found');
  const block = `if (p === '/api/admin/keys' && req.method === 'POST') {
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
}`;
  s = s.slice(0, i) + block + s.slice(k + 2);
}

if (!s.includes("'/api/admin/stats'")) {
  const extra = `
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
return new Response(lines.join('\\n'), { headers: { 'content-type': 'text/csv;charset=utf-8', 'content-disposition': 'attachment; filename="eclipse-keys.csv"', ...CORS } });
}
`;
  s = s.replace("if (p === '/api/admin/key' && req.method === 'DELETE') {", extra + "\nif (p === '/api/admin/key' && req.method === 'DELETE') {");
}

if (s.includes("note: extra.note || 'telegram', source: 'telegram',") && !s.includes('durationMs: extra.durationMs')) {
  s = s.replace("note: extra.note || 'telegram', source: 'telegram',", "note: extra.note || 'telegram', source: 'telegram', durationMs: extra.durationMs || 86400000,");
}

fs.writeFileSync('src/index.js', s);
console.log('patched ok');
