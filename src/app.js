const wrap = document.getElementById('gwrap');
const err = document.getElementById('loadErr');
const ctBtn = document.getElementById('ctBtn');
const lockEl = document.getElementById('lock');
const licInput = document.getElementById('licInput');
const licBtn = document.getElementById('licBtn');
const licMsg = document.getElementById('licMsg');
const devIdEl = document.getElementById('devId');
const FOCUS_SEL = ['rich-textarea .ql-editor', 'div[contenteditable="true"][role="textbox"]', 'div[contenteditable="true"]', 'textarea'];

let gem = null;
let built = false;

function buildWebview() {
  if (built) return;
  built = true;
  gem = document.createElement('webview');
  gem.id = 'gem';
  gem.setAttribute('partition', 'persist:eclipse-gemini');
  gem.setAttribute('allowpopups', '');
  gem.setAttribute('preload', window.eclipse.geminiPreload);
  gem.setAttribute('useragent', window.eclipse.ua);
  gem.setAttribute('webpreferences', 'sandbox=no,contextIsolation=no');
  gem.src = 'https://gemini.google.com/app';
  gem.addEventListener('did-fail-load', () => err.classList.remove('hidden'));
  gem.addEventListener('did-finish-load', () => err.classList.add('hidden'));
  wrap.appendChild(gem);
}

const focusJS = `(() => {
  const sels = ${JSON.stringify(FOCUS_SEL)};
  for (const s of sels) { const el = document.querySelector(s); if (el) { el.focus(); return true; } }
  return false;
})()`;

function pasteJS(text) {
  return `(() => {
    const sels = ${JSON.stringify(FOCUS_SEL)};
    const el = sels.map(s => document.querySelector(s)).find(Boolean);
    if (!el) return false;
    el.focus();
    const t = ${JSON.stringify(text)};
    if (el.tagName === 'TEXTAREA') {
      const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      set.call(el, el.value + t);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else { document.execCommand('insertText', false, t); }
    return true;
  })()`;
}

function switchTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('active', p.id === name));
}

document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
  if (t.dataset.tab === 'gemini' && !lockEl.classList.contains('show')) buildWebview();
  switchTab(t.dataset.tab);
});
document.getElementById('quitBtn').onclick = () => window.eclipse.action('quit');
document.getElementById('minBtn').onclick = () => window.eclipse.action('minimize');
document.getElementById('loginBtn').onclick = () => window.eclipse.action('login-window');
document.getElementById('reloadBtn').onclick = () => gem && gem.reload();
document.getElementById('capBtn').onclick = () => window.eclipse.action('capture');
document.getElementById('retry').onclick = () => { err.classList.add('hidden'); gem && gem.reload(); };
ctBtn.onclick = () => window.eclipse.action('clickthrough', !ctBtn.classList.contains('on'));

const sebBtn = document.getElementById('sebBtn');
let sebOn = false;
sebBtn.onclick = () => window.eclipse.action('seb', !sebOn);
function sebPaint(on) {
sebOn = on;
sebBtn.classList.toggle('on', on);
document.body.classList.toggle('seb', on);
sebBtn.title = on ? 'SEB shield ON (Ctrl+Shift+B)' : 'SEB shield (Ctrl+Shift+B)';
}

/* ---------- license ---------- */

function setLocked(on) {
  lockEl.classList.toggle('show', on);
  document.querySelectorAll('.tab[data-tab="gemini"]').forEach(t => t.classList.toggle('locked', on));
}

async function refreshLic() {
  const s = await window.eclipse.licenseState();
  if (devIdEl) devIdEl.textContent = s.deviceId.slice(0, 16) + '...';
  setLocked(!s.licensed);
}

licBtn.onclick = async () => {
  const key = licInput.value.trim();
  if (!key) { licMsg.textContent = 'Key enter chey'; return; }
  licBtn.disabled = true;
  licMsg.textContent = 'Checking...';
  const r = await window.eclipse.activate(key);
  licBtn.disabled = false;
  if (r.ok) { licMsg.textContent = ''; licInput.value = ''; setLocked(false); }
  else licMsg.textContent = r.error;
};
licInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') licBtn.click(); });

/* ---------- main -> renderer ---------- */

window.eclipse.onCommand((name, payload) => {
  if (name === 'tab') switchTab(payload);
  if (name === 'focus-input' && gem) { switchTab('gemini'); gem.focus(); gem.executeJavaScript(focusJS).catch(() => {}); }
  if (name === 'paste' && gem) { gem.executeJavaScript(pasteJS(payload)).catch(() => {}); }
  if (name === 'reload-gemini' && gem) gem.reload();
  if (name === 'captured') tyStatus && (tyStatus.textContent = 'Screenshot Gemini lo paste ayyindi.');
if (name === 'license-locked') setLocked(true);
  if (name === 'license-ok') setLocked(false);
});

window.eclipse.onState((s) => {
  if (typeof s.clickThrough === 'boolean') ctBtn.classList.toggle('on', s.clickThrough);
if (typeof s.seb === 'boolean') sebPaint(s.seb);
});

refreshLic();

/* ---------- auto typer ---------- */
const tyBox = document.getElementById('tyBox');
const tyStart = document.getElementById('tyStart');
const tyStatus = document.getElementById('tyStatus');
const tyState = { multi: false, human: false, smartIndent: true, compat: true, click: true, busy: false };

