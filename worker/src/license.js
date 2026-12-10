const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newKey() {
  const b = crypto.getRandomValues(new Uint8Array(15));
  const c = [...b].map((x) => ALPHABET[x % ALPHABET.length]);
  return 'ECL-' + [0, 5, 10].map((i) => c.slice(i, i + 5).join('')).join('-');
}

export const norm = (k) => String(k || '').trim().toUpperCase().replace(/\s+/g, '');
export const licId = (k) => 'lic:' + norm(k);

export async function issueKey(env, o) {
  const key = newKey();
  const rec = {
    key,
    note: o.note || 'bot',
    durationMs: o.durationMs || 86400000,
    createdAt: Date.now(),
    activatedAt: null,
    expiresAt: null,
    deviceId: null,
    deviceLabel: null,
    revoked: false,
    source: o.source || 'bot',
    tgId: o.tgId || null,
    tgUser: o.tgUser || null
  };
  await env.LICENSES.put(licId(key), JSON.stringify(rec));
  return key;
}
