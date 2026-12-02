const $=id=>document.getElementById(id), operation=$('operation'), files=$('files'), status=$('status'), download=$('download');
let selected=[], objectUrl=null, busy=false;
function clearResult(){if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;download.hidden=true;download.removeAttribute('href');status.textContent='';$('sitepanel').hidden=true;}
const SITE='https://pdfjuggle.com/';
const SITE_LINKS={
 merge:[['Merge PDFs online',SITE+'merge-pdf.php'],['Compress this PDF',SITE+'compress-pdf.php'],['PDF to Word',SITE+'pdf-to-word.php']],
 extract:[['Extract PDF pages online',SITE+'extract-pages.php'],['Split PDF',SITE+'split-pdf.php'],['Merge PDFs',SITE+'merge-pdf.php']],
 rotate:[['Rotate PDF online',SITE+'rotate-pdf.php'],['Merge PDFs',SITE+'merge-pdf.php'],['Compress PDF',SITE+'compress-pdf.php']],
 remove:[['Split PDF online',SITE+'split-pdf.php'],['Extract PDF pages',SITE+'extract-pages.php'],['Merge PDFs',SITE+'merge-pdf.php']],
 info:[['Merge PDFs',SITE+'merge-pdf.php'],['Compress PDF',SITE+'compress-pdf.php'],['PDF to Word',SITE+'pdf-to-word.php']]
};
// Premium-only tool pages on pdfjuggle.com (linked for Premium accounts).
const PREMIUM_LINKS=[
 ['Sign PDF',SITE+'sign-pdf.php'],
 ['OCR — scan to text',SITE+'pdf-ocr.php'],
 ['AI Summarizer',SITE+'ai-pdf-summarizer.php'],
 ['Translate PDF',SITE+'translate-pdf.php']
];

// ---------- PDFJuggle account (optional sign-in) ----------
// Credentials are sent ONLY to pdfjuggle.com over HTTPS. Passwords/codes are
// never stored or logged; only the session token + public status are kept.
const API=SITE+'api/';
let account=null; // {token,email,name,plan,billing_label,purchased,expires,days_left,premium_tools}
let memStore=null;
function storeGet(){try{return localStorage.getItem('pj_account');}catch(e){return memStore;}}
function storeSet(v){try{if(v===null)localStorage.removeItem('pj_account');else localStorage.setItem('pj_account',v);}catch(e){memStore=v;}}
async function apiPost(path,payload){
 const res=await fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 let data=null;try{data=await res.json();}catch(e){}
 if(res.status===401){const err=new Error('Session expired');err.code=401;throw err;}
 if(!res.ok||!data)throw new Error('Could not reach pdfjuggle.com. Check your connection and try again.');
 return data;
}
function saveAccount(data){
 account={token:data.token,email:data.email||'',name:data.name||'',plan:data.plan==='premium'?'premium':'free',billing_label:data.billing_label||'',purchased:data.purchased||'',expires:data.expires||'',days_left:(data.days_left===undefined||data.days_left===null)?null:data.days_left,premium_tools:Array.isArray(data.premium_tools)?data.premium_tools:[]};
 storeSet(JSON.stringify(account));
 renderAccount();
}
function clearAccount(){account=null;storeSet(null);renderAccount();}
function isPremium(){return !!account&&account.plan==='premium';}
function setText(id,value){$(id).textContent=(value===null||value===undefined||value==='')?'—':String(value);}
function renderAccount(){
 const loggedIn=!!account;
 document.body.classList.toggle('pj-is-premium',isPremium());
 renderUsage();
 $('signinbtn').hidden=loggedIn;
 $('accountchip').hidden=!loggedIn;
 if(!loggedIn){$('profilepanel').hidden=true;return;}
 $('accountemail').textContent=account.email||'';
 const initial=((account.name||account.email||'?').trim().charAt(0)||'?').toUpperCase();
 $('avatar').textContent=initial;
 const badge=$('planbadge');
 badge.textContent=isPremium()?'PREMIUM':'FREE';
 badge.classList.toggle('premium',isPremium());
 setText('pfname',account.name);
 setText('pfemail',account.email);
 setText('pfplan',isPremium()?'Premium':'Free');
 setText('pfbilling',account.billing_label);
 setText('pfpurchased',account.purchased);
 setText('pfexpires',account.expires);
 setText('pfdays',account.days_left===null?'—':account.days_left);
}
async function refreshAccount(){
 const raw=storeGet();if(!raw)return;
 let saved=null;try{saved=JSON.parse(raw);}catch(e){}
 if(!saved||!saved.token){storeSet(null);return;}
 account=saved;renderAccount(); // show cached state immediately
 try{
  const data=await apiPost('plugin-status.php',{token:saved.token});
  if(data&&data.ok){saveAccount(Object.assign({},data,{token:saved.token}));}
  else clearAccount();
 }catch(e){if(e&&e.code===401)clearAccount(); /* network hiccup: keep cached state */}
}
let useCode=false;
function showSigninError(msg){const el=$('signinerror');el.textContent=msg||'';el.hidden=!msg;}
$('signinbtn').onclick=()=>{$('signinpanel').hidden=false;$('profilepanel').hidden=true;showSigninError('');$('loginemail').focus();};
$('cancellogin').onclick=()=>{$('signinpanel').hidden=true;showSigninError('');};
$('codetoggle').onclick=()=>{
 useCode=!useCode;
 $('passwordbox').hidden=useCode;$('codebox').hidden=!useCode;
 $('codetoggle').textContent=useCode?'Use password instead':'Use plugin code instead';
 showSigninError('');
};
$('dologin').onclick=async()=>{
 const email=$('loginemail').value.trim();
 const secret=useCode?$('logincode').value.trim():$('loginpassword').value;
 if(!email){showSigninError('Enter your email address.');return;}
 if(!secret){showSigninError(useCode?'Enter your plugin code.':'Enter your password.');return;}
 const btn=$('dologin');btn.disabled=true;btn.textContent='Signing in…';showSigninError('');
 try{
  const payload=useCode?{email,code:secret,source:'chatgpt'}:{email,password:secret,source:'chatgpt'};
  const data=await apiPost('plugin-login.php',payload);
  if(data&&data.ok&&data.token){
   saveAccount(data);
   $('signinpanel').hidden=true;
   $('loginpassword').value='';$('logincode').value='';
  }else{
   showSigninError((data&&data.error)?String(data.error):'Sign-in failed. Check your details and try again.');
  }
 }catch(e){showSigninError(e&&e.message?e.message:'Could not sign in. Try again.');}
 finally{btn.disabled=false;btn.textContent='Sign in';}
};
$('accountchip').onclick=()=>{$('profilepanel').hidden=!$('profilepanel').hidden;$('signinpanel').hidden=true;};
$('signout').onclick=async()=>{
 const token=account&&account.token;
 clearAccount();$('profilepanel').hidden=true;
 if(token){try{await apiPost('plugin-logout.php',{token});}catch(e){/* already signed out locally */}}
};
// ---------- end account ----------

