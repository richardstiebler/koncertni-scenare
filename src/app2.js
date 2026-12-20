{
const LOGO="data:image/png;base64,__LOGO__";
document.getElementById('logo').src=LOGO;
const OFF=window.__OFFLINE__||null;           // set in a downloaded offline copy
const STATIC_HEAD=document.head.innerHTML;
const STATIC_BODY=(()=>{const b=document.body.cloneNode(true);b.querySelectorAll('script').forEach(s=>s.remove());return b.innerHTML})();
const APP_SRC=document.currentScript?document.currentScript.textContent:'';

/* ---------- helpers ---------- */
const phPath=ph=>String(ph?.url||'').startsWith('sb:')?ph.url.slice(3):'';
const phUrl=ph=>/^\/_blob\//.test(ph?.url||'')?ph.url:(phPath(ph)&&st.signed[phPath(ph)])||'';
async function fillSigned(){
  const els=[...document.querySelectorAll('[data-sbimg]')].filter(e=>e.dataset.sbimg);if(!els.length||!st.sign)return;
  const want=[...new Set(els.map(e=>e.dataset.sbimg.replace(/^sb:/,'')))].filter(p=>!st.signed[p]);
  if(want.length){try{Object.assign(st.signed,await st.sign(want))}catch(_){}}
  els.forEach(e=>{const u=st.signed[e.dataset.sbimg.replace(/^sb:/,'')];if(u){if(e.tagName.toLowerCase()==='image')e.setAttribute('href',u);else e.src=u}});
  document.querySelectorAll('[data-sbview]').forEach(b=>{const u=st.signed[b.dataset.sbview];if(u)b.dataset.view=u});
}
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fmt=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const parseT=v=>{v=String(v||'').trim();if(!v)return 0;const p=v.split(/[:.]/).map(n=>parseInt(n,10)||0);if(p.length===1)return p[0]*60;let r=0;for(const n of p)r=r*60+n;return r};
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const clone=o=>JSON.parse(JSON.stringify(o||{}));
const safeUrl=u=>/^https:\/\//i.test(String(u||'').trim())?String(u).trim():(/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(String(u||'').trim())?'https://'+String(u).trim():'');
const ARROW_L='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4 7 12l8 8"/></svg>';
const ARROW_R='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 4 8 8-8 8"/></svg>';
const SCRIBBLE='<svg viewBox="0 0 200 80" preserveAspectRatio="none"><path d="M18 46c6-22 58-34 104-32 40 2 70 12 70 28 0 18-46 30-96 30C46 72 8 62 10 44 12 26 60 10 112 8c34-1 62 6 72 14" fill="none" stroke="#E8C04A" stroke-width="2.4" stroke-linecap="round"/></svg>';
const SPARK=(c='#FEA7EF')=>`<svg class="spark" width="140" height="70" viewBox="0 0 140 70" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"><path d="M4 40l8-14 6 22 7-30 6 34 6-26 7 20 6-30 7 36 6-24 7 18 6-28 7 32 6-20 7 12 6-18 7 10"/></svg>`;

const DEFAULT_DEPTS=[
  {id:'led',name:'Režie',hint:'Režisérské poznámky'},
  {id:'media',name:'LED',hint:'Co běží na LED'},
  {id:'kamera',name:'Kamera',hint:'Záběry a efekty kamery'},
  {id:'troj',name:'Světla',hint:''},
  {id:'laser',name:'Laser',hint:''},
  {id:'stage',name:'Stage',hint:'Rekvizity, změny'},
  {id:'hoste',name:'Hosté',hint:'Pozice, příchody a odchody'}
];
const DEFAULT_PRESETS=['Všichni na pozice','Za minutu startujeme','Pauza 2 minuty','Čekáme na interpreta','Přidáváme píseň','Další píseň vynecháváme','Technický problém – stop','Jedeme dál','Přídavek!','Konec, děkujeme!'];
const posChips=t=>{if(!t)return'';const out=[];const l=t.toLowerCase();
  if(/není|pryč/.test(l))out.push(['p-off','Mimo stage']);
  if(/led/.test(l))out.push(['p-led','LEDka']);if(/molo/.test(l))out.push(['p-molo','Molo']);if(/plošin/.test(l))out.push(['p-plo','Plošina']);if(/center/.test(l))out.push(['','Center']);
  return out.map(([c,n])=>`<span class="pz ${c}">${n}</span>`).join('')};

/* ---------- store ---------- */
const st={mode:'wait',db:null,assets:null,downloads:null,desktop:null,shows:{},songs:{},live:{},ready:{},msg:{},coms:{},readonly:!!OFF,canEdit:true,me:null,team:[],invite:null,signed:{},loaded:false,offline:false};
const NOED=()=>st.readonly||!st.canEdit;
let subs=[],curShowId=null;
const L={data:OFF||ls.get('sc_local',{shows:{}}),save(){if(!OFF)ls.set('sc_local',this.data)}};
const lsh=id=>(L.data.shows[id]=L.data.shows[id]||{songs:{},live:{}});
function cacheShow(id){if(id&&st.shows[id])ls.set('sc_cache_'+id,{show:st.shows[id],songs:st.songs[id]||{},t:Date.now()})}
const isDb=()=>st.mode==='db';
async function dset(path,data){if(!isDb())return;try{await st.db.doc(path).set(data)}catch(e){fail(e)}}
async function ddel(path){if(!isDb())return;try{await st.db.doc(path).delete()}catch(e){fail(e)}}
const api={
  async saveShow(id,data){st.shows[id]=data;if(isDb())await dset('shows/'+id,data);else{lsh(id).meta=data;L.save()}},
  async saveSong(sid,id,data){(st.songs[sid]=st.songs[sid]||{})[id]=data;if(isDb())await dset('shows/'+sid+'/songs/'+id,data);else{lsh(sid).songs[id]=data;L.save()}},
  async delSong(sid,id){delete (st.songs[sid]||{})[id];if(isDb())await ddel('shows/'+sid+'/songs/'+id);else{delete lsh(sid).songs[id];L.save()}},
  async delShow(id){const songs=Object.keys(st.songs[id]||{});delete st.shows[id];if(isDb()){for(const s of songs)await ddel('shows/'+id+'/songs/'+s);await ddel('shows/'+id)}else{delete L.data.shows[id];L.save()}},
  async saveLive(sid,data){st.live[sid]=data;if(isDb())await dset('shows/'+sid+'/live/state',data);else{lsh(sid).live=data;L.save()}},
  async sendMsg(sid,data){st.msg[sid]=data;if(isDb())await dset('shows/'+sid+'/live/msg',data);else showMsg(sid)},
  async setReady(sid,dep,data){(st.ready[sid]=st.ready[sid]||{})[dep]=data;if(isDb())await dset('shows/'+sid+'/ready/'+dep,data)},
  async addCom(sid,data){const id=uid();(st.coms[sid]=st.coms[sid]||{})[id]=data;if(isDb())await dset('shows/'+sid+'/comments/'+id,data);else{(lsh(sid).coms=lsh(sid).coms||{})[id]=data;L.save()}},
  async delCom(sid,id){delete (st.coms[sid]||{})[id];if(isDb())await ddel('shows/'+sid+'/comments/'+id);else{delete (lsh(sid).coms||{})[id];L.save()}}
};
function fail(e){
  if(e&&e.code==='invalid_argument'){st.readonly=true;toast('Nemáš oprávnění zapisovat – můžeš jen číst.');render()}
  else if(e&&e.code==='quota_exceeded')toast('Databáze je plná – smaž staré scénáře.');
  else{st.offline=true;netPill();toast('Bez signálu – změna se neuložila.')}
}
function loadLocal(){st.shows={};for(const[id,v]of Object.entries(L.data.shows)){st.shows[id]=v.meta;st.songs[id]=v.songs||{};st.live[id]=v.live||{};st.coms[id]=v.coms||{}}}
function loadCacheShows(){const c=ls.get('sc_shows_cache',null);if(c&&!Object.keys(st.shows).length){st.shows=c;for(const id in c){const s=ls.get('sc_cache_'+id,null);if(s&&!st.songs[id])st.songs[id]=s.songs}}}
function subscribeShows(){
  if(isDb()){
    const t=setTimeout(()=>{if(!st.loaded){loadCacheShows();st.offline=true;st.loaded=true;netPill();render()}},8000);
    st.db.collection('shows').onSnapshot(s=>{
      if(s.metadata.fromCache&&!s.docs.length&&Object.keys(st.shows).length)return;
      st.shows={};s.docs.forEach(d=>st.shows[d.id]=d.data());
      if(!s.metadata.fromCache){clearTimeout(t);ls.set('sc_shows_cache',st.shows);st.offline=false;netPill()}
      st.loaded=true;render();drawFolder();
    },()=>{clearTimeout(t);loadCacheShows();st.offline=true;st.loaded=true;netPill();render()});
  }else{loadLocal();st.loaded=true;render()}
}
function subscribeShow(id){
  if(curShowId===id)return;curShowId=id;
  subs.forEach(u=>u&&u());subs=[];
  if(!id||!isDb())return;
  const c=ls.get('sc_cache_'+id,null);if(c&&!st.songs[id])st.songs[id]=c.songs;
  subs.push(st.db.collection('shows/'+id+'/songs').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());if(s.metadata.fromCache&&!s.docs.length&&Object.keys(st.songs[id]||{}).length)return;st.songs[id]=m;if(!s.metadata.fromCache)cacheShow(id);onRemote()},()=>{}));
  subs.push(st.db.doc('shows/'+id+'/live/state').onSnapshot(s=>{st.live[id]=s.exists?s.data():{};onLive()},()=>{}));
  subs.push(st.db.doc('shows/'+id+'/live/msg').onSnapshot(s=>{st.msg[id]=s.exists?s.data():null;showMsg(id)},()=>{}));
  subs.push(st.db.collection('shows/'+id+'/ready').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());st.ready[id]=m;drawReady(id)},()=>{}));
  subs.push(st.db.collection('shows/'+id+'/comments').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());st.coms[id]=m;drawComs(id)},()=>{}));
}
function netPill(){const p=$('#net');if(!p)return;const off=OFF||st.offline||navigator.onLine===false;p.hidden=!off;p.textContent=OFF?'Offline kopie':'Bez signálu – uložená verze'}
addEventListener('online',()=>{st.offline=false;netPill()});addEventListener('offline',()=>{st.offline=true;netPill()});

/* ---------- derived ---------- */
function items(sid){return Object.entries(st.songs[sid]||{}).map(([id,v])=>({...v,id})).sort((a,b)=>(a.order||0)-(b.order||0))}
function plan(sid){
  const its=items(sid);let t=0,n=0,block=null,first=false;const songs=[];
  for(const it of its){if(it.kind==='block'){t+=it.gap||0;block=it;first=true;continue}
    if(it.skip)continue;
    n++;songs.push({...it,no:n,start:t,block,firstInBlock:first});t+=it.dur||0;first=false}
  return{its,songs,total:t};
}
const depts=sid=>(st.shows[sid]?.depts?.length)?st.shows[sid].depts:DEFAULT_DEPTS;
const presets=sid=>(st.shows[sid]?.presets?.length)?st.shows[sid].presets:DEFAULT_PRESETS;
function cueFor(s,dep){
  if(dep==='hoste'){const p=[];if(s.pos?.separ)p.push('Hlavní: '+s.pos.separ);if(s.pos?.host)p.push('Hosté: '+s.pos.host);if(s.cues?.hoste)p.push(s.cues.hoste);return p.join('\n')}
  return (s.cues||{})[dep]||'';
}
const myRoles=()=>ls.get('sc_roles',['all']);
const isAll=()=>myRoles().includes('all');
const roleLabel=sid=>{const D=depts(sid);return isAll()?'Režie':myRoles().map(r=>(D.find(d=>d.id===r)||{}).name||r).join(', ')};

/* ---------- routing: #home  #c-<id> (číst)  #u-<id> (upravit) ---------- */
function route(){const m=location.hash.slice(1).match(/^([cu])-([a-z0-9]+)$/);return m?{v:m[1],id:m[2]}:{v:'home'}}
addEventListener('hashchange',()=>{closeFolder();render();scrollTo(0,0)});
$('#logo').addEventListener('click',()=>{location.hash='home'});

/* ---------- UI state ---------- */
const posId=ls.get('sc_posid',{});      // read position per show = song id
const epos={};                          // edit position per show (item index)
let follow=ls.get('sc_follow',true),control=false;
const localRun={};let tick=null;
function idx(sid,p){p=p||plan(sid);const i=p.songs.findIndex(s=>s.id===posId[sid]);return i<0?0:i}
function setIdx(sid,i,p){p=p||plan(sid);i=Math.max(0,Math.min(p.songs.length-1,i));if(p.songs[i]){posId[sid]=p.songs[i].id;ls.set('sc_posid',posId)}return i}
if(ls.get('sc_night',false))document.body.classList.add('night');

function render(){
  const r=route();
  if(r.id)subscribeShow(r.id);
  netPill();
  if(!st.loaded){$('#app').innerHTML='<section class="stage"><div><p class="sub">Načítám…</p></div></section>';return}
  if(r.v==='home')return home();
  if(!st.shows[r.id]){$('#app').innerHTML='<section class="stage"><div><h1 class="mega">Scénář nenalezen</h1><button class="pill" data-a="home">Na úvod</button></div></section>';return}
  if(r.v==='c')return read(r.id);
  if(r.v==='u')return edit(r.id);
}
function onRemote(){const r=route();if(r.v==='u')editRefresh(r.id);else if(r.v==='c')read(r.id)}
function onLive(){const r=route();if(r.v!=='c')return;const lv=st.live[r.id]||{};
  if(follow&&!control&&lv.done&&lv.done!==seenDone&&Date.now()-lv.done<600000){seenDone=lv.done;finale(r.id,false)}
  if(follow&&!control&&lv.cur&&lv.cur!==posId[r.id]){posId[r.id]=lv.cur;ls.set('sc_posid',posId)}read(r.id)}

