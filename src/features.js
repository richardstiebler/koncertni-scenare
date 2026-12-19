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
