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
function showSitePanel(mode){const box=$('sitelinks');box.replaceChildren();for(const [label,url] of [...(SITE_LINKS[mode]||[]),['All 91 free tools →',SITE]]){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=label;box.append(a);}$('sitepanel').hidden=false;}
function renderList(){const list=$('filelist');list.replaceChildren();selected.forEach((file,i)=>{const li=document.createElement('li');li.append(document.createTextNode(file.name+' '));if(operation.value==='merge'){for(const [label,offset] of [['Up',-1],['Down',1]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.disabled=busy||i+offset<0||i+offset>=selected.length;b.onclick=()=>{[selected[i],selected[i+offset]]=[selected[i+offset],selected[i]];clearResult();renderList();};li.append(b);}}list.append(li);});}
function refresh(){const mode=operation.value;$('rangebox').hidden=!['extract','remove','rotate'].includes(mode);$('anglebox').hidden=mode!=='rotate';$('pages').placeholder=mode==='rotate'?'Leave blank for all pages':'Enter page numbers';files.multiple=mode==='merge';clearResult();renderList();}
operation.onchange=refresh;files.onchange=()=>{selected=Array.from(files.files);clearResult();renderList();};$('pages').oninput=clearResult;$('angle').onchange=clearResult;
$('run').onclick=async()=>{
 if(busy)return;clearResult();busy=true;for(const id of ['run','operation','files','pages','angle'])$(id).disabled=true;renderList();status.textContent='Processing locally…';
 try{
  const mode=operation.value, range=$('pages').value, angle=Number($('angle').value);
  if(mode==='merge'?selected.length<2:selected.length!==1)throw new Error(mode==='merge'?'Select at least two PDFs.':'Select exactly one PDF.');
  if(selected.length>10||selected.reduce((n,f)=>n+f.size,0)>50*1024*1024)throw new Error('Select at most 10 files totaling 50 MB.');
  const docs=[];let count=0;
  for(const f of selected){const doc=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{updateMetadata:false});count+=doc.getPageCount();if(count>2000)throw new Error('2,000-page limit exceeded.');docs.push(doc);}
  if(mode==='info'){status.textContent=`Pages: ${count}\nFile size: ${(selected[0].size/1024).toFixed(1)} KB`;showSitePanel(mode);return;}
  let out;
  if(mode==='rotate'){out=docs[0];const indices=range.trim()?parsePages(range,count):out.getPageIndices();for(const i of indices){const p=out.getPage(i);p.setRotation(PDFLib.degrees((p.getRotation().angle+angle)%360));}}
  else if(mode==='remove'){out=docs[0];const indices=parsePages(range,count);if(indices.length===count)throw new Error('Keep at least one page.');for(const i of indices.sort((a,b)=>b-a))out.removePage(i);}
  else {out=await PDFLib.PDFDocument.create();for(const doc of docs){const indices=mode==='extract'?parsePages(range,doc.getPageCount()):doc.getPageIndices();for(const p of await out.copyPages(doc,indices))out.addPage(p);}}
  const bytes=await out.save();objectUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));download.href=objectUrl;download.download=`pdfjuggle-${mode}.pdf`;download.hidden=false;status.textContent=`Ready: ${out.getPageCount()} pages. Download your new PDF.`;showSitePanel(mode);
 }catch(e){status.textContent='Could not process PDF: '+(e instanceof Error?e.message:'Unknown error');}finally{busy=false;for(const id of ['run','operation','files','pages','angle'])$(id).disabled=false;renderList();}
};
function applyResult(result){if(busy)return;const d=result?.structuredContent;if(!d||!['merge','extract','rotate','remove','info'].includes(d.operation))return;operation.value=d.operation;$('pages').value=typeof d.pages==='string'?d.pages.slice(0,250):'';$('angle').value=['90','180','270'].includes(d.angle)?d.angle:'90';refresh();}
refresh();if(window.parent!==window){window.addEventListener('message',event=>{if(event.source!==window.parent||event.data?.jsonrpc!=='2.0')return;const m=event.data;if(m.id===1&&!m.error){window.parent.postMessage({jsonrpc:'2.0',method:'ui/notifications/initialized',params:{}},'*');}if(m.method==='ui/notifications/tool-result')applyResult(m.params);});window.parent.postMessage({jsonrpc:'2.0',id:1,method:'ui/initialize',params:{appInfo:{name:'pdfjuggle',version:'0.1.0'},appCapabilities:{},protocolVersion:'2026-01-26'}},'*');}