/* ---------- HOME ---------- */
function home(){
  $('#app').innerHTML=`
  <section class="stage"><div>
    <span class="tape" style="top:30px;left:6%;transform:rotate(-38deg)"></span>
    <span class="tape gr" style="bottom:60px;right:7%;transform:rotate(20deg)"></span>
    <h1 class="mega">Koncertní<br><span style="position:relative;display:inline-block">scénáře<span style="position:absolute;right:-90px;top:-50px">${SPARK()}</span></span></h1>
    <p class="sub">Celá show, <span class="circ">${SCRIBBLE}song po songu</span>. Každý vidí, co má dělat.</p>
    <div class="acts">
      ${NOED()?'':'<button class="pill big" data-a="create">Vytvořit scénář</button>'}
      <button class="pill big pk" data-a="pick">Číst scénář</button>
    </div>
    <div class="acts" id="installRow" hidden><button class="pill wh sm" data-a="install">Nainstalovat jako aplikaci</button></div>
  </div></section>
  <div class="stripe"></div>
  <p class="foot">${st.sb&&!OFF?'Před koncertem si scénář otevři se signálem – pak funguje i bez něj. Na telefonu si appku přidej na plochu (iPhone: Sdílet → Přidat na plochu).':OFF?'Offline kopie – funguje bez internetu, jen pro čtení.':isDb()?'Scénáře se ukládají sdíleně. Před koncertem si scénář otevři se signálem – pak vydrží i bez něj.':'Scénáře se ukládají jen v tomto prohlížeči.'}</p>`;
  checkInstall();
}
async function checkInstall(){try{const s=await st.desktop?.install?.state?.();const row=$('#installRow');if(row&&s==='available'){row.hidden=false}}catch(_){}}

/* ---------- FOLDER ---------- */
function sortedShows(){return Object.entries(st.shows).sort((a,b)=>String(b[1].date||'').localeCompare(String(a[1].date||''))||String(a[1].name).localeCompare(String(b[1].name)))}
function drawFolder(mode){
  const f=$('#folder');if(f.hidden)return;mode=mode||f.dataset.mode||'all';f.dataset.mode=mode;
  const list=sortedShows();
  f.innerHTML=`<div class="fin"><span class="tape" style="top:-8px;right:12%;transform:rotate(14deg)"></span>
  <h2>${mode==='read'?'Který scénář číst?':'Scénáře'}</h2>
  ${list.length?list.map(([id,s])=>{if(!st.songs[id]){const c=ls.get('sc_cache_'+id,null);if(c)st.songs[id]=c.songs}const p=plan(id);
    return `<div class="fi"><div><h3>${esc(s.name||'Bez názvu')}</h3><p>${esc([s.venue,s.date].filter(Boolean).join(' · '))}${p.songs.length?' · '+p.songs.length+' písní · '+fmt(p.total):''}</p></div>
    <div class="b"><button class="pill sm" data-go="c-${esc(id)}">Číst</button>${NOED()?'':`<button class="pill sm wh" data-go="u-${esc(id)}">Upravit</button>`}${!OFF?`<button class="pill sm pk" data-dl="${esc(id)}">Stáhnout offline</button>`:''}</div></div>`}).join('')
  :'<p class="empty">Zatím tu žádný scénář není.</p>'}
  <div class="mact">${NOED()?'':'<button class="pill pk" data-a="create">+ Nový scénář</button>'}${st.isAdmin?'<button class="pill wh" data-a="people">Lidé</button>':''}${st.logout?'<button class="pill wh" data-a="logout">Odhlásit</button>':''}</div>${st.me?`<p class="empty" style="font-size:14px">Přihlášen: ${esc(st.me.email)}</p>`:''}</div>`;
}
function openFolder(mode){const f=$('#folder');f.hidden=false;$('#folderBtn').setAttribute('aria-expanded','true');drawFolder(mode)}
function closeFolder(){$('#folder').hidden=true;$('#folderBtn').setAttribute('aria-expanded','false')}
$('#folderBtn').addEventListener('click',()=>{$('#folder').hidden?openFolder('all'):closeFolder()});