function segPair(a, b, key, onVal, offVal) {
  a.onclick = () => { tyState[key] = onVal; a.classList.add('on'); b.classList.remove('on'); };
  b.onclick = () => { tyState[key] = offVal; b.classList.add('on'); a.classList.remove('on'); };
}
segPair(document.getElementById('tySingle'), document.getElementById('tyMulti'), 'multi', false, true);
segPair(document.getElementById('tyFast'), document.getElementById('tyHuman'), 'human', false, true);
segPair(document.getElementById('tyAuto'), document.getElementById('tyManual'), 'smartIndent', true, false);
segPair(document.getElementById('tyCompat'), document.getElementById('tyUnicode'), 'compat', true, false);
segPair(document.getElementById('tyClick'), document.getElementById('tyNoClick'), 'click', true, false);

document.getElementById('tyClear').onclick = () => { tyBox.value = ''; tyStatus.textContent = ''; tyBox.focus(); };

async function startTyping() {
  if (tyState.busy) return;
  const text = tyBox.value.trim();
  if (!text) { tyStatus.textContent = 'Mundu answer paste chey.'; return; }

  tyState.busy = true;
  tyStart.disabled = true;

  for (let n = 3; n > 0; n--) {
    tyStatus.textContent = `Typing starts in ${n}... target field lo click chey`;
    await new Promise((r) => setTimeout(r, 1000));
  }

  tyStatus.textContent = 'Typing...';
  const r = await window.eclipse.typeText({
    text,
    mode: tyState.human ? 'human' : 'fast',
    compat: tyState.compat,
    click: tyState.click,
    multi: tyState.multi,
    smartIndent: tyState.smartIndent
  });

  tyStart.disabled = false;
  tyState.busy = false;
  tyStatus.textContent = r.ok ? `Done. (target: ${r.app || 'unknown'})` : (r.error || 'Fail');
}

tyStart.onclick = startTyping;

window.eclipse.onCommand((name) => {
  if (name === 'typer-hotkey') {
    if (lockEl.classList.contains('show')) return;
    switchTab('typer');
    startTyping();
  }
});

window.eclipse.onCommand((name, payload) => {
  if (name !== 'capture-saved') return;
  const el = document.getElementById('tyStatus');
  if (el) el.textContent = 'Saved: ' + String(payload || '').split('/').pop();
});

/* ---------- design layer ---------- */
const tabInd = document.getElementById('tabInd');

function moveInd() {
  const active = document.querySelector('.tab.active');
  if (!active || !tabInd) return;
  tabInd.style.opacity = '1';
  tabInd.style.left = active.offsetLeft + 'px';
  tabInd.style.width = active.offsetWidth + 'px';
}
document.querySelectorAll('.tab').forEach((t) => {
  t.addEventListener('click', () => setTimeout(moveInd, 0));
  new MutationObserver(moveInd).observe(t, { attributes: true, attributeFilter: ['class'] });
});
setTimeout(moveInd, 60);
addEventListener('resize', moveInd);

function toast(msg, kind) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const d = document.createElement('div');
  d.className = 'toast ' + (kind || '');
  d.textContent = msg;
  box.appendChild(d);
  setTimeout(() => { d.style.opacity = '0'; d.style.transform = 'translateY(8px)'; d.style.transition = '.28s'; setTimeout(() => d.remove(), 300); }, 2200);
}

document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b || b.id === 'licBtn') return;
  const r = b.getBoundingClientRect();
  const s = Math.max(r.width, r.height);
  const d = document.createElement('span');
  d.className = 'rip';
  d.style.width = d.style.height = s + 'px';
  d.style.left = e.clientX - r.left - s / 2 + 'px';
  d.style.top = e.clientY - r.top - s / 2 + 'px';
  b.appendChild(d);
  setTimeout(() => d.remove(), 650);
});

/* license countdown pill */
const hdrExp = document.getElementById('hdrExp');
let expAt = 0;
let expTimer = null;

function tickExp() {
  if (!expAt) return;
  const ms = expAt - Date.now();
  if (ms <= 0) { hdrExp.classList.remove('show'); return; }
  const m = Math.floor(ms / 60000);
  const hh = Math.floor(m / 60);
  hdrExp.querySelector('b').textContent = hh > 0 ? hh + 'h ' + (m % 60) + 'm' : m + 'm';
  hdrExp.classList.toggle('warn', ms < 3600000);
}

async function startExp() {
  const s = await window.eclipse.licenseState();
  if (!s.expiresAt) return;
  expAt = s.expiresAt;
  hdrExp.classList.add('show');
  clearInterval(expTimer);
  tickExp();
  expTimer = setInterval(tickExp, 30000);
}

window.eclipse.onCommand((name) => {
  if (name === 'license-ok') startExp();
  if (name === 'license-locked') { hdrExp.classList.remove('show'); clearInterval(expTimer); }
});

const _copyDev = () => {
  const t = document.getElementById('devId').textContent;
  if (t && t !== '—') { navigator.clipboard.writeText(t); toast('Device ID copied', 'ok'); }
};
document.getElementById('devId').addEventListener('click', _copyDev);
