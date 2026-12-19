import re
s=open('/home/user/koncert-app/app.js').read()
feat=open('/home/user/koncert-app/features.js').read()
def R(a,b,cnt=1):
    global s
    n=s.count(a)
    assert n>=1,('missing',a[:80])
    if cnt==1: assert n==1,('multi',n,a[:80])
    s=s.replace(a,b)
R("readonly:!!OFF,loaded:false,offline:false};","readonly:!!OFF,canEdit:true,me:null,team:[],invite:null,signed:{},loaded:false,offline:false};\nconst NOED=()=>st.readonly||!st.canEdit;")
# edit gating
R("${st.readonly?'':'<button class=\"pill big\" data-a=\"create\">","${NOED()?'':'<button class=\"pill big\" data-a=\"create\">")
R("<button class=\"pill sm\" data-go=\"c-${esc(id)}\">Číst</button>${st.readonly?'':","<button class=\"pill sm\" data-go=\"c-${esc(id)}\">Číst</button>${NOED()?'':")
R("${st.readonly?'':'<div class=\"mact\"><button class=\"pill pk\" data-a=\"create\">+ Nový scénář</button></div>'}</div>`;",
  "<div class=\"mact\">${NOED()?'':'<button class=\"pill pk\" data-a=\"create\">+ Nový scénář</button>'}${st.isAdmin?'<button class=\"pill wh\" data-a=\"people\">Lidé</button>':''}${st.logout?'<button class=\"pill wh\" data-a=\"logout\">Odhlásit</button>':''}</div>${st.me?`<p class=\"empty\" style=\"font-size:14px\">Přihlášen: ${esc(st.me.email)}</p>`:''}</div>`;")