/* offline copy: one self-contained HTML file with this scénář */
async function downloadOffline(id){
  if(!st.songs[id]||!Object.keys(st.songs[id]).length){toast('Nejdřív scénář otevři, ať se načte.');return}
  const data={shows:{[id]:{meta:st.shows[id],songs:st.songs[id],live:{}}},savedAt:Date.now()};
  const json=JSON.stringify(data).replace(/</g,'\\u003c');
  const html='<!DOCTYPE html><html lang="cs"><head>'+STATIC_HEAD+'</head><body>'+STATIC_BODY+'<script>window.__OFFLINE__='+json+';<\/script><script>'+APP_SRC.replace(/<\/script/gi,'<\\/script')+'<\/script></body></html>';
  const name='Scenar - '+String(st.shows[id].name||'koncert').replace(/[\\/:*?"<>|]+/g,'-')+'.html';
  try{if(st.downloads)await st.downloads.save({filename:name,data:html});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}toast('Uloženo. Soubor otevřeš i bez internetu.')}catch(_){toast('Stažení se nepovedlo nebo bylo zrušeno.')}
}

/* ---------- READ: one song per screen ---------- */
function read(sid){
  const p=plan(sid),D=depts(sid),sh=st.shows[sid];
  if(!p.songs.length){$('#app').innerHTML=`<section class="stage"><div><h1 class="mega">${esc(sh.name)}</h1><p class="sub">Scénář je zatím prázdný.</p>${NOED()?'':`<button class="pill" data-go="u-${sid}">Upravit</button>`}</div></section>`;return}
  autoRoles(sid);
  control=!!ls.get('sc_ctl',{})[sid];
  const i=setIdx(sid,idx(sid,p),p);
  const s=p.songs[i],nx=p.songs[i+1];
  const CH=changes(sid),ch=CH[s.id],nCh=Object.keys(CH).length;
  const all=isAll();const roles=myRoles();
  const mine=all?D.map(d=>d.id):roles.filter(r=>D.some(d=>d.id===r));
  const dn=id=>(D.find(d=>d.id===id)||{}).name||id;
  const cards=mine.map(id=>{const v=cueFor(s,id);return `<div class="cue ${v?'':'none'} ${!all&&v?'mine':''} ${ch&&ch.keys.includes('c_'+id)?'changed':''}"><span class="k">${esc(dn(id))}</span><span class="v">${v?esc(v):'Nic – volno'}</span></div>`}).join('');
  const tcs=(s.timed||[]).filter(t=>all||t.dept==='all'||mine.includes(t.dept));
  const nextMine=nx?(all?[]:mine.map(id=>[id,cueFor(nx,id)]).filter(x=>x[1])):[];
  const lv=st.live[sid]||{};
  const showPos=!mine.includes('hoste');
  const posTxt=(()=>{const t=String(s.pos?.separ||'').replace(/ledka|molo|plošina|center/gi,'').replace(/[\s,–-]/g,'');return t||s.pos?.host?`<p class="sub" style="font-size:26px;margin-top:-8px">${t?esc(s.pos?.separ||''):''}${t&&s.pos?.host?' · ':''}${s.pos?.host?'hosté: '+esc(s.pos.host):''}</p>`:''})();
  const canMsg=!st.readonly&&(all||control);
  const links=(s.links||[]).map(l=>[l.label||l.url,safeUrl(l.url)]).filter(x=>x[1]);
  const photos=(s.photos||[]).filter(ph=>phUrl(ph)||phPath(ph));
  $('#app').innerHTML=`<section class="song">
    <div><button class="arr l" data-a="prev" ${i===0?'disabled':''} aria-label="Předchozí píseň">${ARROW_L}</button></div>
    <div class="sbody">
      <div class="bar2">
        <button class="rc ${all?'on':''}" data-a="roles">${all?'Vidím vše':'Moje role: '+esc(mine.map(dn).join(', '))}</button>
        ${isDb()?`<button class="rc ${control?'ctl':follow?'on':''}" data-a="follow">${control?'Řídím show':follow?'Sleduji režii':'Listuji sám'}</button>`:''}
        <button class="rc" data-a="list">Setlist</button>
        <button class="rc" data-a="day">Den a tým</button>
        ${canMsg?'<button class="rc" data-a="msg">Zpráva týmu</button>':''}
        <button class="rc" data-a="night">${document.body.classList.contains('night')?'Denní režim':'Noční režim'}</button>
        ${NOED()?'':`<button class="rc" data-go="u-${sid}">Upravit</button>`}
      </div>
      ${isDb()&&isAll()&&!NOED()?(lv.songStart&&!lv.done?`<div class="runbar"><span class="live">● Show běží</span><span>${control?'Řídíš ji ty – šipka vpravo spustí další song všem':'Řídí ji jiné zařízení'}</span>${control?'<button class="pill sm wh" data-a="stopshow">Zastavit čas</button>':'<button class="pill sm wh" data-a="takeover">Převzít řízení</button>'}</div>`:`<button class="pill big startshow" data-a="startshow">▶ Start pro všechny</button>`):''}
      <div class="clockline"><span>${esc(sh.name)}</span><span>Čas <b id="clock"></b></span><span class="slip" id="slip"></span></div>
      ${nCh&&!(nCh===1&&ch)?`<button class="chgall" data-a="list">Od minula se změnilo: ${nCh} ${plural(nCh,'píseň','písně','písní')} – ukázat</button>`:''}
      <div class="nextact" id="nextact" hidden></div>
      ${ch?`<div class="chg"><span class="tape"></span><b>${ch.nova?'Nové':'Změna od minula'}</b><span>${esc(chLabels(sid,ch))}</span><button class="pill sm" data-a="seen">Beru na vědomí</button></div>`:''}
      ${s.firstInBlock&&s.block?`<div class="blockb"><span class="tape"></span><b>${esc(s.block.title)}</b>${s.block.note?`<span>${esc(s.block.note)}</span>`:''}</div>`:''}
      <div class="num">${s.no}</div>
      <h1 class="title">${esc(s.title)}</h1>
      ${s.guests?`<p class="guests">${esc(s.guests)}</p>`:''}
      <div class="meta"><span>Stopáž <b>${fmt(s.dur)}</b></span><span>Start v show <b>${fmt(s.start)}</b></span><span>Píseň <b>${s.no} / ${p.songs.length}</b></span></div>
      ${s.alert?`<div class="alert"><span class="tape"></span>${esc(s.alert)}</div>`:''}
      ${all&&s.check?`<div class="chk">Ke kontrole: ${esc(s.check)}</div>`:''}
      ${showPos&&(s.pos?.separ||s.pos?.host)?`<div class="pos">${posChips(s.pos?.separ)}</div>${posTxt}`:''}
      <div class="timer"><div class="prog"><i id="pbar"></i></div><div class="ptime"><span id="pel">Čeká na start</span><span id="prem"></span></div></div>
      ${tcs.length?`<div class="tcs" id="tcs">${tcs.map(t=>`<div class="tc" data-t="${t.t}" data-x="${esc(t.text)}"><span class="w">${fmt(t.t)}</span><span>${esc(t.text)}${all||t.dept==='all'?'':' · '+esc(dn(t.dept))}</span></div>`).join('')}</div>`:''}
      ${planSvg(sid,s,'plan-read',false)}
      <div id="ready"></div>
      <div class="cues ${mine.length===1?'solo':''}">${cards}</div>
      ${s.note?`<div class="note">${esc(s.note)}</div>`:''}
      ${photos.length?`<div class="photos">${photos.map(ph=>`<button data-view="${esc(phUrl(ph))}" data-sbview="${esc(phPath(ph))}" aria-label="Zvětšit fotku"><img src="${esc(phUrl(ph))}" data-sbimg="${esc(phPath(ph))}" alt="${esc(ph.name||'Fotka k písni')}" loading="lazy"></button>`).join('')}</div>`:''}
      ${links.length?`<div class="links">${links.map(([l,u])=>`<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}</div>`:''}
      ${nx?`<div class="next"><span class="tape"></span><span class="l">Další${nx.firstInBlock&&nx.block?.note?' · před tím: '+esc(nx.block.note):''}</span><span class="t">${nx.no}. ${esc(nx.title)}</span>${nx.alert?`<span class="c" style="color:var(--red)">${esc(nx.alert)}</span>`:''}${nextMine.map(([id,v])=>`<span class="c">${esc(dn(id))}: ${esc(v)}</span>`).join('')}</div>`:'<div class="next"><span class="l">Poslední píseň</span><button class="pill" data-a="finale" style="justify-self:center">Konec show</button></div>'}
      <details class="coms" id="coms" ${ls.get('sc_comsopen',false)?'open':''}></details>
      <div class="etools"><button class="pill sm wh" data-a="start">${lv.cur===s.id&&lv.songStart?'Znovu odstartovat':'Start písně'}</button><button class="pill sm wh" data-a="full">Celá obrazovka</button></div>
    </div>
    <div><button class="arr r" data-a="${nx?'next':'finale'}" aria-label="${nx?'Další píseň':'Konec show'}">${ARROW_R}</button></div>
  </section>`;
  drawReady(sid);drawComs(sid);startTick(sid);fillSigned();
}
/* ready buttons + overview */
function drawReady(sid){
  const box=$('#ready');if(!box||route().v!=='c')return;
  const p=plan(sid),s=p.songs[idx(sid,p)];if(!s)return;
  const D=depts(sid),R=st.ready[sid]||{};
  const ok=d=>R[d]&&R[d].song===s.id;
  if(isAll()){
    if(!isDb()){box.innerHTML='';return}
    box.innerHTML=`<div class="rlist" aria-label="Kdo je připravený">${D.map(d=>`<span class="rl ${ok(d.id)?'on':''}">${esc(d.name)}${ok(d.id)?' ✓':''}</span>`).join('')}</div>`;
  }else{
    const mine=myRoles().filter(r=>D.some(d=>d.id===r));
    box.innerHTML=isDb()&&!st.readonly?`<div class="ready">${mine.map(r=>`<button class="rdy ${ok(r)?'on':''}" data-ready="${esc(r)}">${ok(r)?'Připraven ✓':'Jsem připraven'}${mine.length>1?' · '+esc((D.find(d=>d.id===r)||{}).name):''}</button>`).join('')}</div>`:'';
  }
}
/* team notes */
function drawComs(sid){
  const box=$('#coms');if(!box||route().v!=='c')return;
  const p=plan(sid),s=p.songs[idx(sid,p)];if(!s)return;
  const list=Object.entries(st.coms[sid]||{}).filter(([,c])=>c.song===s.id).sort((a,b)=>a[1].t-b[1].t);
  const open=box.open;const draft=$('#cin')?.value||'';
  box.innerHTML=`<summary><h3>Poznámky od týmu${list.length?' ('+list.length+')':''} ▾</h3></summary>
  ${list.map(([id,c])=>`<div class="com"><div><b>${esc(c.from||'?')}</b>${esc(c.text)}</div>${isAll()&&!st.readonly?`<button class="x" data-delcom="${esc(id)}" aria-label="Smazat poznámku">×</button>`:''}</div>`).join('')}
  ${st.readonly?'':`<form class="cform" id="cform"><input class="in" id="cin" maxlength="300" placeholder="Napiš poznámku k písni…" autocomplete="off"><button class="pill sm">Poslat</button></form>`}`;
  box.open=open;if(draft&&$('#cin'))$('#cin').value=draft;
}
function startTick(sid){
  clearInterval(tick);
  const upd=()=>{
    if(route().v!=='c'){clearInterval(tick);return}
    const c=$('#clock');if(c)c.textContent=new Date().toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'});
    const lv=st.live[sid]||{},p=plan(sid),s=p.songs[idx(sid,p)];if(!s)return;
    const sp=$('#slip');
    if(sp&&lv.showStart&&lv.songStart&&lv.cur){const cs=p.songs.find(x=>x.id===lv.cur);if(cs){const d=Math.round((lv.songStart-lv.showStart)/1000-cs.start);sp.className='slip '+(d>60?'late':'ok');sp.innerHTML=(d>=0?'Skluz ':'Napřed ')+'<b>'+fmt(Math.abs(d))+'</b>'}}
    const startMs=(lv.cur===s.id&&lv.songStart)||(localRun[sid]?.id===s.id?localRun[sid].t:null);
    const el=startMs?(Date.now()-startMs)/1000:null;
    const pb=$('#pbar');if(pb){const e=el||0;pb.style.width=Math.min(100,s.dur?e/s.dur*100:0)+'%';pb.classList.toggle('over',!!(s.dur&&e>s.dur));
      $('#pel').textContent=el!=null?fmt(e):'Čeká na start';$('#prem').textContent=el!=null&&s.dur?(e>s.dur?'přetah '+fmt(e-s.dur):'zbývá '+fmt(s.dur-e)):''}
    let nearest=null;
    document.querySelectorAll('#tcs .tc').forEach(x=>{const t=+x.dataset.t;x.className='tc';if(el==null)return;const d=t-el;
      if(d<-3)x.classList.add('done');else if(d<=5)x.classList.add('now');else if(d<=15)x.classList.add('soon');x.querySelector('.w').textContent=d>0?'za '+fmt(d):fmt(t);
      if(d>-3&&(!nearest||d<nearest.d))nearest={d,x:x.dataset.x}});
    const na=$('#nextact');
    if(na){if(nearest&&nearest.d<=60){na.hidden=false;na.className='nextact'+(nearest.d<=5?' now':'');na.textContent=(nearest.d>0?'Za '+fmt(nearest.d):'Teď')+' · '+nearest.x}else na.hidden=true}
  };
  upd();tick=setInterval(upd,500);
  cancelAnimationFrame(planRaf);
  const anim=()=>{if(route().v!=='c')return;const lv=st.live[sid]||{},p=plan(sid),s=p.songs[idx(sid,p)];if(s){const sm=(lv.cur===s.id&&lv.songStart)||(localRun[sid]?.id===s.id?localRun[sid].t:null);animPlan(sid,s,sm?(Date.now()-sm)/1000:null)}planRaf=requestAnimationFrame(anim)};
  if(document.getElementById('plan-read'))anim();
}
async function goSong(sid,i,start){
  const p=plan(sid);i=setIdx(sid,i,p);
  const s=p.songs[i];if(start)localRun[sid]={id:s.id,t:Date.now()};
  if(control||!isDb()){const lv=clone(st.live[sid]||{});lv.cur=s.id;delete lv.done;
    if(start){lv.songStart=Date.now();if(!lv.showStart||i===0)lv.showStart=Date.now()-s.start*1000}else lv.songStart=null;
    api.saveLive(sid,lv)}
  read(sid);scrollTo(0,0);
}
function setCtl(sid,v){const c=ls.get('sc_ctl',{});if(v)c[sid]=1;else delete c[sid];ls.set('sc_ctl',c)}
function stopFollowing(){if(!control&&isDb()&&follow){follow=false;ls.set('sc_follow',false)}}

/* ---------- messages ---------- */
let seenMsg=ls.get('sc_seenmsg',0);
function showMsg(sid){
  const m=st.msg[sid];if(!m||!m.t||m.t<=seenMsg||Date.now()-m.t>15*60000)return;
  if(m.from===DEVICE)return;
  const mine=myRoles();if(!(m.to==='all'||isAll()||mine.includes(m.to)))return;
  $('#msgov')?.remove();
  const D=depts(sid);const to=m.to==='all'?'Všem':(D.find(d=>d.id===m.to)||{}).name||'';
  const d=document.createElement('div');d.className='msgov';d.id='msgov';d.setAttribute('role','alert');
  d.innerHTML=`<div class="m"><small>Zpráva z režie · ${esc(to)} · ${new Date(m.t).toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'})}</small><h1>${esc(m.text)}</h1><button class="pill wh big" data-a="msgok">Rozumím</button></div>`;
  document.body.appendChild(d);try{navigator.vibrate?.([300,150,300])}catch(_){}
}
const DEVICE=ls.get('sc_dev',null)||(()=>{const v=uid();ls.set('sc_dev',v);return v})();
function openMsg(sid){
  const D=depts(sid);
  modal(`<h2>Zpráva týmu</h2><p>Komu:</p>
  <div class="tgt" id="tgt"><button class="on" data-to="all">Všem</button>${D.map(d=>`<button data-to="${esc(d.id)}">${esc(d.name)}</button>`).join('')}</div>
  <p>Klepni na zprávu a hned se pošle:</p>
  <div class="presets">${presets(sid).map((t,k)=>`<button class="preset" data-preset="${k}">${esc(t)}</button>`).join('')}</div>
  <form class="cform" id="mform"><input class="in" id="min" maxlength="120" placeholder="Vlastní zpráva…" autocomplete="off"><button class="pill sm">Poslat</button></form>
  <p style="font-size:14px">Předpřipravené zprávy upravíš v Upravit → Nastavení.</p>`);
}
async function sendMsg(sid,text){
  text=String(text||'').trim();if(!text)return;
  const to=document.querySelector('#tgt .on')?.dataset.to||'all';
  await api.sendMsg(sid,{text,to,t:Date.now(),from:DEVICE});closeModal();toast('Odesláno: '+text);
}

/* ---------- FINALE ---------- */
let seenDone=null,fwRaf=null;
async function finale(sid,mine){
  if($('#finov'))return;
  if(mine&&(control||!isDb())){const lv=clone(st.live[sid]||{});lv.done=Date.now();seenDone=lv.done;api.saveLive(sid,lv)}
  const sh=st.shows[sid]||{};const lv=st.live[sid]||{};
  const dur=lv.showStart?fmt((Date.now()-lv.showStart)/1000):'';
  const d=document.createElement('div');d.className='fin-ov';d.id='finov';
  d.innerHTML=`<canvas id="fw"></canvas><div class="msg"><h1>Zvládli<br>jsme to!</h1><p>${esc(sh.name||'')}${dur?' · show trvala '+dur:''}</p><button class="pill pk" data-a="finclose">Zpět do scénáře</button></div>`;
  document.body.appendChild(d);
  try{await document.documentElement.requestFullscreen?.()}catch(_){}
  fireworks($('#fw'));
}
function closeFinale(){cancelAnimationFrame(fwRaf);$('#finov')?.remove()}
function fireworks(cv){
  const cx=cv.getContext('2d');const dpr=Math.min(2,devicePixelRatio||1);
  const size=()=>{cv.width=cv.clientWidth*dpr;cv.height=cv.clientHeight*dpr};size();addEventListener('resize',size);
  const cols=['#C5DC49','#FEA7EF','#E0AAC2','#956DE6','#FFFFFF','#E8C04A'];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rockets=[],sparks=[];let last=0;
  const burst=(x,y)=>{const c=cols[Math.random()*cols.length|0],c2=cols[Math.random()*cols.length|0],n=70+Math.random()*50;
    for(let i=0;i<n;i++){const a=Math.PI*2*i/n,v=(2+Math.random()*4.5)*dpr;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,c:i%3?c:c2,dec:.008+Math.random()*.012})}};
  function step(noLaunch){
    cx.globalCompositeOperation='source-over';cx.fillStyle=getComputedStyle(document.body).getPropertyValue('--mag').trim()==='#120202'?'rgba(18,2,2,.22)':'rgba(148,26,128,.22)';cx.fillRect(0,0,cv.width,cv.height);
    cx.globalCompositeOperation='lighter';
    const now=performance.now();
    if(!noLaunch&&now-last>380+Math.random()*500){last=now;rockets.push({x:cv.width*(.1+.8*Math.random()),y:cv.height,vx:(Math.random()-.5)*2*dpr,vy:-(10+Math.random()*5)*dpr,ty:cv.height*(.12+.38*Math.random())})}
    for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.x+=r.vx;r.y+=r.vy;r.vy+=.12*dpr;
      cx.fillStyle='#fff';cx.fillRect(r.x-1.5*dpr,r.y,3*dpr,8*dpr);
      if(r.y<=r.ty||r.vy>=0){burst(r.x,r.y);rockets.splice(i,1)}}
    for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.vy=p.vy*.985+.05*dpr;p.life-=p.dec;
      if(p.life<=0){sparks.splice(i,1);continue}
      cx.globalAlpha=p.life;cx.fillStyle=p.c;cx.beginPath();cx.arc(p.x,p.y,2.2*dpr,0,7);cx.fill();cx.globalAlpha=1}
    if(!noLaunch)fwRaf=requestAnimationFrame(()=>step(false));
  }
  if(reduce){for(let i=0;i<6;i++)burst(cv.width*(.15+.7*Math.random()),cv.height*(.15+.4*Math.random()));for(let k=0;k<40;k++)step(true);return}
  step(false);
}