// ---------- free daily limit (client-side soft limit) ----------
// Guests + free-plan users: 5 successful operations/day. Premium: unlimited.
// Counter lives in localStorage (in-memory fallback); resets on a new date.
const FREE_LIMIT=5;
let memUsage=null;
function usageGet(){try{return localStorage.getItem('pj_usage');}catch(e){return memUsage;}}
function usageSet(v){try{localStorage.setItem('pj_usage',v);}catch(e){memUsage=v;}}
function todayStr(){const d=new Date();const m=String(d.getMonth()+1).padStart(2,'0');const day=String(d.getDate()).padStart(2,'0');return d.getFullYear()+'-'+m+'-'+day;}
function usageCount(){
 let u=null;try{u=JSON.parse(usageGet()||'null');}catch(e){}
 if(!u||u.date!==todayStr()||typeof u.count!=='number'||u.count<0)return 0;
 return u.count;
}
function recordUsage(){
 usageSet(JSON.stringify({date:todayStr(),count:usageCount()+1}));
 renderUsage();
}
function limitReached(){return !isPremium()&&usageCount()>=FREE_LIMIT;}
function renderUsage(){
 const el=$('usageline');
 if(isPremium()){el.textContent='Premium — unlimited operations';el.classList.add('premium');}
 else{const left=Math.max(0,FREE_LIMIT-usageCount());el.textContent='Free plan: '+left+' of '+FREE_LIMIT+' operations left today';el.classList.remove('premium');}
 $('limitsignin').hidden=!!account;
 if(!limitReached())$('limitpanel').hidden=true;
}
function showLimitPanel(){
 $('upsell').hidden=true; // limit panel carries the Premium CTA — never show two upsells at once
 $('limitpanel').hidden=false;
 $('limitpanel').scrollIntoView({block:'nearest'});
}
$('limitsignin').onclick=()=>{$('limitpanel').hidden=true;$('signinbtn').click();};
// ---------- end free daily limit ----------