R("<p class=\"sub\">Scénář je zatím prázdný.</p>${st.readonly?'':","<p class=\"sub\">Scénář je zatím prázdný.</p>${NOED()?'':")
R("${st.readonly?'':`<button class=\"rc\" data-go=\"u-${sid}\">Upravit</button>`}","${NOED()?'':`<button class=\"rc\" data-go=\"u-${sid}\">Upravit</button>`}")
R("const ro=st.readonly?'disabled':'';","const ro=NOED()?'disabled':'';")
R("${st.readonly?'':'<div><button class=\"link\" data-a=\"addtc\">","${NOED()?'':'<div><button class=\"link\" data-a=\"addtc\">")
R("${st.readonly?'':'<div><button class=\"link\" data-a=\"addlink\">","${NOED()?'':'<div><button class=\"link\" data-a=\"addlink\">")
R("""<img src="${esc(/^\\/_blob\\//.test(ph.url||'')?ph.url:'')}" alt="${esc(ph.name||'fotka')}">${st.readonly?'':""","""<img src="${esc(phUrl(ph))}" data-sbimg="${esc(phPath(ph))}" alt="${esc(ph.name||'fotka')}">${NOED()?'':""")
R("${st.readonly?'':st.assets?","${NOED()?'':st.assets?")
R("${st.readonly?'':`<div class=\"etools\">","${NOED()?'':`<div class=\"etools\">")
R("const canEdit=!st.readonly&&isAll();","const canEdit=!NOED()&&isAll();")
R("if(r.v!=='u'||st.readonly||!el.closest('#app'))return;","if(r.v!=='u'||NOED()||!el.closest('#app'))return;")
# photos
R("const photos=(s.photos||[]).filter(ph=>/^\\/_blob\\//.test(ph.url||''));","const photos=(s.photos||[]).filter(ph=>phUrl(ph)||phPath(ph));")
R("""<button data-view="${esc(ph.url)}" aria-label="Zvětšit fotku"><img src="${esc(ph.url)}" alt""","""<button data-view="${esc(phUrl(ph))}" data-sbview="${esc(phPath(ph))}" aria-label="Zvětšit fotku"><img src="${esc(phUrl(ph))}" data-sbimg="${esc(phPath(ph))}" alt""")
R("const r=await st.assets.upload(b);added.push({id:r.id,url:'/_blob/'+r.id,name:f.name})","const r=await st.assets.upload(b);added.push({id:r.id,url:r.url||('/_blob/'+r.id),name:f.name})")
R("/* ---------- helpers ---------- */","""/* ---------- helpers ---------- */
const phPath=ph=>String(ph?.url||'').startsWith('sb:')?ph.url.slice(3):'';
const phUrl=ph=>/^\\/_blob\\//.test(ph?.url||'')?ph.url:(phPath(ph)&&st.signed[phPath(ph)])||'';
async function fillSigned(){
  const els=[...document.querySelectorAll('[data-sbimg]')].filter(e=>e.dataset.sbimg);if(!els.length||!st.sign)return;
  const want=[...new Set(els.map(e=>e.dataset.sbimg.replace(/^sb:/,'')))].filter(p=>!st.signed[p]);
  if(want.length){try{Object.assign(st.signed,await st.sign(want))}catch(_){}}
  els.forEach(e=>{const u=st.signed[e.dataset.sbimg.replace(/^sb:/,'')];if(u){if(e.tagName.toLowerCase()==='image')e.setAttribute('href',u);else e.src=u}});
  document.querySelectorAll('[data-sbview]').forEach(b=>{const u=st.signed[b.dataset.sbview];if(u)b.dataset.view=u});
}""")
# downloads fallback
R("try{await st.downloads.save({filename:name,data:html});","try{if(st.downloads)await st.downloads.save({filename:name,data:html});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}")
R("${st.downloads&&!OFF?`<button","${!OFF?`<button")
# read view
R("  const i=setIdx(sid,idx(sid,p),p);\n  const s=p.songs[i],nx=p.songs[i+1];","  autoRoles(sid);\n  const i=setIdx(sid,idx(sid,p),p);\n  const s=p.songs[i],nx=p.songs[i+1];\n  const CH=changes(sid),ch=CH[s.id],nCh=Object.keys(CH).length;")
R("const cards=mine.map(id=>{const v=cueFor(s,id);return `<div class=\"cue ${v?'':'none'} ${!all&&v?'mine':''}\">","const cards=mine.map(id=>{const v=cueFor(s,id);return `<div class=\"cue ${v?'':'none'} ${!all&&v?'mine':''} ${ch&&ch.keys.includes('c_'+id)?'changed':''}\">")
R("<button class=\"rc\" data-a=\"list\">Setlist</button>","<button class=\"rc\" data-a=\"list\">Setlist</button>\n        <button class=\"rc\" data-a=\"day\">Den a tým</button>")
R("      <div class=\"nextact\" id=\"nextact\" hidden></div>","      ${nCh&&!(nCh===1&&ch)?`<button class=\"chgall\" data-a=\"list\">Od minula se změnilo: ${nCh} ${plural(nCh,'píseň','písně','písní')} – ukázat</button>`:''}\n      <div class=\"nextact\" id=\"nextact\" hidden></div>\n      ${ch?`<div class=\"chg\"><span class=\"tape\"></span><b>${ch.nova?'Nové':'Změna od minula'}</b><span>${esc(chLabels(sid,ch))}</span><button class=\"pill sm\" data-a=\"seen\">Beru na vědomí</button></div>`:''}")
R("      <div id=\"ready\"></div>","      ${(s.moves||[]).some(m=>m.pts?.length)?planSvg(sid,s,'plan-read',false):''}\n      <div id=\"ready\"></div>")
R("  drawReady(sid);drawComs(sid);startTick(sid);\n}","  drawReady(sid);drawComs(sid);startTick(sid);fillSigned();\n}")
# tick: anim
R("  upd();tick=setInterval(upd,500);","  upd();tick=setInterval(upd,500);\n  cancelAnimationFrame(planRaf);\n  const anim=()=>{if(route().v!=='c')return;const lv=st.live[sid]||{},p=plan(sid),s=p.songs[idx(sid,p)];if(s){const sm=(lv.cur===s.id&&lv.songStart)||(localRun[sid]?.id===s.id?localRun[sid].t:null);animPlan(sid,s,sm?(Date.now()-sm)/1000:null)}planRaf=requestAnimationFrame(anim)};\n  if(document.getElementById('plan-read'))anim();")
# setlist dots
R("if(r.v==='c'){const p=plan(sid);const curId=posId[sid];","if(r.v==='c'){const p=plan(sid);const curId=posId[sid];const CH=changes(sid);")
R("<span class=\"n\">${no}</span><span class=\"t\">${esc(it.title)}</span>${canEdit?","<span class=\"n\">${no}</span><span class=\"t\">${esc(it.title)}${CH[it.id]?' <span class=\"cdot\" title=\"Změna od minula\">●</span>':''}</span>${canEdit?")
R("<div class=\"mact\">${control||!isDb()?'<button class=\"pill wh sm\" data-a=\"resetclock\">","<div class=\"mact\">${Object.keys(CH).length?'<button class=\"pill pk sm\" data-a=\"seenall\">Všechny změny beru na vědomí</button>':''}${control||!isDb()?'<button class=\"pill wh sm\" data-a=\"resetclock\">")
# edit view plan + bind
R("    ${coms.length?`<div class=\"coms\"><h3>Poznámky od týmu","    ${planEditorHtml(sid,it)}\n    ${coms.length?`<div class=\"coms\"><h3>Poznámky od týmu")
R("  $('#photoin')?.addEventListener('change',e=>uploadPhotos(sid,e.target.files));","  $('#photoin')?.addEventListener('change',e=>uploadPhotos(sid,e.target.files));\n  bindPlanEditor(sid);fillSigned();")
# settings
R("""  <div class="ef"><label for="s_presets">Rychlé zprávy z režie (jedna na řádek)</label>""","""  <div class="ef"><label for="s_day">Rozpis dne (čas | co se děje)</label><textarea class="in" id="s_day" rows="6" style="text-align:left" placeholder="12:00 | Příjezd techniky&#10;16:00 | Zvukovka&#10;19:00 | Otevření haly&#10;20:30 | Start show">${esc(linesOf(sh.day,d=>d.t+' | '+d.what))}</textarea></div>
  <div class="ef"><label for="s_crew">Tým (jméno | role | telefon | e-mail)</label><textarea class="in" id="s_crew" rows="6" style="text-align:left" placeholder="Petr Novák | Kamera | +420 777 123 456 | petr@example.com">${esc(linesOf(sh.crew,c=>[c.name,(D.find(d=>d.id===c.dept)||{}).name||c.dept||'',c.phone||'',c.email||''].join(' | ')))}</textarea>
    ${st.isAdmin&&(sh.crew||[]).some(c=>c.email)?`<div class="invs">${(sh.crew||[]).map((c,k)=>c.email?`<button class="pill sm wh" data-invite="${k}">Pozvat: ${esc(c.name||c.email)}</button>`:'').join('')}</div>`:''}</div>
  <div class="ef"><label for="s_cast">Postavy na plánku (jméno | barva)</label><textarea class="in" id="s_cast" rows="3" style="text-align:left" placeholder="Separ | #C5DC49&#10;Host | #FEA7EF">${esc(linesOf(cast(sid),c=>c.name+' | '+(c.color||'')))}</textarea></div>
  <div class="ef"><label>Půdorys haly</label><p class="hint">${sh.stage?.svg?'Překreslený plánek je nahraný.':sh.planImg?'Půdorys je nahraný – zatím se ukazuje jako podklad. Napiš mi, ať ho překreslím.':'Nahraj půdorys (foto nebo screenshot) a já ho překreslím do kresleného plánku.'}</p>${st.assets?'<label class="link" style="display:inline-block">Nahrát půdorys<input type="file" id="planin" accept="image/*" hidden></label>':''}</div>
  <div class="ef"><label for="s_presets">Rychlé zprávy z režie (jedna na řádek)</label>""")
