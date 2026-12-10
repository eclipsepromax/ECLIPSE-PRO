export const ADMIN_HTML = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Eclipse Pro — Control</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#07090e;--pane:rgba(18,22,31,.72);--line:rgba(255,255,255,.08);--txt:#e9eef8;--dim:#8b95a8;--acc:#4f8cff;--acc2:#8b5cf6;--ok:#3ddc97;--warn:#ffb347;--bad:#ff6b6b}
html,body{min-height:100%}
body{font:14px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--txt);overflow-x:hidden}
.aurora{position:fixed;inset:-20%;z-index:0;filter:blur(90px);opacity:.55;pointer-events:none}
.aurora i{position:absolute;display:block;border-radius:50%;mix-blend-mode:screen}
.aurora i:nth-child(1){width:46vw;height:46vw;background:#1d4ed8;left:-6%;top:-4%;animation:f1 22s ease-in-out infinite}
.aurora i:nth-child(2){width:38vw;height:38vw;background:#7c3aed;right:-4%;top:8%;animation:f2 26s ease-in-out infinite}
.aurora i:nth-child(3){width:42vw;height:42vw;background:#0e7490;left:26%;bottom:-14%;animation:f3 30s ease-in-out infinite}
@keyframes f1{50%{transform:translate(16vw,10vh) scale(1.25)}}
@keyframes f2{50%{transform:translate(-14vw,14vh) scale(.8)}}
@keyframes f3{50%{transform:translate(8vw,-12vh) scale(1.15)}}
.grain{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:.05;background-image:radial-gradient(#fff 1px,transparent 1px);background-size:3px 3px}
.wrap{position:relative;z-index:2;max-width:1180px;margin:0 auto;padding:22px 18px 80px}
.hidden{display:none!important}
.gate{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:rgba(4,6,10,.86);backdrop-filter:blur(14px)}
.gate-card{width:100%;max-width:340px;background:var(--pane);border:1px solid var(--line);border-radius:18px;padding:26px 22px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.6);animation:pop .5s cubic-bezier(.2,1.3,.4,1)}
@keyframes pop{from{opacity:0;transform:translateY(14px) scale(.96)}}
.logo{width:52px;height:52px;margin:0 auto 12px;border-radius:15px;display:grid;place-items:center;font-size:24px;color:#fff;background:linear-gradient(140deg,var(--acc),var(--acc2));box-shadow:0 0 32px rgba(79,140,255,.5);animation:spinGlow 6s linear infinite}
@keyframes spinGlow{50%{box-shadow:0 0 48px rgba(139,92,246,.7);transform:rotate(180deg)}}
.gate h1{font-size:15px;letter-spacing:.22em;margin-bottom:4px}
.muted{color:var(--dim);font-size:12px}
.err{color:var(--bad);font-size:12px;min-height:16px;margin-top:8px}
input,select,button{font:inherit}
input,select{width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(10,13,19,.8);color:var(--txt);outline:0;transition:border-color .2s,box-shadow .2s}
input:focus,select:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(79,140,255,.16)}
.btn{border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--txt);padding:9px 14px;border-radius:10px;cursor:pointer;font-weight:650;font-size:12.5px;transition:transform .15s,background .2s,border-color .2s,box-shadow .25s;white-space:nowrap}
.btn:hover{background:rgba(255,255,255,.09);transform:translateY(-1px)}
.btn:active{transform:translateY(0) scale(.98)}
.btn.primary{background:linear-gradient(135deg,var(--acc),var(--acc2));border-color:transparent;color:#fff;box-shadow:0 8px 26px rgba(79,140,255,.34)}
.btn.primary:hover{box-shadow:0 12px 34px rgba(139,92,246,.45)}
.btn.ghost{background:transparent}
.btn.danger{color:#ffb4b4;border-color:rgba(255,107,107,.35)}
.btn.sm{padding:6px 9px;font-size:11.5px;border-radius:8px}
.top{display:flex;align-items:center;gap:10px;margin-bottom:20px}
.brand{display:flex;align-items:center;gap:9px;font-weight:850;letter-spacing:.14em;font-size:12.5px}
.brand b{background:linear-gradient(90deg,var(--acc),var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent}
.brand em{font-style:normal;color:var(--dim);letter-spacing:.06em;font-weight:600}
.dot{width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 0 rgba(61,220,151,.6);animation:pulse 2s infinite}
@keyframes pulse{70%{box-shadow:0 0 0 9px rgba(61,220,151,0)}}
.top-actions{margin-left:auto;display:flex;gap:8px}
.stats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:14px}
.card{position:relative;overflow:hidden;background:var(--pane);border:1px solid var(--line);border-radius:14px;padding:13px 14px}
.card::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 40%,rgba(255,255,255,.07) 50%,transparent 60%);transform:translateX(-100%);animation:shine 5s infinite}
@keyframes shine{0%,70%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
.card b{display:block;font-size:23px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.card span{font-size:10.5px;text-transform:uppercase;letter-spacing:.14em;color:var(--dim)}
.card.ok b{color:var(--ok)}.card.warn b{color:var(--warn)}.card.bad b{color:var(--bad)}
.panel{background:var(--pane);border:1px solid var(--line);border-radius:16px;padding:13px;margin-bottom:14px;backdrop-filter:blur(18px)}
.genrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dur{display:flex;gap:5px;flex-wrap:wrap}
.dur button{border:1px solid var(--line);background:transparent;color:var(--dim);padding:7px 11px;border-radius:999px;font-size:11.5px;font-weight:700;cursor:pointer;transition:.18s}
.dur button:hover{color:var(--txt);border-color:rgba(255,255,255,.24)}
.dur button.on{background:linear-gradient(135deg,var(--acc),var(--acc2));color:#fff;border-color:transparent;box-shadow:0 6px 18px rgba(79,140,255,.32)}
.num{width:74px;text-align:center}
.note{flex:1;min-width:150px}
.tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.tools input{flex:1;min-width:180px}
.chips{display:flex;gap:5px;flex-wrap:wrap}
.chips button{border:1px solid var(--line);background:transparent;color:var(--dim);padding:6px 10px;border-radius:999px;font-size:11px;font-weight:700;cursor:pointer;transition:.18s}
.chips button.on{color:#fff;background:rgba(79,140,255,.18);border-color:rgba(79,140,255,.5)}
select{width:auto;padding:8px 10px;font-size:12px}
.bulk{display:flex;gap:8px;align-items:center;padding:9px 11px;border-radius:10px;background:rgba(79,140,255,.12);border:1px solid rgba(79,140,255,.3);margin-bottom:10px;font-size:12px;animation:pop .3s}
.tablewrap{overflow-x:auto;border-radius:12px;border:1px solid var(--line)}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th{position:sticky;top:0;background:rgba(10,13,19,.94);backdrop-filter:blur(8px);text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.12em;color:var(--dim);padding:10px 11px;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:9px 11px;border-bottom:1px solid rgba(255,255,255,.045);vertical-align:middle}
tbody tr{transition:background .16s}
tbody tr:hover{background:rgba(255,255,255,.035)}
tbody tr.sel{background:rgba(79,140,255,.09)}
code{font:600 12px ui-monospace,SFMono-Regular,monospace;letter-spacing:.04em}
.pill{display:inline-block;padding:3px 8px;border-radius:999px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em}
.pill.active{background:rgba(61,220,151,.16);color:var(--ok)}
.pill.unused{background:rgba(139,149,168,.16);color:var(--dim)}
.pill.expired{background:rgba(255,179,71,.16);color:var(--warn)}
.pill.revoked{background:rgba(255,107,107,.16);color:var(--bad)}
.acts{display:flex;gap:5px;justify-content:flex-end}
.pager{display:flex;gap:6px;justify-content:center;margin-top:12px;flex-wrap:wrap}
.pager button{min-width:32px;padding:6px 9px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--dim);cursor:pointer;font-size:12px}
.pager button.on{background:var(--acc);color:#fff;border-color:transparent}
.empty{text-align:center;padding:34px 10px;color:var(--dim);font-size:12.5px}
.skel{height:38px;border-radius:8px;margin-bottom:6px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.11),rgba(255,255,255,.05));background-size:200% 100%;animation:sk 1.2s linear infinite}
@keyframes sk{to{background-position:-200% 0}}
#toasts{position:fixed;right:16px;bottom:16px;z-index:60;display:flex;flex-direction:column;gap:8px}
.toast{min-width:210px;max-width:330px;padding:10px 13px;border-radius:10px;background:rgba(18,22,31,.96);border:1px solid var(--line);font-size:12.5px;box-shadow:0 18px 44px rgba(0,0,0,.5);animation:slide .32s cubic-bezier(.2,1.2,.4,1)}
.toast.ok{border-color:rgba(61,220,151,.45)}.toast.err{border-color:rgba(255,107,107,.45)}
@keyframes slide{from{opacity:0;transform:translateX(22px)}}
.modal{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:rgba(3,5,8,.72);backdrop-filter:blur(6px)}
.modal-card{width:100%;max-width:360px;background:#0e121a;border:1px solid var(--line);border-radius:16px;padding:20px;animation:pop .3s}
.modal-card h3{font-size:14px;margin-bottom:6px}
.modal-card p{color:var(--dim);font-size:12.5px;margin-bottom:16px}
.modal-acts{display:flex;gap:8px;justify-content:flex-end}
.kbd{font:600 10.5px ui-monospace,monospace;border:1px solid var(--line);border-radius:5px;padding:1px 5px;color:var(--dim)}
@media(max-width:860px){.stats{grid-template-columns:repeat(2,1fr)}.brand em{display:none}}
</style></head><body>
<div class="aurora"><i></i><i></i><i></i></div><div class="grain"></div>

<form class="gate" id="loginForm">
  <div class="gate-card">
    <div class="logo">◈</div>
    <h1>ECLIPSE PRO</h1>
    <p class="muted">Control panel · admin only</p>
    <input id="pass" type="password" placeholder="Admin password" autocomplete="current-password" style="margin-top:14px">
    <button class="btn primary" type="submit" style="width:100%;margin-top:9px">Unlock</button>
    <p class="err" id="loginErr"></p>
  </div>
</form>

<div class="wrap hidden" id="app">
  <header class="top">
    <div class="brand"><span class="dot"></span>ECLIPSE <b>PRO</b> <em>· control</em></div>
    <div class="top-actions">
      <a class="btn ghost sm" href="/admin/redeems" style="text-decoration:none">Redeem queue</a>
<button class="btn ghost sm" id="autoBtn">Auto-refresh off</button>
      <button class="btn ghost sm" id="logoutBtn">Logout</button>
    </div>
  </header>

  <section class="stats">
    <div class="card"><b id="sTotal">0</b><span>Total</span></div>
    <div class="card"><b id="sUnused">0</b><span>Unused</span></div>
    <div class="card ok"><b id="sActive">0</b><span>Active</span></div>
    <div class="card warn"><b id="sExpired">0</b><span>Expired</span></div>
    <div class="card bad"><b id="sRevoked">0</b><span>Revoked</span></div>
  </section>

  <section class="panel">
    <div class="genrow">
      <div class="dur" id="durs"></div>
      <input id="custom" class="num" type="number" min="1" placeholder="hrs">
      <input id="count" class="num" type="number" min="1" max="50" value="1" title="How many keys">
      <input id="note" class="note" placeholder="Note — customer / telegram / batch">
      <button class="btn primary" id="genBtn">Generate</button>
    </div>
  </section>

  <section class="panel">
    <div class="tools">
      <input id="q" placeholder="Search key · device · note   ( / )">
      <div class="chips" id="chips"></div>
      <select id="sort">
        <option value="new">Newest</option>
        <option value="old">Oldest</option>
        <option value="exp">Expiring soon</option>
        <option value="status">Status</option>
      </select>
      <button class="btn ghost sm" id="expBtn">Export CSV</button>
      <button class="btn ghost sm" id="copyAllBtn">Copy visible</button>
      <button class="btn ghost sm" id="refreshBtn">Refresh</button>
    </div>
    <div class="bulk hidden" id="bulkbar">
      <b id="bulkCount">0 selected</b>
      <button class="btn sm" id="bulkCopy">Copy</button>
      <button class="btn sm" id="bulkRevoke">Revoke</button>
      <button class="btn sm" id="bulkRestore">Restore</button>
      <button class="btn sm" id="bulkReset">Reset device</button>
      <button class="btn sm danger" id="bulkDelete">Delete</button>
      <button class="btn ghost sm" id="bulkClear">Clear</button>
    </div>
    <div class="tablewrap">
      <table>
        <thead><tr>
          <th style="width:34px"><input type="checkbox" id="selAll" style="width:14px"></th>
          <th>Key</th><th>Status</th><th>Device</th><th>Expires</th><th>Note</th><th style="text-align:right">Actions</th>
        </tr></thead>
        <tbody id="rows"></tbody>
      </table>
    </div>
    <div id="emptyBox"></div>
    <div class="pager" id="pager"></div>
  </section>
</div>

<div id="toasts"></div>
<div class="modal hidden" id="modal"><div class="modal-card">
  <h3 id="mTitle"></h3><p id="mBody"></p>
  <div class="modal-acts"><button class="btn ghost" id="mNo">Cancel</button><button class="btn primary" id="mYes">Confirm</button></div>
</div></div>

<script>
var PASS = localStorage.getItem('ep_pass') || '';
var rows = [], filter = 'all', sort = 'new', page = 1, PER = 20, q = '';
var sel = {}; var autoTimer = null; var tickTimer = null;
var DURS = [['1h',3600000],['6h',21600000],['12h',43200000],['1d',86400000],['3d',259200000],['7d',604800000],['30d',2592000000]];
var durMs = 86400000;
var F = ['all','unused','active','expired','revoked'];

function h(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function el(id){ return document.getElementById(id); }
function toast(msg, kind){
  var d = document.createElement('div');
  d.className = 'toast ' + (kind||'');
  d.textContent = msg;
  el('toasts').appendChild(d);
  setTimeout(function(){ d.style.opacity='0'; d.style.transform='translateX(20px)'; d.style.transition='.3s'; setTimeout(function(){ d.remove(); }, 320); }, 2600);
}
function hdr(){ return { 'content-type':'application/json', 'authorization':'Bearer '+PASS }; }
async function api(path, opts){
  var r = await fetch(path, opts || { headers: hdr() });
  var d = null; try { d = await r.json(); } catch(e) { d = {}; }
  if (r.status === 401) { logout(); throw new Error('unauthorized'); }
  if (!r.ok) throw new Error(d.error || ('HTTP '+r.status));
  return d;
}
function confirmBox(title, body, ok){
  el('mTitle').textContent = title; el('mBody').textContent = body;
  el('modal').classList.remove('hidden');
  el('mYes').onclick = function(){ el('modal').classList.add('hidden'); ok(); };
  el('mNo').onclick = function(){ el('modal').classList.add('hidden'); };
}
function login(){ el('loginForm').classList.remove('hidden'); el('app').classList.add('hidden'); el('pass').focus(); }
function logout(){ PASS=''; localStorage.removeItem('ep_pass'); login(); }

function buildDurs(){
  el('durs').innerHTML = '';
  DURS.forEach(function(d){
    var b = document.createElement('button');
    b.type='button'; b.textContent = d[0];
    if (d[1] === durMs) b.className = 'on';
    b.onclick = function(){ durMs = d[1]; el('custom').value=''; buildDurs(); };
    el('durs').appendChild(b);
  });
}
el('custom').addEventListener('input', function(){
  var v = parseInt(this.value,10);
  if (v > 0) { durMs = v*3600000; Array.prototype.forEach.call(el('durs').children, function(c){ c.className=''; }); }
});

function buildChips(){
  el('chips').innerHTML = '';
  F.forEach(function(f){
    var b = document.createElement('button');
    b.textContent = f;
    if (f === filter) b.className = 'on';
    b.onclick = function(){ filter=f; page=1; buildChips(); render(); };
    el('chips').appendChild(b);
  });
}

function statusOf(k){
  if (k.revoked) return 'revoked';
  if (k.expiresAt && Date.now() > k.expiresAt) return 'expired';
  if (k.deviceId) return 'active';
  return 'unused';
}
function left(ms){
  if (ms <= 0) return '0m';
  var m = Math.floor(ms/60000), hh = Math.floor(m/60), d = Math.floor(hh/24);
  if (d > 0) return d + 'd ' + (hh%24) + 'h';
  if (hh > 0) return hh + 'h ' + (m%60) + 'm';
  return m + 'm';
}

function view(){
  var out = rows.slice();
  if (filter !== 'all') out = out.filter(function(k){ return statusOf(k) === filter; });
  if (q) { var s=q.toLowerCase(); out = out.filter(function(k){ return (k.key+' '+(k.deviceLabel||'')+' '+(k.note||'')).toLowerCase().indexOf(s) >= 0; }); }
  if (sort === 'old') out.sort(function(a,b){ return a.createdAt-b.createdAt; });
  else if (sort === 'exp') out.sort(function(a,b){ return (a.expiresAt||9e15)-(b.expiresAt||9e15); });
  else if (sort === 'status') out.sort(function(a,b){ return statusOf(a).localeCompare(statusOf(b)); });
  else out.sort(function(a,b){ return b.createdAt-a.createdAt; });
  return out;
}

function render(){
  var list = view();
  var pages = Math.max(1, Math.ceil(list.length/PER));
  if (page > pages) page = pages;
  var slice = list.slice((page-1)*PER, page*PER);
  var tb = el('rows');
  tb.innerHTML = '';
  if (!slice.length) {
    el('emptyBox').innerHTML = '<div class="empty">No keys here. Generate one above.</div>';
  } else {
    el('emptyBox').innerHTML = '';
    slice.forEach(function(k){
      var st = statusOf(k);
      var tr = document.createElement('tr');
      if (sel[k.key]) tr.className = 'sel';
      var exp = k.expiresAt ? new Date(k.expiresAt).toLocaleString() : '—';
      var leftTxt = k.expiresAt ? left(k.expiresAt - Date.now()) : '';
      tr.innerHTML =
        '<td><input type="checkbox" style="width:14px" ' + (sel[k.key]?'checked':'') + '></td>' +
        '<td><code>' + h(k.key) + '</code></td>' +
        '<td><span class="pill ' + st + '">' + st + '</span></td>' +
        '<td>' + h(k.deviceLabel || '—') + '</td>' +
        '<td>' + h(exp) + (leftTxt ? ' <span class="muted">(' + leftTxt + ')</span>' : '') + '</td>' +
        '<td>' + h(k.note || '—') + '</td>' +
        '<td><div class="acts">' +
          '<button class="btn sm" data-a="copy">Copy</button>' +
          (st==='revoked' ? '<button class="btn sm" data-a="restore">Restore</button>' : '<button class="btn sm" data-a="revoke">Revoke</button>') +
          (k.deviceId ? '<button class="btn sm" data-a="reset">Reset</button>' : '') +
          '<button class="btn sm danger" data-a="del">Del</button>' +
        '</div></td>';
      tr.querySelector('input').onchange = function(){ if (this.checked) sel[k.key]=1; else delete sel[k.key]; render(); };
      tr.querySelectorAll('[data-a]').forEach(function(b){
        b.onclick = function(){ act(b.dataset.a, k.key); };
      });
      tb.appendChild(tr);
    });
  }
  var pg = el('pager'); pg.innerHTML='';
  for (var i=1;i<=pages;i++){
    var b=document.createElement('button'); b.textContent=i;
    if (i===page) b.className='on';
    b.onclick=(function(n){ return function(){ page=n; render(); }; })(i);
    pg.appendChild(b);
  }
  var n = Object.keys(sel).length;
  el('bulkbar').classList.toggle('hidden', !n);
  el('bulkCount').textContent = n + ' selected';
  el('selAll').checked = slice.length > 0 && slice.every(function(k){ return sel[k.key]; });
}

function act(a, key){
  if (a === 'copy') { navigator.clipboard.writeText(key); return toast('Key copied','ok'); }
  if (a === 'revoke') return confirmBox('Revoke key?', key + ' — user app lo lock avutundi.', function(){ run('/api/admin/revoke', {key}); });
  if (a === 'restore') return run('/api/admin/restore', {key});
  if (a === 'reset') return confirmBox('Reset device?', 'Ee key ni kotha device lo activate cheyyachu.', function(){ run('/api/admin/reset', {key}); });
  if (a === 'del') return confirmBox('Delete key?', key + ' — permanent ga poyiddi.', function(){ del(key); });
}

async function run(path, body){
  try { await api(path, { method:'POST', headers: hdr(), body: JSON.stringify(body) }); toast('Done','ok'); load(); }
  catch(e){ toast(e.message,'err'); }
}
async function del(key){
  try { await api('/api/admin/key', { method:'DELETE', headers: hdr(), body: JSON.stringify({key}) }); toast('Deleted','ok'); load(); }
  catch(e){ toast(e.message,'err'); }
}

async function load(){
  try {
    var st = await api('/api/admin/stats');
    el('sTotal').textContent = st.total; el('sUnused').textContent = st.unused;
    el('sActive').textContent = st.active; el('sExpired').textContent = st.expired;
    el('sRevoked').textContent = st.revoked;
    rows = await api('/api/admin/keys');
    render();
  } catch(e){ toast(e.message,'err'); }
}

el('loginForm').onsubmit = async function(ev){
  ev.preventDefault();
  var p = el('pass').value.trim();
  var r = await fetch('/api/admin/login', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({pass:p}) });
  var d = await r.json();
  if (!d.ok) { el('loginErr').textContent = 'Wrong password'; return; }
  PASS = p; localStorage.setItem('ep_pass', p);
  el('loginErr').textContent = '';
  el('loginForm').classList.add('hidden'); el('app').classList.remove('hidden');
  load();
};

el('logoutBtn').onclick = logout;
el('genBtn').onclick = async function(){
  var c = Math.min(Math.max(parseInt(el('count').value,10)||1,1),50);
  try {
    var d = await api('/api/admin/keys', { method:'POST', headers: hdr(), body: JSON.stringify({ count:c, durationMs: durMs, note: el('note').value }) });
    navigator.clipboard.writeText(d.keys.join('\\n'));
    toast(d.keys.length + ' key(s) created · copied','ok');
    el('note').value=''; load();
  } catch(e){ toast(e.message,'err'); }
};
el('refreshBtn').onclick = load;
el('sort').onchange = function(){ sort=this.value; render(); };
el('q').oninput = function(){ q=this.value; page=1; render(); };
el('selAll').onchange = function(){
  var list = view().slice((page-1)*PER, page*PER);
  list.forEach(function(k){ if (this.checked) sel[k.key]=1; else delete sel[k.key]; }, this);
  render();
};
el('bulkClear').onclick = function(){ sel={}; render(); };
el('bulkCopy').onclick = function(){ navigator.clipboard.writeText(Object.keys(sel).join('\\n')); toast('Copied','ok'); };
el('copyAllBtn').onclick = function(){ navigator.clipboard.writeText(view().map(function(k){return k.key;}).join('\\n')); toast('Visible keys copied','ok'); };
el('bulkRevoke').onclick = function(){ run('/api/admin/bulk', { action:'revoke', keys:Object.keys(sel) }); };
el('bulkRestore').onclick = function(){ run('/api/admin/bulk', { action:'restore', keys:Object.keys(sel) }); };
el('bulkReset').onclick = function(){ run('/api/admin/bulk', { action:'reset', keys:Object.keys(sel) }); };
el('bulkDelete').onclick = function(){
  confirmBox('Delete ' + Object.keys(sel).length + ' keys?', 'Permanent — undo ledu.', function(){ run('/api/admin/bulk', { action:'delete', keys:Object.keys(sel) }); });
};
el('expBtn').onclick = async function(){
  var r = await fetch('/api/admin/export', { headers: hdr() });
  var b = await r.blob();
  var a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'eclipse-keys.csv'; a.click();
};
el('autoBtn').onclick = function(){
  if (autoTimer) { clearInterval(autoTimer); autoTimer=null; this.textContent='Auto-refresh off'; this.classList.remove('primary'); }
  else { autoTimer = setInterval(load, 15000); this.textContent='Auto-refresh 15s'; this.classList.add('primary'); }
};
document.addEventListener('keydown', function(e){
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); el('q').focus(); }
  if (e.key === 'Escape') el('modal').classList.add('hidden');
});

tickTimer = setInterval(function(){ if (!el('app').classList.contains('hidden')) render(); }, 30000);

buildDurs(); buildChips();
if (PASS) { el('loginForm').classList.add('hidden'); el('app').classList.remove('hidden'); load(); }
</script></body></html>`;
