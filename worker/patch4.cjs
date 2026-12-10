const fs = require('fs');
let s = fs.readFileSync('src/index.js', 'utf8');
if (s.includes("'/api/admin/stats'")) { console.log('already'); process.exit(0); }

const anchor = "    if (p === '/api/admin/keys' && req.method === 'GET') {";
if (!s.includes(anchor)) throw new Error('anchor missing');

const block = `    if (p === '/api/admin/stats' && req.method === 'GET') {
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
s = s.replace(anchor, block + anchor);
fs.writeFileSync('src/index.js', s);
console.log('extra endpoints added');
