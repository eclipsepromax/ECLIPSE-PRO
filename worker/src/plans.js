const d = (id, label, price, ms, tag, save) => ({ id, label, price, ms, tag, save });

export const PLANS = [
d('1h', '1 hour', 49, 3600000, 'Quick practice', null),
d('6h', '6 hours', 79, 21600000, 'Lab session', 30),
d('24h', '24 hours', 99, 86400000, 'Exam day', 47),
d('3d', '3 days', 121, 259200000, 'Exam week', 58),
d('7d', '7 days', 158, 604800000, 'Full semester', 54),
d('30d', '30 days', 218, 2592000000, 'Whole month', 85)
];

export const SEB_PLANS = [
d('1h', '1 hour', 80, 3600000, 'Quick practice', null),
d('6h', '6 hours', 100, 21600000, 'Lab session', 25),
d('24h', '1 day', 144, 86400000, 'Exam day', 40),
d('7d', '7 days', 168, 604800000, 'Full semester', 70),
d('30d', '30 days', 228, 2592000000, 'Whole month', 91)
];

export const MODES = [
{ id: 'ct', title: 'CodeTantra', tag: 'normal practice', plans: PLANS },
{ id: 'seb', title: 'Safe Exam Browser', tag: 'locked exam', plans: SEB_PLANS }
];

export const modeOf = (m) => MODES.find((x) => x.id === m) || MODES[0];
export const byId = (id, mode) => modeOf(mode).plans.find((p) => p.id === id) || null;
export const tableText = (mode) => modeOf(mode).plans.map((p) => `Rs ${p.price} — ${p.label}`).join('\n');

export function resolveByAmount(paise, mode) {
const rs = Math.floor(Number(paise || 0) / 100);
let best = null;
for (const p of modeOf(mode).plans) if (p.price <= rs) best = p;
return best;
}