R("""      sh.presets=$('#s_presets').value""","""      sh.day=parseLines($('#s_day').value,2).map(([t,what])=>({t,what}));
      sh.crew=parseLines($('#s_crew').value,4).map(([name,role,phone,email])=>({name,dept:deptIdByName(sid,role)||role,phone,email:email.toLowerCase()}));
      {const old=cast(sid);sh.cast=parseLines($('#s_cast').value,2).map(([name,color],i)=>({id:(old.find(c=>c.name===name)||old[i]||{}).id||('c'+uid()),name,color:/^#[0-9a-f]{3,8}$/i.test(color)?color:['#C5DC49','#FEA7EF','#956DE6','#E8C04A','#FFFFFF','#FF6B5E'][i%6]}));}
      sh.presets=$('#s_presets').value""")
R("""  modal(`<h2>Nastavení scénáře</h2>""","""  setTimeout(()=>$('#planin')?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f||!st.assets)return;toast('Nahrávám půdorys…');try{const b=await shrink(f);const r=await st.assets.upload(b);const sh2=clone(st.shows[sid]);sh2.planImg=r.url||('/_blob/'+r.id);await api.saveShow(sid,sh2);toast('Půdorys nahrán. Napiš mi, ať ho překreslím.')}catch(err){toast('Nahrání se nepovedlo.')}}),50);
  modal(`<h2>Nastavení scénáře</h2>""")
