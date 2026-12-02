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
document.getElementById('retry').onclick = () => { err.classList.add('hidden'); gem && gem.reload(); };
ctBtn.onclick = () => window.eclipse.action('clickthrough', !ctBtn.classList.contains('on'));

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
  if (name === 'license-locked') setLocked(true);
  if (name === 'license-ok') setLocked(false);
});

window.eclipse.onState((s) => {
  if (typeof s.clickThrough === 'boolean') ctBtn.classList.toggle('on', s.clickThrough);
});

refreshLic();