/* ---------- EDIT: one item per screen ---------- */
const saveT={};
function edit(sid){
  const its=items(sid),D=depts(sid),sh=st.shows[sid];
  if(!its.length){$('#app').innerHTML=`<section class="stage"><div><h1 class="mega">${esc(sh.name)}</h1><p class="sub">Prázdný scénář. Začni první písní, nebo vlož tabulku z Google Sheets.</p>
    <div class="acts"><button class="pill" data-a="addsong">+ První píseň</button><button class="pill pk" data-a="import">Vložit z tabulky</button><button class="pill wh" data-a="settings">Nastavení</button></div></div></section>`;return}
  const i=Math.max(0,Math.min(epos[sid]??0,its.length-1));epos[sid]=i;
  const it=its[i];const p=plan(sid);const sn=p.songs.find(x=>x.id===it.id);
  const ro=NOED()?'disabled':'';
  const coms=Object.values(st.coms[sid]||{}).filter(c=>c.song===it.id).sort((a,b)=>a.t-b.t);
  let body;
  if(it.kind==='block'){
    body=`<div class="blockb"><span class="tape"></span><b>Blok / přechod</b></div>
    <div class="ef"><label for="e_title">Název bloku</label><input class="in t" id="e_title" data-k="title" value="${esc(it.title)}" ${ro}></div>
    <div class="ef"><label for="e_note">Co se děje před blokem (mluví, pauza, převlek…)</label><input class="in g" id="e_note" data-k="note" value="${esc(it.note)}" ${ro}></div>
    <div class="ef" style="max-width:360px"><label for="e_gap">Odhad času přechodu (m:ss)</label><input class="in" id="e_gap" data-k="gap" data-t="time" value="${it.gap?fmt(it.gap):''}" placeholder="0:30" ${ro}></div>`;
  }else{
    body=`${it.skip?'<div class="skipb">Vynecháno – v koncertu se nezobrazí</div>':`<div class="num">${sn?sn.no:''}</div>`}
    <div class="ef"><label for="e_title">Název písně</label><input class="in t" id="e_title" data-k="title" value="${esc(it.title)}" ${ro}></div>
    <div class="ef"><label for="e_guests">Hosté</label><input class="in g" id="e_guests" data-k="guests" value="${esc(it.guests)}" placeholder="bez hostů" ${ro}></div>
    <div class="row2">
      <div class="ef"><label for="e_dur">Stopáž (m:ss)</label><input class="in" id="e_dur" data-k="dur" data-t="time" value="${it.dur?fmt(it.dur):''}" inputmode="numeric" ${ro}></div>
      <div class="ef"><label for="e_ps">Pozice interpret</label><input class="in" id="e_ps" data-k="pos.separ" value="${esc(it.pos?.separ)}" placeholder="LEDka / Molo / Plošina" ${ro}></div>
      <div class="ef"><label for="e_ph">Pozice hosté</label><input class="in" id="e_ph" data-k="pos.host" value="${esc(it.pos?.host)}" ${ro}></div>
    </div>
    <div class="ef"><label for="e_alert">Výstraha pro všechny (velká červená)</label><input class="in" id="e_alert" data-k="alert" value="${esc(it.alert)}" placeholder="např. Black out na konci" ${ro}></div>
    <div class="ecues">${D.filter(d=>d.id!=='hoste').map(d=>`<div class="ecue"><label for="e_c_${esc(d.id)}">${esc(d.name)}</label><textarea id="e_c_${esc(d.id)}" data-k="cues.${esc(d.id)}" rows="2" placeholder="${esc(d.hint||'')}" ${ro}>${esc((it.cues||{})[d.id])}</textarea></div>`).join('')}
      ${D.some(d=>d.id==='hoste')?`<div class="ecue"><label for="e_c_hoste">${esc(D.find(d=>d.id==='hoste').name)} – příchody a odchody</label><textarea id="e_c_hoste" data-k="cues.hoste" rows="2" placeholder="kdy kdo přichází a odchází (pozice se píšou výš)" ${ro}>${esc(it.cues?.hoste)}</textarea></div>`:''}</div>
    ${planEditorHtml(sid,it)}
    <div class="ef"><label for="e_note">Poznámka pro všechny</label><textarea class="in" id="e_note" data-k="note" rows="2" ${ro}>${esc(it.note)}</textarea></div>
    <div class="ef"><label for="e_check">Ke kontrole (vidí jen režie)</label><input class="in" id="e_check" data-k="check" value="${esc(it.check)}" ${ro}></div>
    <div class="ef"><label>Časované cue – při koncertu se odpočítávají</label>
      ${(it.timed||[]).map((c,k)=>`<div class="trow"><input class="in" id="tc_t_${k}" data-ti="${k}" data-tk="t" value="${fmt(c.t)}" aria-label="Čas" ${ro}><select class="in" id="tc_d_${k}" data-ti="${k}" data-tk="dept" aria-label="Role" ${ro}>${D.map(d=>`<option value="${esc(d.id)}" ${d.id===c.dept?'selected':''}>${esc(d.name)}</option>`).join('')}<option value="all" ${c.dept==='all'?'selected':''}>Všichni</option></select><input class="in tx" id="tc_x_${k}" data-ti="${k}" data-tk="text" value="${esc(c.text)}" placeholder="co se má stát" ${ro}><button class="x" data-deltc="${k}" aria-label="Smazat cue" ${ro}>×</button></div>`).join('')}
      ${NOED()?'':'<div><button class="link" data-a="addtc">+ přidat časované cue</button></div>'}</div>
    <div class="ef"><label>Odkazy (vizuál, reference, playlist…)</label>
      ${(it.links||[]).map((l,k)=>`<div class="trow" style="grid-template-columns:minmax(0,200px) minmax(0,1fr) 44px"><input class="in" id="ln_l_${k}" data-li="${k}" data-lk="label" value="${esc(l.label)}" placeholder="název" ${ro}><input class="in" id="ln_u_${k}" data-li="${k}" data-lk="url" value="${esc(l.url)}" placeholder="https://…" inputmode="url" ${ro}><button class="x" data-dellink="${k}" aria-label="Smazat odkaz" ${ro}>×</button></div>`).join('')}
      ${NOED()?'':'<div><button class="link" data-a="addlink">+ přidat odkaz</button></div>'}</div>
    <div class="ef"><label>Fotky (vizuál na LED, rekvizita, pozice…)</label>
      <div class="ephotos">${(it.photos||[]).map((ph,k)=>`<div><img src="${esc(phUrl(ph))}" data-sbimg="${esc(phPath(ph))}" alt="${esc(ph.name||'fotka')}">${NOED()?'':`<button class="x" data-delphoto="${k}" aria-label="Odebrat fotku">×</button>`}</div>`).join('')}</div>
      ${NOED()?'':st.assets?'<div><label class="link" style="display:inline-block">+ přidat fotku<input type="file" id="photoin" accept="image/*" multiple hidden></label></div>':'<p style="font-size:14px;color:var(--rose)">Fotky můžou přidávat jen editoři (Editor v Sdílet).</p>'}</div>
    ${coms.length?`<div class="coms"><h3>Poznámky od týmu (${coms.length})</h3>${coms.map(c=>`<div class="com"><div><b>${esc(c.from||'?')}</b>${esc(c.text)}</div></div>`).join('')}</div>`:''}`;
  }
  $('#app').innerHTML=`<section class="song">
    <div><button class="arr l" data-a="eprev" ${i===0?'disabled':''} aria-label="Předchozí">${ARROW_L}</button></div>
    <div class="sbody">
      <div class="bar2"><button class="rc" data-go="c-${sid}">Číst scénář</button><button class="rc" data-a="list">Seznam písní</button><button class="rc" data-a="import">Vložit z tabulky</button><button class="rc" data-a="settings">Nastavení</button></div>
      <p class="sub" style="font-size:30px">${esc(sh.name)} <span class="counter">· ${i+1} / ${its.length} · celkem ${fmt(p.total)}</span></p>
      ${body}
      ${NOED()?'':`<div class="etools">
        <button class="pill sm" data-a="addsong">+ Píseň za</button><button class="pill sm pk" data-a="addblock">+ Blok za</button>
        <button class="pill sm wh" data-a="up">Posunout dřív</button><button class="pill sm wh" data-a="down">Posunout později</button>
        ${it.kind==='song'?`<button class="pill sm wh" data-a="skip">${it.skip?'Vrátit do show':'Vynechat'}</button>`:''}
        <button class="pill sm wh" data-a="dup">Duplikovat</button><button class="pill sm" style="background:var(--red)" data-a="del">Smazat</button></div>`}
    </div>
    <div><button class="arr r" data-a="enext" ${i>=its.length-1?'disabled':''} aria-label="Další">${ARROW_R}</button></div>
  </section>`;
  document.querySelectorAll('#app textarea').forEach(a=>{a.style.height='auto';a.style.height=Math.max(48,a.scrollHeight)+'px'});
  $('#photoin')?.addEventListener('change',e=>uploadPhotos(sid,e.target.files));
  bindPlanEditor(sid);fillSigned();
}
function editRefresh(sid){
  const its=items(sid);const it=its[epos[sid]??0];
  if(!it||!$('#e_title'))return edit(sid);
  document.querySelectorAll('#app [data-k]').forEach(el=>{if(el===document.activeElement||saveT[it.id])return;const v=getPath(it,el.dataset.k);el.value=el.dataset.t==='time'?(v?fmt(v):''):(v??'')});
}
const getPath=(o,k)=>k.split('.').reduce((a,p)=>a?.[p],o);
function setPath(o,k,v){const p=k.split('.');let c=o;for(let i=0;i<p.length-1;i++)c=c[p[i]]=c[p[i]]||{};c[p.at(-1)]=v}
const curItem=sid=>items(sid)[epos[sid]??0];
async function patchCur(sid,fn){const it=clone(curItem(sid));const id=it.id;delete it.id;fn(it);await api.saveSong(sid,id,it);return id}
function queueSave(sid,id){clearTimeout(saveT[id]);saveT[id]=setTimeout(async()=>{await api.saveSong(sid,id,st.songs[sid][id]);delete saveT[id]},600)}
async function reorder(sid,ids){for(let i=0;i<ids.length;i++){const it=st.songs[sid][ids[i]];const o=(i+1)*10;if(it.order!==o)await api.saveSong(sid,ids[i],{...clone(it),order:o})}}
async function insertAfter(sid,data){
  const ids=items(sid).map(x=>x.id);const id=uid();const at=ids.length?(epos[sid]??0)+1:0;
  st.songs[sid]=st.songs[sid]||{};ids.splice(at,0,id);
  await api.saveSong(sid,id,{...data,order:at*10+5});await reorder(sid,ids);
  epos[sid]=at;edit(sid);const f=$('#e_title');if(f){f.focus();f.select()}
}
const newSong=()=>({kind:'song',title:'Nová píseň',guests:'',dur:0,alert:'',pos:{separ:'',host:''},cues:{},note:'',check:'',timed:[],links:[],photos:[]});
async function shrink(file){
  try{const img=await createImageBitmap(file);const k=Math.min(1,1600/Math.max(img.width,img.height));
    const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.82))}catch(_){return file}
}
async function uploadPhotos(sid,files){
  if(!st.assets||!files?.length)return;
  toast('Nahrávám fotky…');const added=[];
  for(const f of files){try{const b=await shrink(f);const r=await st.assets.upload(b);added.push({id:r.id,url:r.url||('/_blob/'+r.id),name:f.name})}catch(e){toast(e?.message||'Fotku se nepovedlo nahrát.')}}
  if(added.length){await patchCur(sid,it=>{it.photos=[...(it.photos||[]),...added]});toast('Přidáno fotek: '+added.length);edit(sid)}
}

/* ---------- live setlist (read mode list) ---------- */
async function moveSong(sid,id,dir){
  const ids=items(sid).filter(x=>x.kind==='song').map(x=>x.id);const all=items(sid).map(x=>x.id);
  const i=ids.indexOf(id),j=i+dir;if(j<0||j>=ids.length)return;
  const a=all.indexOf(ids[i]),b=all.indexOf(ids[j]);[all[a],all[b]]=[all[b],all[a]];await reorder(sid,all);
}