# events: features before events
R("/* ---------- events ---------- */",feat+"\n/* ---------- events ---------- */")
R("  if(e.target.id==='mform')sendMsg(r.id,$('#min').value);","""  if(e.target.id==='mform')sendMsg(r.id,$('#min').value);
  if(e.target.id==='pform'){const row={email:$('#p_mail').value.trim().toLowerCase(),name:$('#p_name').value.trim(),role:$('#p_role').value};if(!row.email)return;await doInvite(row);st.reloadTeam?.()}""")
R("[data-delphoto],[data-dl]');if(!t)return;","[data-delphoto],[data-dl],[data-cast],[data-delmove],[data-invite],[data-reinv],[data-tdel]');if(!t)return;")
R("  if(t.dataset.dl){downloadOffline(t.dataset.dl);return}","""  if(t.dataset.dl){downloadOffline(t.dataset.dl);return}
  if(t.dataset.cast){selCast=t.dataset.cast;document.querySelectorAll('.castsel button').forEach(b=>b.classList.toggle('on',b===t));return}
  if(t.dataset.delmove!=null){await patchCur(sid,it=>it.moves.splice(+t.dataset.delmove,1));edit(sid);return}
  if(t.dataset.invite!=null){const c=(st.shows[sid].crew||[])[+t.dataset.invite];if(c)doInvite({email:c.email,name:c.name,dept:c.dept,phone:c.phone,role:'crew'});return}
  if(t.dataset.reinv){const m=(st.team||[]).find(x=>x.email===t.dataset.reinv);if(m)doInvite({email:m.email,name:m.name,role:m.role});return}
  if(t.dataset.tdel){if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='?';return}await st.delMember?.(t.dataset.tdel);openPeople();return}""")
R("    case'list':openList(sid);break;","""    case'list':openList(sid);break;
    case'day':openDay(sid);break;
    case'seen':{const p=plan(sid);markSeen(sid,[p.songs[idx(sid,p)].id]);read(sid);break}
    case'seenall':markSeen(sid);closeModal();read(sid);break;
    case'people':closeFolder();await st.reloadTeam?.();openPeople();break;
    case'logout':st.logout?.();break;
    case'invcopy':try{await navigator.clipboard.writeText($('#invlink').value);toast('Odkaz zkopírován.')}catch(_){$('#invlink').select()}break;
    case'invshare':try{await navigator.share({title:'Koncertní scénáře',text:$('#invlink').dataset.body})}catch(_){}break;""")
R("  else if(el.dataset.li!=null){it.links[+el.dataset.li][el.dataset.lk]=el.value}","  else if(el.dataset.li!=null){it.links[+el.dataset.li][el.dataset.lk]=el.value}\n  else if(el.dataset.mi!=null){it.moves[+el.dataset.mi][el.dataset.mk]=parseT(el.value)}")
R("document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')e.target.dispatchEvent(new Event('input',{bubbles:true}))});",
  "document.addEventListener('change',async e=>{if(e.target.dataset?.trole){await st.setRole?.(e.target.dataset.trole,e.target.value);return}if(e.target.tagName==='SELECT'&&e.target.closest('#app'))e.target.dispatchEvent(new Event('input',{bubbles:true}))});")
R("document.addEventListener('focusout',e=>{const el=e.target;if((el.dataset?.t==='time'||el.dataset?.tk==='t')&&el.value)","document.addEventListener('focusout',e=>{const el=e.target;if((el.dataset?.t==='time'||el.dataset?.tk==='t'||el.dataset?.mk)&&el.value)")
# swipe shouldn't trigger while drawing on plan
R("if(route().v!=='c'||e.target.closest('.modal,.cform'))return;","if(route().v!=='c'||e.target.closest('.modal,.cform,.plan'))return;")
open('/home/user/koncert-app/app2.js','w').write(s)
print('ok')
s=open('/home/user/koncert-app/app2.js').read()
wb=open('/home/user/koncert-app/webboot.js').read()
R("/* ---------- boot ---------- */\nif(OFF){",wb+"\n/* ---------- boot ---------- */\nif(OFF){")
R("render()}\nelse{\n  render();\n  let decided=false;","render()}\nelse if(window.__SB_CFG__&&window.supabase){render();sbBoot()}\nelse{\n  render();\n  let decided=false;")
R("<p class=\"foot\">${OFF?","<p class=\"foot\">${st.sb&&!OFF?'Před koncertem si scénář otevři se signálem – pak funguje i bez něj. Na telefonu si appku přidej na plochu (iPhone: Sdílet → Přidat na plochu).':OFF?")
open('/home/user/koncert-app/app2.js','w').write(s)
print('ok2')
