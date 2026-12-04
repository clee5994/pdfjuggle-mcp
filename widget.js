const $=id=>document.getElementById(id), operation=$('operation'), files=$('files'), status=$('status'), download=$('download');
let selected=[], objectUrl=null, busy=false;
function clearResult(){if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;download.hidden=true;download.removeAttribute('href');status.textContent='';$('sitepanel').hidden=true;}
const SITE='https://pdfjuggle.com/';
const SITE_LINKS={
 merge:[['Merge PDFs online',SITE+'merge-pdf.php'],['Compress this PDF',SITE+'compress-pdf.php'],['PDF to Word',SITE+'pdf-to-word.php']],
 split:[['Split PDF online',SITE+'split-pdf.php'],['Extract PDF pages',SITE+'extract-pages.php'],['Merge PDFs',SITE+'merge-pdf.php']],
 compress:[['Compress PDF online',SITE+'compress-pdf.php'],['Merge PDFs',SITE+'merge-pdf.php'],['PDF to Word',SITE+'pdf-to-word.php']],
 rotate:[['Rotate PDF online',SITE+'rotate-pdf.php'],['Merge PDFs',SITE+'merge-pdf.php'],['Compress PDF',SITE+'compress-pdf.php']],
 remove:[['Split PDF online',SITE+'split-pdf.php'],['Extract PDF pages',SITE+'extract-pages.php'],['Merge PDFs',SITE+'merge-pdf.php']]
};
// Smart suggestions after conversion (owner strategy, 4 Dec 2026):
// exam-looking filenames → student tools; everything else → corporate tools.
const STUDENT_LINKS=[
 ['Govt Exam Pack — photo + signature + docs',SITE+'govt-exam-pack.php'],
 ['Passport Photo Maker',SITE+'passport-photo-maker.php'],
 ['Signature Maker',SITE+'signature-maker.php'],
 ['Compress Image to KB',SITE+'compress-image-to-kb.php']
];
const CORPORATE_LINKS=[
 ['PDF to Word',SITE+'pdf-to-word.php'],
 ['Compress PDF',SITE+'compress-pdf.php'],
 ['Sign PDF',SITE+'sign-pdf.php'],
 ['Merge PDF',SITE+'merge-pdf.php']
];
const STUDENT_WORDS=['ssc','upsc','neet','jee','ibps','rrb','ctet','cuet','exam','photo','signature','pan','aadhaar','admit'];
function looksLikeStudent(files){const names=files.map(f=>f.name.toLowerCase()).join(' ');return STUDENT_WORDS.some(w=>names.includes(w));}
function fmtSize(n){if(n>=1024*1024)return (n/(1024*1024)).toFixed(2)+' MB';if(n>=1024)return (n/1024).toFixed(1)+' KB';return n+' bytes';}
// Premium tool pages on pdfjuggle.com (they open the pricing page for free accounts).
const PREMIUM_LINKS=[
 ['Sign PDF',SITE+'sign-pdf.php'],
 ['OCR — scan to text',SITE+'pdf-ocr.php'],
 ['AI Summarizer',SITE+'ai-pdf-summarizer.php'],
 ['Translate PDF',SITE+'translate-pdf.php']
];

// No account sign-in inside the ChatGPT app (OpenAI review, Dec 2026):
// accounts live at pdfjuggle.com — the widget only links there.

// ---------- free daily limit (client-side soft limit) ----------
// Free plan: 5 successful operations/day for everyone in the ChatGPT app.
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
function limitReached(){return usageCount()>=FREE_LIMIT;}
function renderUsage(){
 const el=$('usageline');
 const left=Math.max(0,FREE_LIMIT-usageCount());
 el.textContent='Free plan: '+left+' of '+FREE_LIMIT+' operations left today';
 if(!limitReached())$('limitpanel').hidden=true;
}
function showLimitPanel(){
 $('upsell').hidden=true; // limit panel carries the Premium CTA — never show two upsells at once
 $('limitpanel').hidden=false;
 $('limitpanel').scrollIntoView({block:'nearest'});
}
// ---------- end free daily limit ----------