/* ---------- modals ---------- */
function modal(h){$('#modal').innerHTML=`<div class="modal" data-close="1"><div class="mbox">${h}</div></div>`}
function closeModal(){$('#modal').innerHTML=''}
function openRoles(sid){
  const D=depts(sid);const cur=new Set(myRoles());
  modal(`<h2>Co děláš?</h2><p>Vyber svou roli – uvidíš jen svoje věci. Můžeš vybrat i víc rolí.</p>
  <div class="roles" id="rolesel"><button class="rb ${cur.has('all')?'on':''}" data-role="all">Vše / režie<small>Vidím všechno, posílám zprávy</small></button>${D.map(d=>`<button class="rb ${cur.has(d.id)?'on':''}" data-role="${esc(d.id)}">${esc(d.name)}${d.hint?`<small>${esc(d.hint)}</small>`:''}</button>`).join('')}</div>
  <div class="mact"><button class="pill" data-a="rolesok">Hotovo</button></div>`);
}
function openList(sid){
  const r=route();
  if(r.v==='c'){const p=plan(sid);const curId=posId[sid];const CH=changes(sid);const canEdit=!NOED()&&isAll();
    const its=items(sid);let n=0;
    modal(`<h2>Setlist</h2>${canEdit?'<p style="font-size:15px">Změny se hned ukážou všem. Šipkami přesuneš píseň, „Vynechat“ ji skryje.</p>':''}<div class="slist">${its.map(it=>{
      if(it.kind==='block')return `<div class="sl blk"><span></span><span class="t">${esc(it.title)}${it.note?' · '+esc(it.note):''}</span><span></span></div>`;
      const no=it.skip?'–':++n;const k=p.songs.findIndex(s=>s.id===it.id);
      return `<div class="sl ${it.id===curId?'cur':''} ${it.skip?'skip':''}" ${it.skip?'':`data-jump="${k}" role="button" tabindex="0"`}><span class="n">${no}</span><span class="t">${esc(it.title)}${CH[it.id]?' <span class="cdot" title="Změna od minula">●</span>':''}</span>${canEdit?`<span class="ctl"><button data-mv="${esc(it.id)}" data-dir="-1" aria-label="Posunout dřív">↑</button><button data-mv="${esc(it.id)}" data-dir="1" aria-label="Posunout později">↓</button><button data-skip="${esc(it.id)}" style="padding:0 10px">${it.skip?'Vrátit':'Vynechat'}</button></span>`:`<span class="d">${it.skip?'':fmt(p.songs[k]?.start)}</span>`}</div>`}).join('')}</div>
    <div class="mact">${Object.keys(CH).length?'<button class="pill pk sm" data-a="seenall">Všechny změny beru na vědomí</button>':''}${control||!isDb()?'<button class="pill wh sm" data-a="resetclock">Vynulovat čas show</button>':''}<button class="pill sm" data-close="1">Zavřít</button></div>`);
  }else{const its=items(sid);const p=plan(sid);const cur=epos[sid]??0;
    modal(`<h2>Seznam písní</h2><div class="slist">${its.map((it,k)=>{const s=p.songs.find(x=>x.id===it.id);return it.kind==='block'?`<button class="sl blk ${k===cur?'cur':''}" data-ejump="${k}"><span></span><span class="t">${esc(it.title)}${it.note?' · '+esc(it.note):''}</span><span></span></button>`:`<button class="sl ${k===cur?'cur':''} ${it.skip?'skip':''}" data-ejump="${k}"><span class="n">${s?s.no:'–'}</span><span class="t">${esc(it.title)}</span><span class="d">${fmt(it.dur)}</span></button>`}).join('')}</div>
    <div class="mact"><button class="pill sm" data-close="1">Zavřít</button></div>`);
  }
  setTimeout(()=>document.querySelector('.sl.cur')?.scrollIntoView({block:'center'}),30);
}
function openSettings(sid){
  const sh=st.shows[sid];const D=depts(sid);
  setTimeout(()=>$('#planin')?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f||!st.assets)return;toast('Nahrávám půdorys…');try{const b=await shrink(f);const r=await st.assets.upload(b);const sh2=clone(st.shows[sid]);sh2.planImg=r.url||('/_blob/'+r.id);await api.saveShow(sid,sh2);toast('Půdorys nahrán. Napiš mi, ať ho překreslím.')}catch(err){toast('Nahrání se nepovedlo.')}}),50);
  modal(`<h2>Nastavení scénáře</h2>
  <div class="ef"><label for="s_name">Název</label><input class="in" id="s_name" value="${esc(sh.name)}"></div>
  <div class="row2"><div class="ef"><label for="s_artist">Interpret</label><input class="in" id="s_artist" value="${esc(sh.artist)}"></div>
  <div class="ef"><label for="s_venue">Místo</label><input class="in" id="s_venue" value="${esc(sh.venue)}"></div>
  <div class="ef"><label for="s_date">Datum</label><input class="in" type="date" id="s_date" value="${esc(sh.date)}"></div></div>
  <div class="ef"><label for="s_notes">Poznámky ke koncertu</label><textarea class="in" id="s_notes" rows="2">${esc(sh.notes)}</textarea></div>
  <div class="ef"><label for="s_depts">Role (jedna na řádek: název | popis)</label><textarea class="in" id="s_depts" rows="7" style="text-align:left">${esc(D.map(d=>d.name+(d.hint?' | '+d.hint:'')).join('\n'))}</textarea></div>
  <div class="ef"><label for="s_day">Rozpis dne (čas | co se děje)</label><textarea class="in" id="s_day" rows="6" style="text-align:left" placeholder="12:00 | Příjezd techniky&#10;16:00 | Zvukovka&#10;19:00 | Otevření haly&#10;20:30 | Start show">${esc(linesOf(sh.day,d=>d.t+' | '+d.what))}</textarea></div>
  <div class="ef"><label for="s_crew">Tým (jméno | role | telefon | e-mail)</label><textarea class="in" id="s_crew" rows="6" style="text-align:left" placeholder="Petr Novák | Kamera | +420 777 123 456 | petr@example.com">${esc(linesOf(sh.crew,c=>[c.name,(D.find(d=>d.id===c.dept)||{}).name||c.dept||'',c.phone||'',c.email||''].join(' | ')))}</textarea>
    ${st.isAdmin&&(sh.crew||[]).some(c=>c.email)?`<div class="invs">${(sh.crew||[]).map((c,k)=>c.email?`<button class="pill sm wh" data-invite="${k}">Pozvat: ${esc(c.name||c.email)}</button>`:'').join('')}</div>`:''}</div>
  <div class="ef"><label for="s_cast">Postavy na plánku (jméno | barva)</label><textarea class="in" id="s_cast" rows="3" style="text-align:left" placeholder="Separ | #C5DC49&#10;Host | #FEA7EF">${esc(linesOf(cast(sid),c=>c.name+' | '+(c.color||'')))}</textarea></div>
  <div class="ef"><label>Půdorys haly</label><p class="hint">${sh.stage?.svg?'Překreslený plánek je nahraný.':sh.planImg?'Půdorys je nahraný – zatím se ukazuje jako podklad. Napiš mi, ať ho překreslím.':'Nahraj půdorys (foto nebo screenshot) a já ho překreslím do kresleného plánku.'}</p>${st.assets?'<label class="link" style="display:inline-block">Nahrát půdorys<input type="file" id="planin" accept="image/*" hidden></label>':''}</div>
  <div class="ef"><label for="s_presets">Rychlé zprávy z režie (jedna na řádek)</label><textarea class="in" id="s_presets" rows="7" style="text-align:left">${esc(presets(sid).join('\n'))}</textarea></div>
  <div class="mact"><button class="pill" data-a="settingsok">Uložit</button><button class="pill pk" data-a="dupshow">Duplikovat jako šablonu</button><button class="pill wh" data-a="copytsv">Kopírovat do Sheets</button><button class="pill" style="background:var(--red)" data-a="delshow">Smazat scénář</button></div>`);
}
function openCreate(){
  modal(`<h2>Nový scénář</h2>
  <div class="ef"><label for="n_name">Název</label><input class="in" id="n_name" placeholder="Interpret – místo rok"></div>
  <div class="ef"><label for="n_tsv">Máš scénář v Google Sheets? Označ tabulku i s hlavičkou, zkopíruj a vlož sem (nepovinné)</label><textarea class="in" id="n_tsv" rows="5" style="text-align:left" placeholder="Sem vlož…"></textarea></div>
  <p id="n_prev"></p>
  <div class="mact"><button class="pill" data-a="createok">Vytvořit</button><button class="pill wh" data-close="1">Zrušit</button></div>`);
  $('#n_tsv').addEventListener('input',()=>{const r=parseTSV($('#n_tsv').value);$('#n_prev').textContent=r.items.length?`Rozpoznáno: ${r.items.filter(x=>x.kind==='song').length} písní a ${r.items.filter(x=>x.kind==='block').length} bloků.`:'Zatím nic nerozpoznáno – chybí hlavička tabulky?'});
  setTimeout(()=>$('#n_name').focus(),30);
}
function openImport(sid){
  modal(`<h2>Vložit z tabulky</h2><p>Označ v Google Sheets tabulku i s hlavičkou (TRACKLIST, HOST, STOPÁŽ, SEPAR POZICE, HOST POZICE, REŽIE, LED, KAMERA, SVĚTLA, LASER, STAGE, POZNÁMKA) a vlož ji sem. Přidá se na konec.</p>
  <textarea class="in" id="i_tsv" rows="8" style="text-align:left" placeholder="Sem vlož…"></textarea><p id="i_prev"></p>
  <div class="mact"><button class="pill" data-a="importok">Přidat</button><button class="pill wh" data-close="1">Zrušit</button></div>`);
  $('#i_tsv').addEventListener('input',()=>{const r=parseTSV($('#i_tsv').value);$('#i_prev').textContent=r.items.length?`Rozpoznáno: ${r.items.filter(x=>x.kind==='song').length} písní a ${r.items.filter(x=>x.kind==='block').length} bloků.`:'Zatím nic nerozpoznáno.'});
}
function parseTSV(txt){
  const rows=txt.split(/\r?\n/).map(r=>r.split('\t'));
  const hi=rows.findIndex(r=>r.some(c=>/tracklist|píseň|song|název/i.test(c)));
  if(hi<0)return{items:[]};
  const H=rows[hi].map(c=>c.trim().toLowerCase());
  const map={title:/tracklist|píseň|song|název/,guests:/^host$|^hosté$|guest/,dur:/stopáž|délka/,separ:/separ|interpret|hlavní/,host:/host pozice|pozice host/,led:/^režie$/,kamera:/kamera|camera/,laser:/laser/,troj:/trojúh|světl/,media:/^led|soubor|file/,stage:/^stage|rekvizit/,note:/poznámka|note/};
  const idx={};for(const[k,re]of Object.entries(map)){const i=H.findIndex((h,j)=>re.test(h)&&!Object.values(idx).includes(j));if(i>=0)idx[k]=i}
  const out=[];
  for(const r of rows.slice(hi+1)){
    const g=k=>idx[k]!=null?(r[idx[k]]||'').trim():'';
    let title=g('title');const blk=(title.match(/^blok\b.*$/i)||(r[0]||'').trim().match(/^blok\b.*$/i));
    if(blk){out.push({kind:'block',title:blk[0],note:r.map(c=>c.trim()).filter(c=>c&&!/^blok\b/i.test(c)).join(' – '),gap:0});continue}
    if(!title||/^celkem/i.test(title))continue;
    const cues={};for(const k of['led','kamera','laser','troj','media','stage'])if(g(k))cues[k]=g(k);
    out.push({kind:'song',title:title.replace(/^\d+\s+/,''),guests:g('guests'),dur:parseT(g('dur')),alert:'',pos:{separ:g('separ'),host:g('host')},cues,note:g('note'),check:'',timed:[]});
  }
  return{items:out};
}
let toastT=null,lastUndo=null;
function toast(msg,undo){clearTimeout(toastT);$('#toast').innerHTML=`<div class="toast"><span>${esc(msg)}</span>${undo?'<button data-a="undo">Vrátit</button>':''}</div>`;lastUndo=undo||null;toastT=setTimeout(()=>{$('#toast').innerHTML='';lastUndo=null},undo?7000:3500)}
async function newShow(name,rows){
  const id=uid();await api.saveShow(id,{name:name||'Nový scénář',artist:'',venue:'',date:'',notes:'',depts:DEFAULT_DEPTS,created:Date.now()});
  st.songs[id]=st.songs[id]||{};let o=0;for(const it of rows||[]){o+=10;await api.saveSong(id,uid(),{...it,order:o})}
  return id;
}

/* ---------- co se změnilo od minula (per zařízení a role) ---------- */
function fpSong(s,sid){
  const mine=isAll()?depts(sid).map(d=>d.id):myRoles();
  const o={t:s.title||'',a:s.alert||'',n:s.note||'',d:String(s.dur||0),
    tm:JSON.stringify((s.timed||[]).filter(t=>isAll()||t.dept==='all'||mine.includes(t.dept)).map(t=>[t.t,t.text])),
    mv:JSON.stringify((s.moves||[]).map(m=>[m.who,m.from,m.to,m.pts]))};
  mine.forEach(id=>o['c_'+id]=cueFor(s,id));return o;
}
const seenKey=sid=>'sc_seen_'+sid+'_'+myRoles().join(',');
function changes(sid){
  const p=plan(sid);if(!p.songs.length)return{};
  let seen=ls.get(seenKey(sid),null);
  if(!seen){seen={};p.songs.forEach(s=>seen[s.id]=fpSong(s,sid));ls.set(seenKey(sid),seen);return{}}
  const out={};
  p.songs.forEach(s=>{const f=fpSong(s,sid),o=seen[s.id];if(!o){out[s.id]={nova:true,keys:[]};return}
    const k=Object.keys(f).filter(x=>(o[x]??'')!==f[x]);if(k.length)out[s.id]={keys:k}});
  return out;
}
function markSeen(sid,ids){const seen=ls.get(seenKey(sid),{});plan(sid).songs.forEach(s=>{if(!ids||ids.includes(s.id))seen[s.id]=fpSong(s,sid)});ls.set(seenKey(sid),seen)}
function chLabels(sid,ch){
  if(ch.nova)return'Nová píseň ve scénáři';
  const D=depts(sid);const n={t:'název',a:'výstraha',n:'poznámka',d:'stopáž',tm:'časované cue',mv:'plánek stage'};
  return ch.keys.map(k=>k.startsWith('c_')?((D.find(d=>d.id===k.slice(2))||{}).name||k.slice(2)):n[k]).join(', ');
}
const plural=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c;

/* ---------- rozpis dne + tým ---------- */
function dayList(sh){return (sh.day||[]).map(d=>{const m=String(d.t||'').match(/(\d{1,2})[:.](\d{2})/);return{...d,m:m?(+m[1])*60+(+m[2]):9999}}).sort((a,b)=>a.m-b.m)}
const linesOf=(arr,f)=>(arr||[]).map(f).join('\n');
function parseLines(txt,n){return String(txt||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split('|').map(x=>x.trim());while(p.length<n)p.push('');return p})}
function deptIdByName(sid,name){const D=depts(sid);const n=String(name||'').toLowerCase();if(!n)return'';const d=D.find(x=>x.name.toLowerCase()===n||x.id===n)||D.find(x=>x.name.toLowerCase().startsWith(n));return d?d.id:''}
function openDay(sid){
  const sh=st.shows[sid];const day=dayList(sh);const now=new Date();const hm=now.getHours()*60+now.getMinutes();
  const today=!sh.date||sh.date===new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  let cur=-1;if(today)day.forEach((d,i)=>{if(d.m<=hm)cur=i});
  const D=depts(sid);const crew=sh.crew||[];
  modal(`<h2>Den koncertu</h2>${sh.venue||sh.date?`<p>${esc([sh.venue,sh.date?new Date(sh.date+'T12:00').toLocaleDateString('cs-CZ'):''].filter(Boolean).join(' · '))}</p>`:''}
  ${day.length?`<div class="day">${day.map((d,i)=>`<div class="dr ${i===cur?'cur':i<cur?'past':''}"><b>${esc(d.t)}</b><span>${esc(d.what)}</span></div>`).join('')}</div>`:'<p>Rozpis dne zatím není. Doplníš ho v Upravit → Nastavení.</p>'}
  <h2 style="margin-top:26px">Tým</h2>
  ${crew.length?`<div class="crew">${crew.map(c=>`<div class="cr"><span class="k">${esc((D.find(d=>d.id===c.dept)||{}).name||c.dept||'')}</span><b>${esc(c.name||c.email)}</b>${c.phone?`<a href="tel:${esc(String(c.phone).replace(/[^\d+]/g,''))}">${esc(c.phone)}</a>`:'<span></span>'}</div>`).join('')}</div>`:'<p>Tým zatím není vyplněný.</p>'}
  <div class="mact"><button class="pill sm" data-close="1">Zavřít</button></div>`);
  setTimeout(()=>document.querySelector('.dr.cur')?.scrollIntoView({block:'center'}),30);
}
function autoRoles(sid){
  try{if(localStorage.getItem('sc_roles')!==null||!st.me?.email)return;
    const c=(st.shows[sid]?.crew||[]).find(x=>String(x.email||'').toLowerCase()===st.me.email);
    if(c&&c.dept&&depts(sid).some(d=>d.id===c.dept))ls.set('sc_roles',[c.dept]);}catch(_){}
}

