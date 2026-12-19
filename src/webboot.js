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