function showSitePanel(mode){
 const box=$('sitelinks');box.replaceChildren();
 const links=[...(SITE_LINKS[mode]||[])];
 if(isPremium())links.push(...PREMIUM_LINKS);
 links.push(['All 90 tools →',SITE]);
 for(const [label,url] of links){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=label;box.append(a);}
 const pl=$('premiumline');
 if(isPremium()){
  pl.hidden=false;
  $('premiumlinetext').textContent='Premium active'+(account.days_left!==null?' — '+account.days_left+' days left':'')+'. Premium tool links above open unlocked on pdfjuggle.com.';
  $('upsell').hidden=true;
 }else{
  pl.hidden=true;
  $('upsell').hidden=false;
 }
 $('sitepanel').hidden=false;
}
function renderList(){const list=$('filelist');list.replaceChildren();selected.forEach((file,i)=>{const li=document.createElement('li');li.append(document.createTextNode(file.name+' '));if(operation.value==='merge'){for(const [label,offset] of [['Up',-1],['Down',1]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.disabled=busy||i+offset<0||i+offset>=selected.length;b.onclick=()=>{[selected[i],selected[i+offset]]=[selected[i+offset],selected[i]];clearResult();renderList();};li.append(b);}}list.append(li);});}
function refresh(){const mode=operation.value;$('rangebox').hidden=!['extract','remove','rotate'].includes(mode);$('anglebox').hidden=mode!=='rotate';$('pages').placeholder=mode==='rotate'?'Leave blank for all pages':'Enter page numbers';files.multiple=mode==='merge';clearResult();renderList();}
operation.onchange=refresh;files.onchange=()=>{selected=Array.from(files.files);clearResult();renderList();};$('pages').oninput=clearResult;$('angle').onchange=clearResult;
$('run').onclick=async()=>{
 if(busy)return;if(limitReached()){showLimitPanel();return;}clearResult();busy=true;for(const id of ['run','operation','files','pages','angle'])$(id).disabled=true;renderList();status.textContent='Processing locally…';
 try{
  const mode=operation.value, range=$('pages').value, angle=Number($('angle').value);
  if(mode==='merge'?selected.length<2:selected.length!==1)throw new Error(mode==='merge'?'Select at least two PDFs.':'Select exactly one PDF.');
  if(selected.length>10||selected.reduce((n,f)=>n+f.size,0)>50*1024*1024)throw new Error('Select at most 10 files totaling 50 MB.');
  const docs=[];let count=0;
  for(const f of selected){const doc=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{updateMetadata:false});count+=doc.getPageCount();if(count>2000)throw new Error('2,000-page limit exceeded.');docs.push(doc);}
  if(mode==='info'){status.textContent=`Pages: ${count}\nFile size: ${(selected[0].size/1024).toFixed(1)} KB`;showSitePanel(mode);recordUsage();return;}
  let out;
  if(mode==='rotate'){out=docs[0];const indices=range.trim()?parsePages(range,count):out.getPageIndices();for(const i of indices){const p=out.getPage(i);p.setRotation(PDFLib.degrees((p.getRotation().angle+angle)%360));}}
  else if(mode==='remove'){out=docs[0];const indices=parsePages(range,count);if(indices.length===count)throw new Error('Keep at least one page.');for(const i of indices.sort((a,b)=>b-a))out.removePage(i);}
  else {out=await PDFLib.PDFDocument.create();for(const doc of docs){const indices=mode==='extract'?parsePages(range,doc.getPageCount()):doc.getPageIndices();for(const p of await out.copyPages(doc,indices))out.addPage(p);}}
  const bytes=await out.save();objectUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));download.href=objectUrl;download.download=`pdfjuggle-${mode}.pdf`;download.hidden=false;status.textContent=`Ready: ${out.getPageCount()} pages. Download your new PDF.`;showSitePanel(mode);recordUsage();
 }catch(e){status.textContent='Could not process PDF: '+(e instanceof Error?e.message:'Unknown error');}finally{busy=false;for(const id of ['run','operation','files','pages','angle'])$(id).disabled=false;renderList();}
};
function applyResult(result){if(busy)return;const d=result?.structuredContent;if(!d||!['merge','extract','rotate','remove','info'].includes(d.operation))return;operation.value=d.operation;$('pages').value=typeof d.pages==='string'?d.pages.slice(0,250):'';$('angle').value=['90','180','270'].includes(d.angle)?d.angle:'90';refresh();}
refresh();renderAccount();refreshAccount();
if(window.parent!==window){window.addEventListener('message',event=>{if(event.source!==window.parent||event.data?.jsonrpc!=='2.0')return;const m=event.data;if(m.id===1&&!m.error){window.parent.postMessage({jsonrpc:'2.0',method:'ui/notifications/initialized',params:{}},'*');}if(m.method==='ui/notifications/tool-result')applyResult(m.params);});window.parent.postMessage({jsonrpc:'2.0',id:1,method:'ui/initialize',params:{appInfo:{name:'pdfjuggle',version:'0.2.0'},appCapabilities:{},protocolVersion:'2026-01-26'}},'*');}