/* ---------- plánek stage ---------- */
const PW=1000,PH=640;
const DEF_STAGE=`<rect x="240" y="34" width="520" height="30" rx="4"/><path d="M150 78 H850 V300 H560 V450 H440 V300 H150 Z"/><circle cx="500" cy="528" r="66"/>
<path d="M120 600 q40 -14 80 0 t80 0 t80 0 M640 600 q40 -14 80 0 t80 0 t80 0" class="crowd"/>
<text x="500" y="56">LED</text><text x="500" y="190">STAGE</text><text x="500" y="384" transform="rotate(-90 500 384)">MOLO</text><text x="500" y="535">PLOŠINA</text>`;
const cleanSvg=s=>String(s||'').replace(/<\s*(script|foreignObject|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi,'').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'').replace(/(href|xlink:href)\s*=\s*("|')\s*javascript:[^"']*\2/gi,'');
function cast(sid){const sh=st.shows[sid]||{};return (sh.cast&&sh.cast.length)?sh.cast:[{id:'a',name:sh.artist||'Interpret',color:'#C5DC49'},{id:'h',name:'Host',color:'#FEA7EF'}]}
const initials=n=>String(n||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
function lastPositions(sid,songId){
  const pos={};for(const s of plan(sid).songs){if(s.id===songId)break;for(const m of s.moves||[])if(m.pts?.length)pos[m.who]=m.pts.at(-1)}return pos;
}
function planSvg(sid,s,id,edit){
  const sh=st.shows[sid]||{};const C=cast(sid);const mv=(s.moves||[]).filter(m=>m.pts?.length);
  const prev=lastPositions(sid,s.id);
  const bg=sh.stage?.svg?`<g class="sk">${cleanSvg(sh.stage.svg)}</g>`:sh.planImg?`<image href="" data-sbimg="${esc(sh.planImg)}" x="0" y="0" width="${PW}" height="${PH}" preserveAspectRatio="xMidYMid meet" opacity=".45"/>`:`<g class="sk">${DEF_STAGE}</g>`;
  const figs=C.map(c=>{const m=mv.find(x=>x.who===c.id);const p=m?m.pts[0]:prev[c.id];if(!p)return'';
    return `<g class="fig" data-who="${esc(c.id)}" transform="translate(${p[0]} ${p[1]})"><circle r="32" fill="${esc(c.color||'#C5DC49')}"/><text y="9">${esc(initials(c.name))}</text></g>`}).join('');
  const paths=mv.filter(m=>m.pts.length>1).map(m=>{const c=C.find(x=>x.id===m.who)||{};return `<polyline points="${m.pts.map(p=>p.join(',')).join(' ')}" stroke="${esc(c.color||'#fff')}"/><circle class="end" cx="${m.pts.at(-1)[0]}" cy="${m.pts.at(-1)[1]}" r="7" fill="${esc(c.color||'#fff')}"/>`}).join('');
  return `<div class="plan${edit?' edit':''}"><svg viewBox="0 0 ${PW} ${PH}" id="${id}" role="img" aria-label="Plánek stage"><defs><filter id="rough-${id}"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>
    <g filter="url(#rough-${id})">${bg}</g><g class="paths">${paths}</g><g class="figs">${figs}</g></svg>
    ${C.length?`<div class="legend">${C.map(c=>`<span><i style="background:${esc(c.color||'#C5DC49')}"></i>${esc(c.name)}</span>`).join('')}</div>`:''}</div>`;
}
function along(pts,f){
  if(pts.length===1)return pts[0];
  const seg=[];let tot=0;for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(d);tot+=d}
  let want=f*tot;for(let i=0;i<seg.length;i++){if(want<=seg[i]||i===seg.length-1){const k=seg[i]?Math.min(1,want/seg[i]):1;return[pts[i][0]+(pts[i+1][0]-pts[i][0])*k,pts[i][1]+(pts[i+1][1]-pts[i][1])*k]}want-=seg[i]}
  return pts.at(-1);
}
let planRaf=null;
function animPlan(sid,s,elapsed){
  const svg=document.getElementById('plan-read');if(!svg)return;
  const mv=(s.moves||[]).filter(m=>m.pts?.length>1);if(!mv.length)return;
  const dur=s.dur||60;const lo=Math.min(...mv.map(m=>m.from||0)),hi=Math.max(...mv.map(m=>m.to||dur));
  let t;if(elapsed!=null)t=elapsed;else if(matchMedia('(prefers-reduced-motion: reduce)').matches)t=lo;else{const c=(performance.now()/1000)%7/6;t=lo+Math.min(1,c)*(hi-lo)}
  for(const m of mv){const g=svg.querySelector(`.fig[data-who="${CSS.escape(m.who)}"]`);if(!g)continue;
    const a=m.from||0,b=m.to||dur;const f=Math.max(0,Math.min(1,b>a?(t-a)/(b-a):1));const p=along(m.pts,f);g.setAttribute('transform',`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`)}
}
function svgPoint(svg,e){const r=svg.getBoundingClientRect();return[Math.round((e.clientX-r.left)/r.width*PW),Math.round((e.clientY-r.top)/r.height*PH)]}
let selCast=null;
function bindPlanEditor(sid){
  const svg=document.getElementById('plan-edit');if(!svg||NOED())return;
  let pts=null;
  svg.addEventListener('pointerdown',e=>{if(!selCast){toast('Nejdřív vyber, kdo se hýbe.');return}e.preventDefault();svg.setPointerCapture(e.pointerId);pts=[svgPoint(svg,e)];
    const pl=document.createElementNS('http://www.w3.org/2000/svg','polyline');pl.id='drawing';pl.setAttribute('stroke',(cast(sid).find(c=>c.id===selCast)||{}).color||'#fff');svg.querySelector('.paths').appendChild(pl)});
  svg.addEventListener('pointermove',e=>{if(!pts)return;const p=svgPoint(svg,e),l=pts.at(-1);if(Math.hypot(p[0]-l[0],p[1]-l[1])>=12){pts.push(p);document.getElementById('drawing')?.setAttribute('points',pts.map(x=>x.join(',')).join(' '))}});
  const end=async()=>{if(!pts)return;const P=pts;pts=null;
    await patchCur(sid,it=>{it.moves=(it.moves||[]).filter(m=>m.who!==selCast);const old=(curItem(sid).moves||[]).find(m=>m.who===selCast);
      it.moves.push({who:selCast,pts:P.length<3?[P.at(-1)]:P,from:old?.from||0,to:old?.to||it.dur||0})});edit(sid)};
  svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
}
function planEditorHtml(sid,it){
  const C=cast(sid);if(!selCast||!C.some(c=>c.id===selCast))selCast=C[0]?.id||null;
  const ro=NOED()?'disabled':'';
  return `<div class="ef"><label>Plánek stage – kudy se kdo hýbe</label>
    <div class="castsel">${C.map(c=>`<button class="${c.id===selCast?'on':''}" data-cast="${esc(c.id)}" style="--cc:${esc(c.color||'#C5DC49')}">${esc(c.name)}</button>`).join('')}</div>
    ${planSvg(sid,it,'plan-edit',true)}
    <p class="hint">Vyber postavu a táhni prstem nebo myší, kudy jde. Krátké klepnutí = jen pozice. Kdo v písni nemá pohyb, stojí tam, kde skončil v minulé.</p>
    ${(it.moves||[]).map((m,k)=>`<div class="trow" style="grid-template-columns:minmax(0,1fr) 110px 110px 44px"><span class="mvn">${esc((C.find(c=>c.id===m.who)||{}).name||m.who)}${m.pts.length<2?' · jen pozice':''}</span><input class="in" id="mv_f_${k}" data-mi="${k}" data-mk="from" value="${fmt(m.from||0)}" aria-label="Od" ${ro}><input class="in" id="mv_t_${k}" data-mi="${k}" data-mk="to" value="${fmt(m.to||it.dur||0)}" aria-label="Do" ${ro}><button class="x" data-delmove="${k}" aria-label="Smazat pohyb" ${ro}>×</button></div>`).join('')}
  </div>`;
}

/* ---------- pozvánky / lidé (jen vlastní web) ---------- */
function inviteModal(name,link,email){
  const body=`Ahoj${name?' '+name:''}, posílám pozvánku do Koncertních scénářů Studio LARS. Otevři odkaz a nastav si heslo:\n${link}`;
  modal(`<h2>Pozvánka</h2><p>Pošli tenhle odkaz${name?' – '+esc(name):''}. Platí 14 dní.</p>
  <input class="in" id="invlink" value="${esc(link)}" readonly style="text-align:left">
  <div class="mact">${navigator.share?'<button class="pill" data-a="invshare">Sdílet</button>':''}<button class="pill pk" data-a="invcopy">Kopírovat</button>${email?`<a class="pill wh" href="mailto:${esc(email)}?subject=${encodeURIComponent('Pozvánka – Koncertní scénáře')}&body=${encodeURIComponent(body)}">E-mail</a>`:''}<button class="pill wh" data-close="1">Zavřít</button></div>`);
  $('#invlink').dataset.body=body;
}
async function doInvite(row){
  if(!st.invite){toast('Zvát jde jen ve vlastní webové verzi.');return}
  try{const link=await st.invite(row);inviteModal(row.name,link,row.email)}catch(e){toast(e.message||'Pozvánka se nepovedla.')}
}
function openPeople(){
  const T=(st.team||[]).slice().sort((a,b)=>String(a.name||a.email).localeCompare(String(b.name||b.email)));
  const R={admin:'Správce',editor:'Úpravy',crew:'Jen čtení'};
  modal(`<h2>Lidé</h2><p style="font-size:15px">Správce zve lidi a mění práva. „Úpravy“ může psát scénáře, „Jen čtení“ jen čte, potvrzuje Připraven a píše poznámky.</p>
  <div class="people">${T.map(t=>`<div class="pr"><div><b>${esc(t.name||t.email)}</b><small>${esc(t.email)}${t.user_id?'':' · ještě se nepřihlásil'}</small></div>
    <select class="in" data-trole="${esc(t.email)}" ${t.email===st.me?.email?'disabled':''}>${Object.entries(R).map(([k,v])=>`<option value="${k}" ${t.role===k?'selected':''}>${v}</option>`).join('')}</select>
    <button class="pill sm wh" data-reinv="${esc(t.email)}">${t.user_id?'Nové heslo':'Odkaz'}</button>${t.email===st.me?.email?'':`<button class="x" data-tdel="${esc(t.email)}" aria-label="Odebrat">×</button>`}</div>`).join('')}</div>
  <form class="cform" id="pform"><input class="in" id="p_name" placeholder="Jméno"><input class="in" id="p_mail" type="email" placeholder="e-mail" required><select class="in" id="p_role"><option value="crew">Jen čtení</option><option value="editor">Úpravy</option><option value="admin">Správce</option></select><button class="pill sm">Pozvat</button></form>`);
}

/* ---------- events ---------- */
document.addEventListener('submit',async e=>{
  e.preventDefault();const r=route();
  if(e.target.id==='cform'){const v=$('#cin').value.trim();if(!v)return;const p=plan(r.id),s=p.songs[idx(r.id,p)];
    await api.addCom(r.id,{song:s.id,text:v,from:roleLabel(r.id),t:Date.now()});$('#cin').value='';drawComs(r.id);$('#coms').open=true}
  if(e.target.id==='mform')sendMsg(r.id,$('#min').value);
  if(e.target.id==='pform'){const row={email:$('#p_mail').value.trim().toLowerCase(),name:$('#p_name').value.trim(),role:$('#p_role').value};if(!row.email)return;await doInvite(row);st.reloadTeam?.()}
});
document.addEventListener('toggle',e=>{if(e.target.id==='coms')ls.set('sc_comsopen',e.target.open)},true);
document.addEventListener('click',async e=>{
  if(!$('#folder').hidden&&!e.target.closest('#folder,#folderBtn'))closeFolder();
  const t=e.target.closest('[data-a],[data-go],[data-close],[data-role],[data-deltc],[data-jump],[data-ejump],[data-ready],[data-to],[data-preset],[data-mv],[data-skip],[data-delcom],[data-view],[data-dellink],[data-delphoto],[data-dl],[data-cast],[data-delmove],[data-invite],[data-reinv],[data-tdel]');if(!t)return;
  const r=route(),sid=r.id;
  if(t.dataset.close){if(e.target===t||t.tagName==='BUTTON')closeModal();return}
  if(t.dataset.go){closeModal();location.hash=t.dataset.go;return}
  if(t.dataset.dl){downloadOffline(t.dataset.dl);return}
  if(t.dataset.cast){selCast=t.dataset.cast;document.querySelectorAll('.castsel button').forEach(b=>b.classList.toggle('on',b===t));return}
  if(t.dataset.delmove!=null){await patchCur(sid,it=>it.moves.splice(+t.dataset.delmove,1));edit(sid);return}
  if(t.dataset.invite!=null){const c=(st.shows[sid].crew||[])[+t.dataset.invite];if(c)doInvite({email:c.email,name:c.name,dept:c.dept,phone:c.phone,role:'crew'});return}
  if(t.dataset.reinv){const m=(st.team||[]).find(x=>x.email===t.dataset.reinv);if(m)doInvite({email:m.email,name:m.name,role:m.role});return}
  if(t.dataset.tdel){if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='?';return}await st.delMember?.(t.dataset.tdel);openPeople();return}
  if(t.dataset.view){const v=document.createElement('div');v.className='viewer';v.innerHTML=`<img src="${esc(t.dataset.view)}" alt="Fotka k písni">`;v.addEventListener('click',()=>v.remove());document.body.appendChild(v);return}
  if(t.dataset.role){const box=$('#rolesel');if(t.dataset.role==='all'){box.querySelectorAll('.rb').forEach(b=>b.classList.toggle('on',b===t))}else{box.querySelector('[data-role=all]').classList.remove('on');t.classList.toggle('on')}return}
  if(t.dataset.to){document.querySelectorAll('#tgt button').forEach(b=>b.classList.toggle('on',b===t));return}
  if(t.dataset.preset!=null){sendMsg(sid,presets(sid)[+t.dataset.preset]);return}
  if(t.dataset.mv){e.stopPropagation();await moveSong(sid,t.dataset.mv,+t.dataset.dir);openList(sid);read(sid);return}
  if(t.dataset.skip){e.stopPropagation();const it=clone(st.songs[sid][t.dataset.skip]);it.skip=!it.skip;await api.saveSong(sid,t.dataset.skip,it);openList(sid);read(sid);return}
  if(t.dataset.ready){const p=plan(sid),s=p.songs[idx(sid,p)];const cur=(st.ready[sid]||{})[t.dataset.ready];
    await api.setReady(sid,t.dataset.ready,cur&&cur.song===s.id?{song:null,t:Date.now()}:{song:s.id,t:Date.now()});drawReady(sid);return}
  if(t.dataset.delcom){await api.delCom(sid,t.dataset.delcom);drawComs(sid);return}
  if(t.dataset.jump!=null){closeModal();stopFollowing();goSong(sid,+t.dataset.jump,false);return}
  if(t.dataset.ejump!=null){closeModal();epos[sid]=+t.dataset.ejump;edit(sid);scrollTo(0,0);return}
  if(t.dataset.deltc!=null){await patchCur(sid,it=>it.timed.splice(+t.dataset.deltc,1));edit(sid);return}
  if(t.dataset.dellink!=null){await patchCur(sid,it=>it.links.splice(+t.dataset.dellink,1));edit(sid);return}
  if(t.dataset.delphoto!=null){await patchCur(sid,it=>it.photos.splice(+t.dataset.delphoto,1));edit(sid);return}
  const a=t.dataset.a;
  switch(a){
    case'home':location.hash='home';break;
    case'create':closeFolder();openCreate();break;
    case'createok':{const res=parseTSV($('#n_tsv').value);const id=await newShow($('#n_name').value.trim(),res.items);closeModal();location.hash='u-'+id;break}
    case'pick':openFolder('read');break;
    case'install':try{await st.desktop.install.request()}catch(_){toast('Instalace se nepovedla.')}break;
    case'import':openImport(sid);break;
    case'importok':{const res=parseTSV($('#i_tsv').value);if(!res.items.length){toast('Nic k vložení.');break}let o=items(sid).at(-1)?.order||0;for(const it of res.items){o+=10;await api.saveSong(sid,uid(),{...it,order:o})}closeModal();toast(`Přidáno ${res.items.length} řádků.`);edit(sid);break}
    case'settings':openSettings(sid);break;
    case'settingsok':{const sh=clone(st.shows[sid]);const old=depts(sid);
      Object.assign(sh,{name:$('#s_name').value.trim()||'Bez názvu',artist:$('#s_artist').value.trim(),venue:$('#s_venue').value.trim(),date:$('#s_date').value,notes:$('#s_notes').value});
      const lines=$('#s_depts').value.split('\n').map(l=>l.trim()).filter(Boolean);const names=lines.map(l=>l.split('|')[0].trim());const seen=new Set();
      sh.depts=lines.map((l,i)=>{const[n,h]=l.split('|').map(x=>(x||'').trim());let ex=old.find(d=>d.name===n);if(!ex&&old[i]&&!names.includes(old[i].name))ex=old[i];let id=ex?ex.id:'d'+uid();if(seen.has(id))id='d'+uid()+i;seen.add(id);return{id,name:n,hint:h||''}});
      sh.day=parseLines($('#s_day').value,2).map(([t,what])=>({t,what}));
      sh.crew=parseLines($('#s_crew').value,4).map(([name,role,phone,email])=>({name,dept:deptIdByName(sid,role)||role,phone,email:email.toLowerCase()}));
      {const old=cast(sid);sh.cast=parseLines($('#s_cast').value,2).map(([name,color],i)=>({id:(old.find(c=>c.name===name)||old[i]||{}).id||('c'+uid()),name,color:/^#[0-9a-f]{3,8}$/i.test(color)?color:['#C5DC49','#FEA7EF','#956DE6','#E8C04A','#FFFFFF','#FF6B5E'][i%6]}));}
      sh.presets=$('#s_presets').value.split('\n').map(l=>l.trim()).filter(Boolean).slice(0,30);
      await api.saveShow(sid,sh);closeModal();render();break}
    case'dupshow':{const sh=clone(st.shows[sid]);const nid=await newShow(sh.name+' (kopie)',items(sid).map(({id,order,...x})=>clone(x)));const n=clone(st.shows[nid]);n.depts=sh.depts;n.presets=sh.presets;n.artist=sh.artist;n.venue=sh.venue;await api.saveShow(nid,n);closeModal();toast('Hotovo – upravuješ kopii.');location.hash='u-'+nid;break}
    case'delshow':{if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='Opravdu smazat?';break}await api.delShow(sid);closeModal();location.hash='home';toast('Scénář smazán.');break}
    case'copytsv':{const p=plan(sid),D=depts(sid).filter(d=>d.id!=='hoste');const cl=v=>String(v||'').replace(/[\t\n]+/g,' ');
      const lines=[['#','TRACKLIST','HOST','STOPÁŽ','ČAS SHOW','SEPAR POZICE','HOST POZICE',...D.map(d=>d.name),'POZNÁMKA'].join('\t')];
      for(const it of p.its){if(it.kind==='block'){lines.push(['',it.title,'','','',it.note].map(cl).join('\t'));continue}const s=p.songs.find(x=>x.id===it.id);if(!s)continue;lines.push([s.no,s.title,s.guests,fmt(s.dur),fmt(s.start),s.pos?.separ,s.pos?.host,...D.map(d=>(s.cues||{})[d.id]),s.note].map(cl).join('\t'))}
      try{await navigator.clipboard.writeText(lines.join('\n'));toast('Zkopírováno – vlož do Google Sheets.')}catch(_){toast('Prohlížeč kopírování nepovolil.')}break}
    case'roles':openRoles(sid);break;
    case'rolesok':{const v=[...document.querySelectorAll('#rolesel .rb.on')].map(b=>b.dataset.role);ls.set('sc_roles',v.length?v:['all']);closeModal();read(sid);break}
    case'list':openList(sid);break;
    case'day':openDay(sid);break;
    case'seen':{const p=plan(sid);markSeen(sid,[p.songs[idx(sid,p)].id]);read(sid);break}
    case'seenall':markSeen(sid);closeModal();read(sid);break;
    case'people':closeFolder();await st.reloadTeam?.();openPeople();break;
    case'logout':st.logout?.();break;
    case'invcopy':try{await navigator.clipboard.writeText($('#invlink').value);toast('Odkaz zkopírován.')}catch(_){$('#invlink').select()}break;
    case'invshare':try{await navigator.share({title:'Koncertní scénáře',text:$('#invlink').dataset.body})}catch(_){}break;
    case'msg':openMsg(sid);break;
    case'msgok':{const m=st.msg[sid];if(m){seenMsg=m.t;ls.set('sc_seenmsg',seenMsg)}$('#msgov')?.remove();break}
    case'night':document.body.classList.toggle('night');ls.set('sc_night',document.body.classList.contains('night'));read(sid);break;
    case'startshow':case'takeover':{control=true;setCtl(sid,true);if(a==='startshow')goSong(sid,idx(sid),true);else read(sid);toast(a==='startshow'?'Čas běží všem, kdo mají scénář otevřený.':'Řídíš show.');break}
    case'stopshow':{if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='Opravdu zastavit?';break}await api.saveLive(sid,{});for(const k in localRun)delete localRun[k];setCtl(sid,false);control=false;toast('Čas zastaven.');read(sid);break}
    case'follow':{if(control){control=false;follow=true}else if(follow)follow=false;else{control=true;toast('Tohle zařízení řídí show – ostatní ho sledují.')}ls.set('sc_follow',follow);setCtl(sid,control);
      if(follow&&!control){const lv=st.live[sid]||{};if(lv.cur){posId[sid]=lv.cur}}read(sid);break}
    case'prev':stopFollowing();goSong(sid,idx(sid)-1,false);break;
    case'next':stopFollowing();goSong(sid,idx(sid)+1,true);break;
    case'start':goSong(sid,idx(sid),true);break;
    case'finale':finale(sid,true);break;
    case'finclose':closeFinale();break;
    case'resetclock':closeModal();await api.saveLive(sid,{});for(const k in localRun)delete localRun[k];toast('Čas show vynulován.');read(sid);break;
    case'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(_){toast('Celá obrazovka tu není povolená.')}try{await navigator.wakeLock?.request('screen')}catch(_){}break;
    case'eprev':epos[sid]=(epos[sid]??0)-1;edit(sid);scrollTo(0,0);break;
    case'enext':epos[sid]=(epos[sid]??0)+1;edit(sid);scrollTo(0,0);break;
    case'addsong':insertAfter(sid,newSong());break;
    case'addblock':insertAfter(sid,{kind:'block',title:'Blok '+(items(sid).filter(x=>x.kind==='block').length+1),note:'Mluví',gap:0});break;
    case'up':case'down':{const ids=items(sid).map(x=>x.id);const i=epos[sid]??0,j=a==='up'?i-1:i+1;if(j<0||j>=ids.length)break;[ids[i],ids[j]]=[ids[j],ids[i]];await reorder(sid,ids);epos[sid]=j;edit(sid);break}
    case'skip':await patchCur(sid,it=>{it.skip=!it.skip});edit(sid);break;
    case'dup':{const it=clone(curItem(sid));delete it.id;delete it.order;if(it.title)it.title+=' (2)';insertAfter(sid,it);break}
    case'del':{const it=clone(curItem(sid));const id=it.id;delete it.id;await api.delSong(sid,id);edit(sid);toast(`Smazáno: ${it.title||'položka'}`,async()=>{await api.saveSong(sid,id,it);edit(sid)});break}
    case'addtc':await patchCur(sid,it=>{(it.timed=it.timed||[]).push({t:0,dept:depts(sid)[0].id,text:''})});edit(sid);break;
    case'addlink':await patchCur(sid,it=>{(it.links=it.links||[]).push({label:'',url:''})});edit(sid);break;
    case'undo':{const u=lastUndo;$('#toast').innerHTML='';lastUndo=null;if(u)u();break}
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches?.('.sl[data-jump]')){e.target.click();return}
  if(e.key==='Escape'){closeModal();closeFolder();document.querySelector('.viewer')?.remove();return}
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||$('#modal').innerHTML)return;
  const r=route();
  const nxt=['ArrowRight','PageDown'].includes(e.key)||(e.key===' '&&r.v==='c'),prv=['ArrowLeft','PageUp'].includes(e.key);
  if(!nxt&&!prv)return;e.preventDefault();
  if(r.v==='c'){if($('#msgov'))return;if($('#finov')){if(e.key!==' ')closeFinale();return}const p=plan(r.id),i=idx(r.id,p);if(nxt&&i>=p.songs.length-1){finale(r.id,true);return}stopFollowing();goSong(r.id,i+(nxt?1:-1),nxt)}
  else if(r.v==='u'){const n=items(r.id).length;epos[r.id]=Math.max(0,Math.min(n-1,(epos[r.id]??0)+(nxt?1:-1)));edit(r.id)}
});
document.addEventListener('input',e=>{
  const el=e.target,r=route();if(r.v!=='u'||NOED()||!el.closest('#app'))return;
  const cur=curItem(r.id);if(!cur)return;const id=cur.id;const it=clone(st.songs[r.id][id]);
  if(el.dataset.k){setPath(it,el.dataset.k,el.dataset.t==='time'?parseT(el.value):el.value)}
  else if(el.dataset.ti!=null){it.timed[+el.dataset.ti][el.dataset.tk]=el.dataset.tk==='t'?parseT(el.value):el.value}
  else if(el.dataset.li!=null){it.links[+el.dataset.li][el.dataset.lk]=el.value}
  else if(el.dataset.mi!=null){it.moves[+el.dataset.mi][el.dataset.mk]=parseT(el.value)}
  else return;
  st.songs[r.id][id]=it;queueSave(r.id,id);
  if(el.tagName==='TEXTAREA'){el.style.height='auto';el.style.height=Math.max(48,el.scrollHeight)+'px'}
});
document.addEventListener('change',async e=>{if(e.target.dataset?.trole){await st.setRole?.(e.target.dataset.trole,e.target.value);return}if(e.target.tagName==='SELECT'&&e.target.closest('#app'))e.target.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('focusout',e=>{const el=e.target;if((el.dataset?.t==='time'||el.dataset?.tk==='t'||el.dataset?.mk)&&el.value)el.value=fmt(parseT(el.value))});
let tx0=null,ty0=null;
document.addEventListener('touchstart',e=>{if(route().v!=='c'||e.target.closest('.modal,.cform,.plan'))return;tx0=e.touches[0].clientX;ty0=e.touches[0].clientY},{passive:true});
document.addEventListener('touchend',e=>{if(tx0==null||route().v!=='c')return;const dx=e.changedTouches[0].clientX-tx0,dy=e.changedTouches[0].clientY-ty0;tx0=null;
  if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6){const sid=route().id,p=plan(sid),i=idx(sid,p);if(dx<0&&i>=p.songs.length-1){finale(sid,true);return}stopFollowing();goSong(sid,i+(dx<0?1:-1),dx<0)}},{passive:true});
addEventListener('claude:export',e=>{const r=route();if(!r.id)return;const p=plan(r.id),D=depts(r.id);e.detail.setRows('#app',p.songs.map(s=>{const o={'#':s.no,'Píseň':s.title,'Hosté':s.guests||'','Stopáž':fmt(s.dur),'Start':fmt(s.start),'Pozice':s.pos?.separ||'','Pozice hosté':s.pos?.host||''};D.forEach(d=>o[d.name]=d.id==='hoste'?(s.cues?.hoste||''):((s.cues||{})[d.id]||''));o['Poznámka']=s.note||'';return o}))});

/* ---------- vlastní web: Supabase ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(route().v==='home')checkInstall()});
function makeDb(sb){
  const store=new Map(),subsAll=new Set();
  const parentOf=p=>p.split('/').slice(0,-1).join('/');
  const showOf=p=>p.split('/')[1]||'';
  const emit=path=>{const par=parentOf(path);subsAll.forEach(x=>{if((x.kind==='doc'&&x.path===path)||(x.kind==='col'&&x.path===par))x.fire()})};
  const snapCol=path=>({docs:[...store.entries()].filter(([p])=>parentOf(p)===path).map(([p,d])=>({id:p.split('/').pop(),data:()=>d})),metadata:{fromCache:false}});
  const snapDoc=path=>({exists:store.has(path),data:()=>store.get(path)});
  async function load(x){
    const q=sb.from('docs').select('path,data');
    const {data,error}=await (x.kind==='col'?q.eq('parent',x.path).limit(5000):q.eq('path',x.path));
    if(error||!data){x.err&&x.err(error||new Error('offline'));return}
    if(x.kind==='col'){for(const p of [...store.keys()])if(parentOf(p)===x.path)store.delete(p)}else store.delete(x.path);
    data.forEach(r=>store.set(r.path,r.data));x.fire();
  }
  function sub(kind,path,cb,err){const x={kind,path,err,fire:()=>cb(kind==='col'?snapCol(path):snapDoc(path))};subsAll.add(x);load(x);return()=>subsAll.delete(x)}
  let down=false;
  sb.channel('docs-live').on('postgres_changes',{event:'*',schema:'public',table:'docs'},pl=>{
    if(pl.eventType==='DELETE'){const p=pl.old?.path;if(p&&store.has(p)){store.delete(p);emit(p)}}
    else if(pl.new?.path){store.set(pl.new.path,pl.new.data);emit(pl.new.path)}
  }).subscribe(status=>{if(status==='SUBSCRIBED'){if(down){down=false;subsAll.forEach(load)}}else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED')down=true});
  const W=async pr=>{const {error}=await pr;if(error){throw (error.code==='42501'||/row-level security/i.test(error.message||''))?{code:'invalid_argument'}:{code:'network',message:error.message}}};
  return{
    collection:path=>({onSnapshot:(cb,err)=>sub('col',path,cb,err)}),
    doc:path=>({onSnapshot:(cb,err)=>sub('doc',path,cb,err),
      set:async data=>{store.set(path,data);emit(path);await W(sb.from('docs').upsert({path,parent:parentOf(path),show_id:showOf(path),data}))},
      delete:async()=>{store.delete(path);emit(path);await W(sb.from('docs').delete().eq('path',path))}}),
    refetch:()=>subsAll.forEach(load)
  };
}
function parseInvite(){const m=location.hash.match(/invite=([a-z0-9]+)/i);if(!m)return null;const e=location.hash.match(/[&?]e=([^&]+)/);return{code:m[1],email:e?decodeURIComponent(e[1]):''}}
async function sbBoot(){
  const CFG=window.__SB_CFG__;
  const sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  st.sb=sb;
  const fn=async(body,auth)=>{const h={'content-type':'application/json',apikey:CFG.key,authorization:'Bearer '+CFG.key};
    if(auth){const {data}=await sb.auth.getSession();if(data.session)h.authorization='Bearer '+data.session.access_token}
    let r;try{r=await fetch(CFG.url+'/functions/v1/account',{method:'POST',headers:h,body:JSON.stringify(body)})}catch(_){throw new Error('Bez signálu – zkus to znovu.')}
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Chyba spojení.');return j};
  st.logout=async()=>{await sb.auth.signOut().catch(()=>{});['sc_shows_cache','sc_myrole'].forEach(k=>localStorage.removeItem(k));location.hash='home';location.reload()};
  const inv=parseInvite();
  let session=null;try{session=(await sb.auth.getSession()).data.session}catch(_){}
  if(inv||!session)return authScreen(sb,fn,inv);
  startApp(sb,fn,session);
}
function authScreen(sb,fn,inv){
  $('#folderBtn').hidden=true;closeFolder();
  let mode=inv?'invite':'login';
  const hasCache=!!ls.get('sc_shows_cache',null);
  const draw=msg=>{
    const T={login:'Přihlášení',invite:'Nastav si heslo',setup:'První spuštění'}[mode];
    $('#app').innerHTML=`<section class="stage"><div class="auth">
      <span class="tape" style="top:-14px;left:12%;transform:rotate(-12deg)"></span>
      <h1 class="mega" style="font-size:clamp(40px,8vw,84px)">Koncertní<br>scénáře</h1>
      <p class="sub">${T}</p>
      ${mode==='setup'?'<p class="hint">Zatím tu nikdo není. Založ účet správce – pak budeš zvát ostatní.</p>':''}
      ${mode==='invite'?'<p class="hint">Vítej v týmu! Zvol si heslo (aspoň 8 znaků), budeš ho zadávat při přihlášení.</p>':''}
      <form id="authform" class="authf">
        ${mode==='setup'?'<input class="in" id="a_name" placeholder="Tvoje jméno" autocomplete="name">':''}
        <input class="in" id="a_mail" type="email" placeholder="e-mail" autocomplete="username" required value="${esc(inv?.email||'')}" ${mode==='invite'&&inv?.email?'readonly':''}>
        <input class="in" id="a_pass" type="password" placeholder="heslo" autocomplete="${mode==='login'?'current-password':'new-password'}" required minlength="${mode==='login'?1:8}">
        ${mode!=='login'?'<input class="in" id="a_pass2" type="password" placeholder="heslo znovu" autocomplete="new-password" required>':''}
        <button class="pill big" id="a_go">${mode==='login'?'Přihlásit':'Hotovo'}</button>
        <p class="err" id="a_err" role="alert">${esc(msg||'')}</p>
      </form>
      ${mode==='login'?'<p class="hint">Zapomenuté heslo nebo nový člověk? Správce ti pošle odkaz.</p>':''}
      ${hasCache&&mode==='login'?'<button class="pill wh sm" id="a_off">Bez signálu – otevřít uloženou verzi</button>':''}
    </div></section>`;
    $('#authform').addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();const btn=$('#a_go');btn.disabled=true;
      const email=$('#a_mail').value.trim().toLowerCase(),pass=$('#a_pass').value;
      try{
        if(mode!=='login'&&pass!==$('#a_pass2').value)throw new Error('Hesla se neshodují.');
        if(mode==='setup')await fn({action:'setup',email,password:pass,name:$('#a_name').value.trim()});
        if(mode==='invite')await fn({action:'register',email,code:inv.code,password:pass});
        const {data,error}=await sb.auth.signInWithPassword({email,password:pass});
        if(error)throw new Error(/invalid/i.test(error.message)?'Špatný e-mail nebo heslo.':/fetch|network/i.test(error.message)?'Bez signálu – zkus to znovu.':error.message);
        history.replaceState(null,'',location.pathname+'#home');$('#folderBtn').hidden=false;startApp(sb,fn,data.session);
      }catch(err){btn.disabled=false;$('#a_err').textContent=err.message||'Nepovedlo se.'}
    },true);
    $('#a_off')?.addEventListener('click',()=>{$('#folderBtn').hidden=false;startApp(sb,fn,null)});
  };
  draw();
  if(!inv)fn({action:'status'}).then(j=>{if(!j.hasAdmin){mode='setup';draw()}}).catch(()=>{});
}
async function startApp(sb,fn,session){
  const email=String(session?.user?.email||ls.get('sc_me',''));st.me={email};if(email)ls.set('sc_me',email);
  let role=ls.get('sc_myrole',null);
  if(session){try{const {data,error}=await sb.from('team').select('role,name').eq('email',email).maybeSingle();if(!error){role=data?.role||null;ls.set('sc_myrole',role)}}catch(_){}}
  if(session&&!role&&navigator.onLine!==false){
    $('#app').innerHTML=`<section class="stage"><div><h1 class="mega" style="font-size:clamp(36px,7vw,72px)">Zatím bez přístupu</h1><p class="sub">Účet ${esc(email)} není v týmu. Požádej správce o pozvánku.</p><button class="pill" data-a="logout">Odhlásit</button></div></section>`;return}
  st.canEdit=role==='admin'||role==='editor';st.isAdmin=role==='admin';st.readonly=!session;
  st.db=makeDb(sb);st.mode='db';st.loaded=false;
  st.assets=st.canEdit?{upload:async blob=>{const path=uid()+'.jpg';const {error}=await sb.storage.from('photos').upload(path,blob,{contentType:blob.type||'image/jpeg',upsert:false});if(error)throw new Error('Nahrání se nepovedlo.');return{id:path,url:'sb:'+path}}}:null;
  st.sign=async paths=>{const {data,error}=await sb.storage.from('photos').createSignedUrls(paths,60*60*24*7);if(error)throw error;const o={};(data||[]).forEach(d=>{if(d.signedUrl&&d.path)o[d.path]=d.signedUrl});return o};
  st.invite=async row=>{const j=await fn({action:'invite',...row},true);return location.origin+location.pathname+'#invite='+j.code+'&e='+encodeURIComponent(row.email)};
  st.reloadTeam=async()=>{try{const {data}=await sb.from('team').select('*');if(data)st.team=data}catch(_){}};
  st.setRole=async(em,r)=>{const {error}=await sb.from('team').update({role:r}).eq('email',em);toast(error?'Nepovedlo se.':'Uloženo.');await st.reloadTeam()};
  st.delMember=async em=>{const {error}=await sb.from('team').delete().eq('email',em);toast(error?'Nepovedlo se.':'Odebráno.');await st.reloadTeam()};
  st.desktop={install:{state:async()=>installEvt?'available':'no',request:async()=>{if(installEvt){installEvt.prompt();installEvt=null;$('#installRow')&&($('#installRow').hidden=true)}}}};
  addEventListener('online',()=>st.db.refetch());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine!==false)st.db.refetch()});
  st.reloadTeam();
  subscribeShows();const r=route();curShowId=null;if(r.id)subscribeShow(r.id);render();
}

/* ---------- boot ---------- */
if(OFF){st.mode='local';loadLocal();st.loaded=true;const first=Object.keys(L.data.shows)[0];if(first&&!route().id)location.hash='c-'+first;render()}
else if(window.__SB_CFG__&&window.supabase){render();sbBoot()}
else{
  render();
  let decided=false;
  const toLocal=()=>{if(decided)return;decided=true;st.mode='local';subscribeShows()};
  const fb=setTimeout(()=>{if(!decided&&ls.get('sc_shows_cache',null)){loadCacheShows();st.offline=true;st.loaded=true;netPill();render()}else toLocal()},9000);
  (async()=>{let db=null;try{db=await window.claude?.use?.('db')}catch(_){}
    if(db&&!decided){decided=true;clearTimeout(fb);st.db=db;st.mode='db';st.loaded=false;subscribeShows();const r=route();if(r.id){curShowId=null;subscribeShow(r.id)}}
    else if(!db){clearTimeout(fb);toLocal()}
    try{st.assets=await window.claude?.use?.('assets')}catch(_){}
    try{st.downloads=await window.claude?.use?.('downloads')}catch(_){}
    try{st.desktop=await window.claude?.use?.('desktop')}catch(_){}
    if(route().v==='home')checkInstall();
    drawFolder();if(route().v==='u')edit(route().id);
  })();
}
}