function showSitePanel(mode,details){
 const box=$('sitelinks');box.replaceChildren();
 $('donedetails').textContent=details||'';
 const student=looksLikeStudent(selected);
 $('suggesthead').textContent=student?'Preparing for an exam? These free tools help:':'More tools people use at work:';
 const seen=new Set();const links=[];
 for(const l of [...(student?STUDENT_LINKS:CORPORATE_LINKS),...(SITE_LINKS[mode]||[]),...PREMIUM_LINKS]){if(!seen.has(l[1])){seen.add(l[1]);links.push(l);}}
 links.push(['All 92 tools →',SITE]);
 for(const [label,url] of links){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=label;box.append(a);}
 $('upsell').hidden=false;
 $('sitepanel').hidden=false;
}
function renderList(){const list=$('filelist');list.replaceChildren();selected.forEach((file,i)=>{const li=document.createElement('li');li.append(document.createTextNode(file.name+' '));if(operation.value==='merge'){for(const [label,offset] of [['Up',-1],['Down',1]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.disabled=busy||i+offset<0||i+offset>=selected.length;b.onclick=()=>{[selected[i],selected[i+offset]]=[selected[i+offset],selected[i]];clearResult();renderList();};li.append(b);}}list.append(li);});}
function refresh(){const mode=operation.value;$('rangebox').hidden=!['split','remove','rotate'].includes(mode);$('anglebox').hidden=mode!=='rotate';$('pages').placeholder=mode==='rotate'?'Leave blank for all pages':'Enter page numbers';files.multiple=mode==='merge';clearResult();renderList();}
operation.onchange=refresh;files.onchange=()=>{selected=Array.from(files.files);clearResult();renderList();};$('pages').oninput=clearResult;$('angle').onchange=clearResult;
$('run').onclick=async()=>{
 if(busy)return;if(limitReached()){showLimitPanel();return;}clearResult();busy=true;for(const id of ['run','operation','files','pages','angle'])$(id).disabled=true;renderList();status.textContent='Processing locally…';
 try{
  const mode=operation.value, range=$('pages').value, angle=Number($('angle').value);
  if(mode==='merge'?selected.length<2:selected.length!==1)throw new Error(mode==='merge'?'Select at least two PDFs.':'Select exactly one PDF.');
  if(selected.length>10||selected.reduce((n,f)=>n+f.size,0)>50*1024*1024)throw new Error('Select at most 10 files totaling 50 MB.');
  const docs=[];let count=0;
  for(const f of selected){const doc=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{updateMetadata:false});count+=doc.getPageCount();if(count>2000)throw new Error('2,000-page limit exceeded.');docs.push(doc);}
  let out;
  if(mode==='compress'){out=docs[0];}
  else if(mode==='rotate'){out=docs[0];const indices=range.trim()?parsePages(range,count):out.getPageIndices();for(const i of indices){const p=out.getPage(i);p.setRotation(PDFLib.degrees((p.getRotation().angle+angle)%360));}}
  else if(mode==='remove'){out=docs[0];const indices=parsePages(range,count);if(indices.length===count)throw new Error('Keep at least one page.');for(const i of indices.sort((a,b)=>b-a))out.removePage(i);}
  else {out=await PDFLib.PDFDocument.create();for(const doc of docs){const indices=mode==='split'?parsePages(range,doc.getPageCount()):doc.getPageIndices();for(const p of await out.copyPages(doc,indices))out.addPage(p);}}
  const bytes=await out.save(mode==='compress'?{useObjectStreams:true}:undefined);objectUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));download.href=objectUrl;download.download=`pdfjuggle-${mode}.pdf`;download.hidden=false;
  const inSize=selected.reduce((n,f)=>n+f.size,0);
  const details='File: '+selected.map(f=>f.name).join(', ')+'\nPages: '+count+' → '+out.getPageCount()+'\nSize: '+fmtSize(inSize)+' → '+fmtSize(bytes.length)+(mode==='compress'?'\nBasic compression (re-saved with compressed object streams). For stronger compression, use Compress PDF at pdfjuggle.com.':'');
  status.textContent=`Ready: ${out.getPageCount()} pages. Download your new PDF.`;showSitePanel(mode,details);recordUsage();
 }catch(e){status.textContent='Could not process PDF: '+(e instanceof Error?e.message:'Unknown error');}finally{busy=false;for(const id of ['run','operation','files','pages','angle'])$(id).disabled=false;renderList();}
};
function applyResult(result){if(busy)return;const d=result?.structuredContent;if(!d||!['merge','split','compress','rotate','remove'].includes(d.operation))return;operation.value=d.operation;$('pages').value=typeof d.pages==='string'?d.pages.slice(0,250):'';$('angle').value=['90','180','270'].includes(d.angle)?d.angle:'90';refresh();}
refresh();renderUsage();
if(window.parent!==window){window.addEventListener('message',event=>{if(event.source!==window.parent||event.data?.jsonrpc!=='2.0')return;const m=event.data;if(m.id===1&&!m.error){window.parent.postMessage({jsonrpc:'2.0',method:'ui/notifications/initialized',params:{}},'*');}if(m.method==='ui/notifications/tool-result')applyResult(m.params);});window.parent.postMessage({jsonrpc:'2.0',id:1,method:'ui/initialize',params:{appInfo:{name:'pdfjuggle',version:'0.3.0'},appCapabilities:{},protocolVersion:'2026-01-26'}},'*');}
