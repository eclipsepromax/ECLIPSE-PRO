export const REDEEM_UI = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Eclipse Pro — Redeem Queue</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#05070c;--pane:rgba(18,22,31,.74);--line:rgba(255,255,255,.08);--txt:#e9eef8;--dim:#8b95a8;--acc:#4f8cff;--acc2:#8b5cf6;--ok:#3ddc97;--warn:#ffb347;--bad:#ff6b6b}
html,body{min-height:100%}
body{font:14px/1.55 ui-sans-serif,system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--txt);overflow-x:hidden}
.aur{position:fixed;inset:-20%;z-index:0;filter:blur(95px);opacity:.55;pointer-events:none}
.aur i{position:absolute;border-radius:50%;mix-blend-mode:screen;display:block}
.aur i:nth-child(1){width:44vw;height:44vw;background:#1d4ed8;left:-8%;top:-6%;animation:a1 22s ease-in-out infinite}
.aur i:nth-child(2){width:36vw;height:36vw;background:#7c3aed;right:-6%;top:6%;animation:a2 27s ease-in-out infinite}
.aur i:nth-child(3){width:40vw;height:40vw;background:#0e7490;left:30%;bottom:-16%;animation:a3 31s ease-in-out infinite}
@keyframes a1{50%{transform:translate(15vw,9vh) scale(1.25)}}
@keyframes a2{50%{transform:translate(-13vw,13vh) scale(.82)}}
@keyframes a3{50%{transform:translate(7vw,-11vh) scale(1.14)}}
.grain{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:.05;background-image:radial-gradient(#fff 1px,transparent 1px);background-size:3px 3px}
.wrap{position:relative;z-index:2;max-width:1120px;margin:0 auto;padding:22px 18px 90px}
.hidden{display:none!important}
.gate{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:rgba(4,6,10,.88);backdrop-filter:blur(14px)}
.gate-card{width:100%;max-width:330px;background:var(--pane);border:1px solid var(--line);border-radius:18px;padding:26px 22px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.6);animation:pop .5s cubic-bezier(.2,1.3,.4,1)}
@keyframes pop{from{opacity:0;transform:translateY(14px) scale(.96)}}
.logo{width:54px;height:54px;margin:0 auto 12px;border-radius:16px;display:grid;place-items:center;font-size:24px;color:#fff;background:linear-gradient(140deg,var(--acc),var(--acc2));box-shadow:0 0 32px rgba(79,140,255,.5);animation:glow 6s linear infinite}
@keyframes glow{50%{box-shadow:0 0 50px rgba(139,92,246,.75);transform:rotate(180deg)}}
.gate h1{font-size:15px;letter-spacing:.22em;margin-bottom:4px}
.muted{color:var(--dim);font-size:12px}
.err{color:var(--bad);font-size:12px;min-height:16px;margin-top:8px}
input,button{font:inherit}
input{width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(10,13,19,.8);color:var(--txt);outline:0;transition:.2s}
input:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(79,140,255,.16)}
.btn{position:relative;overflow:hidden;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--txt);padding:9px 14px;border-radius:10px;cursor:pointer;font-weight:700;font-size:12.5px;transition:transform .15s,background .2s,box-shadow .25s}
.btn:hover{background:rgba(255,255,255,.09);transform:translateY(-1px)}
.btn:active{transform:scale(.97)}
.btn.primary{background:linear-gradient(135deg,var(--acc),var(--acc2));border-color:transparent;color:#fff;box-shadow:0 8px 26px rgba(79,140,255,.34)}
.btn.ok{background:linear-gradient(135deg,#12b981,#3ddc97);border-color:transparent;color:#04241a;box-shadow:0 8px 24px rgba(61,220,151,.3)}
.btn.bad{background:linear-gradient(135deg,#e5484d,#ff6b6b);border-color:transparent;color:#fff;box-shadow:0 8px 24px rgba(255,107,107,.28)}
.btn.sm{padding:6px 10px;font-size:11.5px;border-radius:8px}
.top{display:flex;align-items:center;gap:10px;margin-bottom:18px}
.brand{display:flex;align-items:center;gap:9px;font-weight:850;letter-spacing:.14em;font-size:12.5px}
.brand b{background:linear-gradient(90deg,var(--acc),var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent}
.brand em{font-style:normal;color:var(--dim);letter-spacing:.05em;font-weight:600}
.dot{width:8px;height:8px;border-radius:50%;background:var(--ok);animation:pulse 2s infinite}
@keyframes pulse{70%{box-shadow:0 0 0 9px rgba(61,220,151,0)}}
.top-act{margin-left:auto;display:flex;gap:8px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}
.card{position:relative;overflow:hidden;background:var(--pane);border:1px solid var(--line);border-radius:14px;padding:13px 14px;backdrop-filter:blur(12px)}
.card::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 40%,rgba(255,255,255,.07) 50%,transparent 60%);transform:translateX(-100%);animation:shine 5s infinite}
@keyframes shine{0%,70%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
.card b{display:block;font-size:23px;font-variant-numeric:tabular-nums}
.card span{font-size:10.5px;text-transform:uppercase;letter-spacing:.13em;color:var(--dim)}
.card.warn b{color:var(--warn)}.card.ok b{color:var(--ok)}.card.bad b{color:var(--bad)}
.panel{background:var(--pane);border:1px solid var(--line);border-radius:16px;padding:13px;backdrop-filter:blur(18px)}
.tools{display:flex;gap:8px;align-items:center;margin-bottom:12px}
.tools input{flex:1}
.queue{display:flex;flex-direction:column;gap:10px}
.item{position:relative;overflow:hidden;background:rgba(10,13,19,.7);border:1px solid var(--line);border-radius:14px;padding:13px;animation:pop .4s cubic-bezier(.2,1.2,.4,1)}
.item.overdue{border-color:rgba(255,107,107,.45)}
.row1{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:9px}
.pill{padding:3px 9px;border-radius:999px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;background:rgba(79,140,255,.16);color:#9cc0ff}
.pill.p{border-color:rgba(255,179,71,.4);background:rgba(255,179,71,.14);color:var(--warn)}
.price{margin-left:auto;font-weight:850;font-size:15px;font-variant-numeric:tabular-nums}
.code{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.05);border:1px dashed rgba(255,255,255,.16);border-radius:10px;padding:9px 12px;margin-bottom:9px}
.code code{font:700 15px ui-monospace,SFMono-Regular,monospace;letter-spacing:.14em;flex:1;word-break:break-all}
.meta{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--dim);margin-bottom:9px}
.meta a{color:#9cc0ff;text-decoration:none}
.barwrap{height:4px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden;margin-bottom:10px}
.barwrap i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--acc),var(--acc2));transition:width .9s linear}
.item.overdue .barwrap i{background:linear-gradient(90deg,#e5484d,#ff6b6b)}
.acts{display:flex;gap:8px;justify-content:flex-end}
.empty{text-align:center;padding:44px 12px;color:var(--dim);font-size:12.5px}
.empty b{display:block;color:var(--txt);font-size:14px;margin-bottom:4px}
#toasts{position:fixed;right:16px;bottom:16px;z-index:60;display:flex;flex-direction:column;gap:8px}
.toast{min-width:200px;max-width:320px;padding:10px 13px;border-radius:10px;background:rgba(18,22,31,.97);border:1px solid var(--line);font-size:12.5px;box-shadow:0 18px 44px rgba(0,0,0,.5);animation:slide .3s}
.toast.ok{border-color:rgba(61,220,151,.45)}
.toast.err{border-color:rgba(255,107,107,.45)}
@keyframes slide{from{opacity:0;transform:translateX(22px)}}
.modal{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:rgba(3,5,8,.74);backdrop-filter:blur(6px)}
.modal-card{width:100%;max-width:350px;background:#0e121a;border:1px solid var(--line);border-radius:16px;padding:20px;animation:pop .3s}
.modal-card h3{font-size:14px;margin-bottom:6px}
.modal-card p{color:var(--dim);font-size:12.5px;margin-bottom:16px;word-break:break-all}
.modal-acts{display:flex;gap:8px;justify-content:flex-end}
@media(max-width:820px){.stats{grid-template-columns:repeat(2,1fr)}.brand em{display:none}}
</style></head><body>
<div class="aur"><i></i><i></i><i></i></div><div class="grain"></div>

<form class="gate" id="loginForm">
<div class="gate-card"><div class="logo">◈</div>
<h1>REDEEM QUEUE</h1><p class="muted">Eclipse Pro · admin only</p>
<input id="pass" type="password" placeholder="Admin password" style="margin-top:14px">
<button class="btn primary" type="submit" style="width:100%;margin-top:9px">Unlock</button>
<p class="err" id="loginErr"></p></div></form>

<div class="wrap hidden" id="app">
<header class="top">
<div class="brand"><span class="dot"></span>ECLIPSE <b>PRO</b> <em>· redeem queue</em></div>
<div class="top-act">
<button class="btn sm" id="sndBtn">Sound off</button>
<button class="btn sm" id="adminBtn">Admin</button>
<button class="btn sm" id="logoutBtn">Logout</button>
</div></header>

<section class="stats">
<div class="card warn"><b id="sPending">0</b><span>Pending</span></div>
<div class="card ok"><b id="sToday">0</b><span>Approved today</span></div>
<div class="card bad"><b id="sRej">0</b><span>Rejected today</span></div>
<div class="card"><b id="sLive">0</b><span>Auto refresh</span></div>
</section>

<section class="panel">
<div class="tools">
<input id="q" placeholder="Search code · user · order ( / )">
<button class="btn sm" id="refBtn">Refresh</button>
</div>
<div class="queue" id="queue"></div>
</section>
</div>

<div id="toasts"></div>
<div class="modal hidden" id="modal"><div class="modal-card">
<h3 id="mTitle"></h3><p id="mBody"></p>
<div class="modal-acts"><button class="btn" id="mNo">Cancel</button><button class="btn bad" id="mYes">Reject</button></div>
</div></div>

<script>
var PASS = localStorage.getItem('ep_pass') || '';
var items = [], q = '', timer = null, tick = null, sound = false, seen = {};
function el(i){ return document.getElementById(i); }
function h(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function hdr(){ return { 'content-type':'application/json', 'authorization':'Bearer '+PASS }; }
function toast(m,k){ var d=document.createElement('div'); d.className='toast '+(k||''); d.textContent=m; el('toasts').appendChild(d); setTimeout(function(){ d.style.opacity='0'; d.style.transition='.3s'; setTimeout(function(){ d.remove(); },320); },2600); }
function beep(){ if(!sound) return; try{ var c=new (window.AudioContext||window.webkitAudioContext)(); var o=c.createOscillator(); var g=c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value=880; g.gain.value=.05; o.start(); setTimeout(function(){ o.stop(); c.close(); },140); }catch(e){} }
async function api(p,o){ var r=await fetch(p,o||{headers:hdr()}); var d={}; try{ d=await r.json(); }catch(e){} if(r.status===401){ logout(); throw new Error('unauthorized'); } if(!r.ok) throw new Error(d.error||('HTTP '+r.status)); return d; }
function confirmBox(t,b,fn){ el('mTitle').textContent=t; el('mBody').textContent=b; el('modal').classList.remove('hidden'); el('mYes').onclick=function(){ el('modal').classList.add('hidden'); fn(); }; el('mNo').onclick=function(){ el('modal').classList.add('hidden'); }; }
function login(){ el('loginForm').classList.remove('hidden'); el('app').classList.add('hidden'); el('pass').focus(); }
function logout(){ PASS=''; localStorage.removeItem('ep_pass'); login(); }
function left(o){ return 10*60000 - (Date.now()-o.at); }
function fmt(ms){ var m=Math.floor(Math.max(0,ms)/60000), s=Math.floor((Math.max(0,ms)%60000)/1000); return m+':'+String(s).padStart(2,'0'); }
function render(){
var list=items.filter(function(o){ if(!q) return true; var s=q.toLowerCase(); return ((o.code||'')+' '+(o.tgUser||'')+' '+o.id+' '+(o.plan||'')).toLowerCase().indexOf(s)>=0; });
var box=el('queue');
if(!list.length){ box.innerHTML='<div class="empty"><b>Queue clear</b>Kotha redeem code vachaka ikkada kanipistundi.</div>'; return; }
box.innerHTML='';
list.forEach(function(o){
var rem=left(o), over=rem<=0;
var d=document.createElement('div');
d.className='item'+(over?' overdue':'');
d.innerHTML=
'<div class="row1"><span class="pill p">'+h(o.plan||'?')+'</span><span class="muted">'+h(o.id)+'</span><span class="price">Rs '+h(o.price)+'</span></div>'+
'<div class="code"><code>'+h(o.code||'—')+'</code><button class="btn sm" data-a="copy">Copy</button></div>'+
'<div class="meta"><span>User: <a href="tg://user?id='+h(o.tgId)+'" target="_blank">'+h(o.tgUser||o.tgId)+'</a></span><span>'+(over?'OVERDUE':'Key in '+fmt(rem))+'</span><span>'+new Date(o.at).toLocaleTimeString()+'</span></div>'+
'<div class="barwrap"><i style="width:'+Math.min(100,((10*60000-rem)/(10*60000))*100)+'%"></i></div>'+
'<div class="acts"><button class="btn bad sm" data-a="rej">Reject</button><button class="btn ok sm" data-a="app">Approve</button></div>';
d.querySelector('[data-a="copy"]').onclick=function(){ navigator.clipboard.writeText(o.code||''); toast('Code copied','ok'); };
d.querySelector('[data-a="app"]').onclick=function(){ approve(o); };
d.querySelector('[data-a="rej"]').onclick=function(){ confirmBox('Reject code?', o.code+' — user ki "key generate cheyyaledu" message vastundi.', function(){ reject(o); }); };
box.appendChild(d);
});
}
async function approve(o){
try{ await api('/api/admin/redeem/approve',{method:'POST',headers:hdr(),body:JSON.stringify({orderId:o.id})}); toast('Approved · key sent','ok'); load(); }
catch(e){ toast(e.message,'err'); }
}
async function reject(o){
try{ await api('/api/admin/redeem/reject',{method:'POST',headers:hdr(),body:JSON.stringify({orderId:o.id})}); toast('Rejected','ok'); load(); }
catch(e){ toast(e.message,'err'); }
}
async function load(){
try{
var d=await api('/api/admin/redeems');
var fresh=d.pending.filter(function(o){ return !seen[o.id]; });
if(fresh.length && Object.keys(seen).length) beep();
d.pending.forEach(function(o){ seen[o.id]=1; });
items=d.pending;
el('sPending').textContent=d.pending.length;
el('sToday').textContent=d.today;
el('sRej').textContent=d.rejected;
el('sLive').textContent='8s';
render();
}catch(e){ toast(e.message,'err'); }
}
el('loginForm').onsubmit=async function(ev){
ev.preventDefault();
var p=el('pass').value.trim();
var r=await fetch('/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pass:p})});
var d=await r.json();
if(!d.ok){ el('loginErr').textContent='Wrong password'; return; }
PASS=p; localStorage.setItem('ep_pass',p); el('loginErr').textContent='';
el('loginForm').classList.add('hidden'); el('app').classList.remove('hidden');
load();
};
el('logoutBtn').onclick=logout;
el('adminBtn').onclick=function(){ location.href='/admin'; };
el('refBtn').onclick=load;
el('sndBtn').onclick=function(){ sound=!sound; this.textContent='Sound '+(sound?'on':'off'); };
el('q').oninput=function(){ q=this.value; render(); };
document.addEventListener('keydown',function(e){ if(e.key==='/' && document.activeElement.tagName!=='INPUT'){ e.preventDefault(); el('q').focus(); } if(e.key==='Escape') el('modal').classList.add('hidden'); });
if(PASS){ el('loginForm').classList.add('hidden'); el('app').classList.remove('hidden'); load(); timer=setInterval(load,8000); }
tick=setInterval(function(){ if(!el('app').classList.contains('hidden')) render(); },1000);
</script></body></html>`;
