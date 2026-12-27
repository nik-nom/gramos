// All helpers in this module are admin-only. No public page code is replaced.
import {factSlots,facilitySlots} from './simple-sections.js?v=6.11.4-clean-media';
import {buildChecklist} from './admin-checklist.js?v=3';
export const userContentKinds=['leaders','officials','news','gallery'];
export const isAllowedEditorPath=(path,limited=false)=>typeof path==='string'&&!path.startsWith('/')&&!path.includes('..')&&(!limited||/^content\/(leaders|officials|news|gallery)(\?|$)/.test(path));
export function quickChecklist(v,working,rows,restricted=false){
 const c=buildChecklist(v,working,rows,'mr');
 const groups=c.groups.filter(g=>!restricted||userContentKinds.includes(g.key));
 const required=groups.flatMap(g=>g.items).filter(r=>r.state!=='optional');
 const extras=c.optional.filter(r=>!restricted||(['news','gallery-records'].includes(r.key)||r.key.startsWith('district-')));
 const incomplete=[...required.filter(r=>r.state!=='complete'),...extras.filter(r=>(['partial','draft','review'].includes(r.state)||r.key.startsWith('district-')&&r.state==='missing')).flatMap(r=>r.missing?.length?r.missing.map(x=>({mr:x.title_mr||'फोटो / माहिती नाही',detail:r.mr,state:'partial',path:'content/'+(r.key==='gallery-records'?'gallery':r.key)+'?edit='+encodeURIComponent(x.id)})):[r])].filter(r=>isAllowedEditorPath(r.path,restricted));
 const optionalTasks=restricted?[]:[['about_facts',factSlots],['about_facilities',facilitySlots]].flatMap(([kind,slots])=>slots.filter(slot=>!rows.some(r=>!r.deleted_at&&(r.kind===kind||(kind==='about_facilities'&&r.kind==='facilities'))&&(r.slug===slot.slug||r.title_mr===slot.title_mr||r.title_en===slot.title_en)&&String(r.details?.value_mr??r.details?.value??'').trim()!=='')).map(slot=>({mr:slot.title_mr,detail:'ऐच्छिक',path:'content/'+kind+'?focus='+encodeURIComponent(slot.slug)})));
 return {optionalTasks,total:required.length,complete:required.filter(r=>r.state==='complete').length,tasks:incomplete.map(r=>restricted&&r.state==='review'&&r.path.startsWith('content/')?{...r,path:r.path.split('?')[0]+'?focus='+encodeURIComponent(r.key),detail:'प्रशासकाने तपासावे'}:r)};
}
export function pageForPath(path){
 const kind=path.match(/^content\/([^?]+)/)?.[1];
 if(kind)return ({leaders:'leaders',officials:'staff',gallery:'gallery',videos:'gallery',news:'news',banners:'home',metrics:'home',about_facts:'about',about_facilities:'about',about_sections:'about',about_blocks:'about',committees:'about',committee_groups:'about',duties:'about',services:'services',service_steps:'services',service_forms:'services',service_links:'services',schemes:'schemes',beneficiary_lists:'beneficiaries',notices:'notices',projects:'projects'})[kind]||'home';
 return path.split('?')[0]==='settings'?'about':path.split('?')[0];
}
// Browser-session draft recovery: only ordinary text/selection fields, never file blobs, passwords, permissions or hidden values.
export const draftFormAllowed=(form)=>['contentForm','leadershipForm','limitedPeopleForm','simpleValueForm','homeForm'].includes(form.dataset.form||form.id)&&!['beneficiary_lists','pages','page_elements'].includes(form.dataset.kind);
export function draftSnapshot(form){
 const result={};
 for(const el of form.elements){
  if(!el.name||el.disabled||!['INPUT','TEXTAREA','SELECT'].includes(el.tagName)||['hidden','file','password','email','submit','button','reset'].includes(el.type)||el.name.endsWith('_en')||el.closest?.('.gx-check-translation-field'))continue;
  if(el.type==='radio')continue;
  result[el.name]=el.type==='checkbox'?Boolean(el.checked):String(el.value??'');
 }
 return result;
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function attachDraftRecovery(root,accountId,storage=globalThis.sessionStorage){
 if(!accountId||!storage)return;
 for(const form of root.querySelectorAll('form')){
  if(!draftFormAllowed(form)||form.dataset.draftReady)continue;
  form.dataset.draftReady='1';
  const scope=[accountId,form.dataset.id,form.dataset.form||form.id,form.dataset.kind,form.dataset.edit,form.elements.namedItem('slot')?.value,form.elements.namedItem('slug')?.value,form.dataset.homePart,location.pathname,location.search].map(v=>String(v||'')).join('|');
  const key='gramos-oneclick:'+scope,base=draftSnapshot(form);
  const panel=document.createElement('div');panel.className='gx-one-draft';panel.setAttribute('role','status');
  const status=document.createElement('span');status.textContent='मजकूर बदलल्यानंतर या टॅबमध्ये तात्पुरता जतन होतो.';
  const restore=document.createElement('button');restore.type='button';restore.textContent='अपूर्ण मजकूर परत आणा';restore.hidden=true;
  const undo=document.createElement('button');undo.type='button';undo.textContent='मजकूर पूर्ववत करा';undo.hidden=true;
  panel.append(status,restore,undo);form.prepend(panel);
  let prior=null;try{prior=JSON.parse(storage.getItem(key)||'null');}catch{}
  if(prior&&same(prior.base,base)&&!same(prior.values,base)){restore.hidden=false;status.textContent='जतन न केलेला मजकूर उपलब्ध आहे.';}
  // Do not overwrite a newer version of a record with an old local draft.
  else if(prior){try{storage.removeItem(key);}catch{}}
  function apply(values){for(const el of form.elements){if(!Object.hasOwn(values,el.name)||el.disabled)continue;if(el.type==='checkbox')el.checked=Boolean(values[el.name]);else if(!['hidden','file','password','radio'].includes(el.type))el.value=String(values[el.name]);}form.dispatchEvent(new Event('input',{bubbles:true}));}
  const persist=()=>{const current=draftSnapshot(form);undo.hidden=same(current,base);try{if(undo.hidden){storage.removeItem(key);status.textContent='मजकूर बदललेला नाही.';}else{const json=JSON.stringify({base,values:current});if(json.length>160000)throw Error('Draft too large');storage.setItem(key,json);status.textContent='मजकूर या टॅबमध्ये जतन झाला · वेबसाइटवर दाखवण्यासाठी जतन करा.';}restore.hidden=true;}catch{status.textContent='तात्पुरता मजकूर जतन झाला नाही. वेबसाइटवर जतन करा.';}};
  restore.onclick=()=>{if(prior)apply(prior.values);persist();};
  undo.onclick=()=>{if(confirm('मजकूर मागील जतन केलेल्या स्थितीत आणायचा? निवडलेले फोटो बदलणार नाहीत.')){apply(base);persist();}};
  form.addEventListener('input',persist);form.addEventListener('change',persist);
  for(const event of ['gramos-save-complete','gramos-discard-changes'])form.addEventListener(event,()=>{try{storage.removeItem(key);}catch{}});
 }
}
// Browser speech engine is explicitly activated by the user's click. No audio
// is sent to GramOS; the browser may process speech through its own service.
export function voiceField(input){
 if(input.disabled||input.readOnly||input.type==='hidden'||!['INPUT','TEXTAREA'].includes(input.tagName))return false;
 if(input.tagName==='INPUT'&&!['text','search'].includes(input.type))return false;
 const name=input.name||'';
 if(/password|email|phone|url|slug|version|token|user_id|payment/i.test(name))return false;
 return /(?:_mr|-mr)(?:$|_)/.test(name)||['name','text','value','value_mr','customer_name','gram_sevak_name'].includes(name);
}
export function voiceError(code){
 return ({'not-allowed':'मायक्रोफोनची परवानगी द्या किंवा मजकूर टाइप करा.','service-not-allowed':'ब्राउझरने आवाज सेवा रोखली आहे. Chrome वापरून पहा किंवा टाइप करा.','audio-capture':'मायक्रोफोन सापडला नाही. सेटिंग्ज तपासा.','no-speech':'आवाज ऐकू आला नाही. पुन्हा बोला.','network':'आवाज सेवा उपलब्ध नाही. इंटरनेट तपासा.','language-not-supported':'मराठी आवाज ओळख या ब्राउझरमध्ये उपलब्ध नाही. टाइप करा.','aborted':'आवाज ओळख थांबवली.'})[code]||'आवाज ओळखता आला नाही. पुन्हा प्रयत्न करा किंवा टाइप करा.';
}
export function attachVoiceTyping(root){
 const Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
 let active=null;
 for(const form of root.querySelectorAll('form')){
  if(!form.closest('.admin-content,.gx-user-editor,.gx-embedded-editor')&&!draftFormAllowed(form))continue;
  for(const input of form.querySelectorAll('input[name],textarea[name]')){
   if(!voiceField(input)||input.dataset.voiceReady||input.closest('.gx-check-translation-field'))continue;
   input.dataset.voiceReady='1';
   const bar=document.createElement('span');bar.className='gx-voice-row';
   const b=document.createElement('button');b.type='button';b.className='button-lite gx-one-voice';b.textContent='🎙 मराठी बोला';b.setAttribute('aria-label','मराठी बोलून या रकान्यात लिहा');b.setAttribute('aria-pressed','false');
   const status=document.createElement('small');status.className='gx-voice-status';status.setAttribute('role','status');
   bar.append(b,status);input.after(bar);
   if(!Recognition){b.disabled=true;status.textContent='या ब्राउझरमध्ये आवाज ओळख नाही. Chrome किंवा कीबोर्ड वापरा.';continue;}
   status.textContent='माईक दाबून बोला. ब्राउझर आवाज ओळखण्यासाठी ऑनलाइन सेवा वापरू शकतो.';
   b.onclick=()=>{
    if(active?.input===input){try{active.rec.stop();}catch{}return;}
    if(active){const previous=active;active=null;try{previous.rec.abort();}catch{}previous.b.textContent='🎙 मराठी बोला';previous.b.setAttribute('aria-pressed','false');previous.status.textContent='आवाज ओळख थांबवली.';}
    let rec;try{rec=new Recognition();}catch{status.textContent=voiceError('service-not-allowed');return;}
    const session={rec,input,b,status};active=session;let gotResult=false,hadError=false;
    rec.lang='mr-IN';rec.interimResults=false;rec.continuous=false;rec.maxAlternatives=1;
    const finish=()=>{b.textContent='🎙 मराठी बोला';b.setAttribute('aria-pressed','false');if(active===session)active=null;};
    rec.onstart=()=>{if(active!==session)return;status.textContent='ऐकत आहे… मराठीत बोला.';b.textContent='■ थांबवा';b.setAttribute('aria-pressed','true');};
    rec.onresult=e=>{
     if(active!==session||!input.isConnected)return;
     const transcript=Array.from(e.results).slice(e.resultIndex||0).filter(r=>r.isFinal!==false).map(r=>r[0]?.transcript||'').join(' ').trim();
     if(!transcript)return;
     const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
     const prefix=input.value.slice(0,start),suffix=input.value.slice(end),insert=(prefix&&!/\s$/.test(prefix)?' ':'')+transcript+(suffix&&!/^\s/.test(suffix)?' ':'');
     const value=prefix+insert+suffix;if(input.maxLength>=0&&value.length>input.maxLength){hadError=true;status.textContent='मजकूराची मर्यादा ओलांडली. थोडा कमी मजकूर बोला.';return;}
     input.value=value;gotResult=true;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));status.textContent='✓ मजकूर लिहिला — जतन करा.';
    };
    rec.onerror=e=>{if(active!==session)return;hadError=true;status.textContent=voiceError(e.error);finish();};
    rec.onend=()=>{if(active!==session)return;if(!gotResult&&!hadError)status.textContent='आवाज थांबला. पुन्हा बोलण्यासाठी माईक दाबा.';finish();};
    b.textContent='■ थांबवा';b.setAttribute('aria-pressed','true');status.textContent='मायक्रोफोन सुरू करत आहे…';
    try{rec.start();}catch{status.textContent=voiceError('not-allowed');finish();}
   };
  }
 }
 // Abort when SPA navigation removes the active field. Never keep recording.
 if(globalThis.MutationObserver){const marker=root.firstElementChild;const observer=new MutationObserver(()=>{if(!marker?.isConnected){if(active){try{active.rec.abort();}catch{}active=null;}observer.disconnect();}});observer.observe(root,{childList:true,subtree:true});}
}
// Optional crop path: select a local photo, adjust the crop, and then hand the
// resulting image back to the existing upload input. Original upload remains available.
export function cropRect(width,height,ratio,zoom=1,x=.5,y=.5){
 if(![width,height,ratio,zoom,x,y].every(Number.isFinite)||width<=0||height<=0||ratio<=0||zoom<1)throw Error('Invalid crop');
 const fitW=Math.min(width,height*ratio),fitH=fitW/ratio,w=fitW/zoom,h=fitH/zoom;
 return {x:(width-w)*Math.max(0,Math.min(1,x)),y:(height-h)*Math.max(0,Math.min(1,y)),w,h};
}
export function attachCropControls(root){
 if(!globalThis.DataTransfer||!globalThis.HTMLDialogElement)return;
 for(const input of root.querySelectorAll('input[type="file"][data-target="image_url"],input[type="file"][data-target="hero_image_url"],#leadershipForm input[type="file"],form[data-form="limitedPeopleForm"] input[type="file"]')){
  const label=input.closest('label');if(!label||input.disabled)continue;
  const select=document.createElement('input');select.type='file';select.accept='image/jpeg,image/png,image/webp';select.hidden=true;
  // Unnamed temporary picker is not submitted with the real form.
  const button=document.createElement('button');button.type='button';button.className='button-lite gx-one-crop-button';button.textContent='फोटो कापून निवडा';
  (label.nextElementSibling?.matches('.gx62-file-status')?label.nextElementSibling:label).after(button);button.after(select);
  button.onclick=()=>select.click();
  select.onchange=()=>{const file=select.files?.[0];select.value='';if(!file)return;if(file.size>24*1024*1024){alert('२४ MB पेक्षा लहान फोटो निवडा.');return;}
   const objectURL=URL.createObjectURL(file),image=new Image();
   image.onerror=()=>{URL.revokeObjectURL(objectURL);alert('फोटो उघडता आला नाही. JPG, PNG किंवा WebP वापरा.');};
   image.onload=()=>{
    const dialog=document.createElement('dialog');dialog.className='gx-one-crop-dialog';
    dialog.innerHTML='<h2>फोटोचा आकार निवडा</h2><label>आकार <select data-crop-ratio><option value="original">मूळ आकार</option><option value="portrait">उभा (4:5)</option><option value="square">चौरस</option><option value="wide">आडवा (16:9)</option></select></label><canvas aria-label="फोटो पूर्वावलोकन"></canvas><label>मोठा / लहान <input data-crop-zoom type="range" min="1" max="3" step="0.1" value="1"></label><label>डावीकडे / उजवीकडे <input data-crop-x type="range" min="0" max="1" step="0.01" value="0.5"></label><label>वर / खाली <input data-crop-y type="range" min="0" max="1" step="0.01" value="0.5"></label><div><button type="button" data-crop-cancel>रद्द करा</button><button type="button" data-crop-save class="btn btn-dark">हा फोटो वापरा</button></div><p data-crop-status role="status"></p>';
    document.body.append(dialog);const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d'),ratio=dialog.querySelector('[data-crop-ratio]'),save=dialog.querySelector('[data-crop-save]');
    const value=key=>Number(dialog.querySelector('[data-crop-'+key+']').value);
    function draw(){const r=({portrait:.8,square:1,wide:16/9})[ratio.value]||image.naturalWidth/image.naturalHeight;const box=cropRect(image.naturalWidth,image.naturalHeight,r,value('zoom'),value('x'),value('y'));const scale=Math.min(1,1600/Math.max(box.w,box.h));canvas.width=Math.max(1,Math.round(box.w*scale));canvas.height=Math.max(1,Math.round(box.h*scale));ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,box.x,box.y,box.w,box.h,0,0,canvas.width,canvas.height);}
    dialog.addEventListener('input',draw);dialog.addEventListener('change',draw);dialog.querySelector('[data-crop-cancel]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{URL.revokeObjectURL(objectURL);dialog.remove();},{once:true});
    save.onclick=()=>{save.disabled=true;canvas.toBlob(blob=>{try{if(!blob)throw Error('फोटो तयार झाला नाही');if(!input.isConnected)throw Error('पान बदलले आहे. पुन्हा निवडा.');const dt=new DataTransfer();dt.items.add(new File([blob],'cropped-photo.jpg',{type:'image/jpeg'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();}catch(e){dialog.querySelector('[data-crop-status]').textContent=e.message;save.disabled=false;}},'image/jpeg',.88);};
    try{draw();dialog.showModal();}catch{URL.revokeObjectURL(objectURL);dialog.remove();alert('या ब्राउझरमध्ये फोटो कापता आला नाही. मूळ फोटो निवडा.');}
   };image.src=objectURL;
  };
 }
}
