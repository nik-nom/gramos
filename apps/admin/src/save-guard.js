// Admin-only save state. Values stay in memory; password values and file contents are not retained.
export const trackedForms=new Set(['inlineOrderForm','userPhotoForm','userGalleryForm','userFactForm','userAboutTextForm','userVillageForm','batchPhotoForm','simpleValueForm','placeholderSettingsForm','sectionVisibilityForm','sectionTextForm','limitedPeopleForm','navbarBrandingForm','homeForm','footerForm','seoSettingsForm','contactSettingsForm','settingsForm','aboutSettingsForm','serviceSettingsForm','projectSettingsForm','schemeSettingsForm','beneficiarySettingsForm','noticeSettingsForm','newsSettingsForm','gallerySettingsForm','leadershipForm','contentForm','clientRecordForm','domainForm','googleVerifyForm','createVillageForm','staffAccessForm','createStaffLoginForm','grantSuperAdminForm']);
const manualOnly=new Set(['domainForm','googleVerifyForm','createVillageForm','staffAccessForm','createStaffLoginForm','grantSuperAdminForm','clientRecordForm']);
export const formType=form=>form.dataset.form||form.id;
export function snapshot(form){
 const fields=[];
 for(const el of form.elements){
  if(!el.name||el.disabled&&!el.dataset.uploading||!['INPUT','TEXTAREA','SELECT'].includes(el.tagName)||['submit','button','reset'].includes(el.type))continue;
  const value=el.type==='password'?Boolean(el.value):el.type==='file'?Array.from(el.files||[],f=>[f.name,f.size,f.lastModified,f.type]):el.type==='checkbox'||el.type==='radio'?[el.value,el.checked]:el.multiple?Array.from(el.selectedOptions,o=>o.value):el.value;
  fields.push([el.name,value]);
 }
 const order=[...form.querySelectorAll('#sectionOrder [data-section]')].map(el=>el.dataset.section);
 const logos=[...form.querySelectorAll('#footerLogoList [data-logo-row]')].map(el=>[el.hidden,el.querySelector('input[name^="footer_logo_"]')?.value]);
 return JSON.stringify([fields,order,logos]);
}
const draftButton=f=>f.querySelector('button[type="submit"][data-save-mode="draft"]');
const firstSubmit=f=>f.querySelector('button[type="submit"],input[type="submit"]');
const labelFor=f=>f.dataset.form==='inlineOrderForm'?(f.closest('.gx-simple-card')?.querySelector('h3')?.textContent||'क्रम / Order'):f.querySelector('h2,h3')?.textContent?.trim()||f.closest('section.admin-panel')?.querySelector('h2,h3')?.textContent?.trim()||f.ownerDocument.querySelector('.admin-page-top h1,h1')?.textContent?.trim()||'माहिती';
export function createSaveGuard(root,{save,onState=()=>{},lang=()=> 'mr'}={}){
 const forms=new Map();let busy=0,dialogPromise=null;
 const t=(mr,en)=>lang()==='mr'?mr:en;
 function mount(){
  forms.clear();
  for(const form of root.querySelectorAll('form')){
   if(!trackedForms.has(formType(form)))continue;
   const status=form.ownerDocument.createElement('small');status.className='gx-save-state';status.setAttribute('role','status');form.prepend(status);
   forms.set(form,{baseline:snapshot(form),order:[...form.querySelectorAll('#sectionOrder [data-section]')],logos:[...form.querySelectorAll('#footerLogoList [data-logo-row]')].map(node=>[node,node.hidden]),failed:false,force:false,saving:false,status,saved:false});
  }
  update();
 }
 const entries=()=>[...forms].filter(([f])=>f.isConnected);
 const isDirty=(f,s)=>s.failed||s.force||snapshot(f)!==s.baseline||!!f.querySelector('[data-upload-failed="true"]');
 function state(){
  const dirty=entries().filter(([f,s])=>isDirty(f,s));
  const pending=busy>0||entries().some(([f,s])=>s.saving||f.querySelector('[data-uploading="true"]'));
  return {dirty:dirty.length,pending,failed:dirty.some(([f,s])=>s.failed||f.querySelector('[data-upload-failed="true"]'))};
 }
 function update(){
  for(const [f,s] of entries()){
   const dirty=isDirty(f,s),pending=s.saving||f.querySelector('[data-uploading="true"]');
   s.status.dataset.state=pending?'busy':s.failed||f.querySelector('[data-upload-failed="true"]')?'error':dirty?'dirty':s.saved?'saved':'clean';
   s.status.textContent=pending?t('जतन / अपलोड सुरू आहे…','Saving / uploading…'):s.status.dataset.state==='error'?t('जतन झाले नाही — तपासा व पुन्हा जतन करा','Not saved — check and retry'):dirty?t('● जतन करणे बाकी','● Unsaved changes'):s.saved?(s.locked?t('✓ जतन झाले — इतर बदल पूर्ण झाल्यावर पान अद्ययावत होईल','✓ Saved — page updates after other changes'):t('✓ जतन झाले','✓ Saved')):t('बदल केलेले नाहीत','No unsaved changes');
   s.status.hidden=s.status.dataset.state==='clean';f.dataset.dirty=String(dirty);
  }
  onState(state());
 }
 function begin(form){busy++;const s=forms.get(form);if(s)s.saving=true;update();}
 function end(form,{success=false,failed=false,force=false}={}){
  busy=Math.max(0,busy-1);const s=forms.get(form);
  if(s){s.saving=false;if(success){s.baseline=snapshot(form);s.failed=false;s.force=false;s.saved=true;}else if(failed)s.failed=true;if(force)s.force=true;}
  update();
 }
 // A saved card with optimistic version fields must not be submitted a second
 // time before the page is reloaded; other dirty cards are still fully editable.
 function lockSaved(form){
  const s=forms.get(form);if(!s)return;
  for(const el of form.elements)if(el.tagName!=='FIELDSET')el.disabled=true;
  s.baseline=snapshot(form);s.locked=true;s.status.textContent=t('✓ जतन झाले — इतर बदल पूर्ण झाल्यावर पान अद्ययावत होईल','✓ Saved — page updates after other changes');
  update();
 }
 function discard(){
  for(const [f,s] of entries()){
   if(!isDirty(f,s))continue;
   f.reset();
   const order=f.querySelector('#sectionOrder');if(order)order.replaceChildren(...s.order);
   const logos=f.querySelector('#footerLogoList');if(logos){logos.replaceChildren(...s.logos.map(([node,hidden])=>{node.hidden=hidden;return node;}));}
   f.dispatchEvent(new Event('gramos-discard-changes'));
   for(const input of f.querySelectorAll('[data-upload-failed]'))delete input.dataset.uploadFailed;
   s.baseline=snapshot(f);s.force=false;s.failed=false;s.saved=false;
  }
  update();
 }
 async function request(){
  const initial=state();
  if(initial.pending){notice(t('जतन / अपलोड पूर्ण होईपर्यंत थांबा.','Wait until saving/uploading finishes.'));return false;}
  if(!initial.dirty)return true;
  if(dialogPromise)return false;
  const dirty=entries().filter(([f,s])=>isDirty(f,s));
  const canSave=dirty.every(([f])=>!manualOnly.has(formType(f))&&firstSubmit(f));
  const publishes=dirty.some(([f])=>!draftButton(f));
  const d=root.ownerDocument.createElement('dialog');d.className='gx-leave-dialog';d.setAttribute('aria-labelledby','gx-leave-title');
  const title=root.ownerDocument.createElement('h2');title.id='gx-leave-title';title.textContent=t('बदल जतन करायचे आहेत का?','Save changes before leaving?');
  const desc=root.ownerDocument.createElement('p');desc.textContent=t('खालील माहिती अजून जतन झालेली नाही.','The following changes are not saved.');
  const list=root.ownerDocument.createElement('ul');for(const [f] of dirty){const item=root.ownerDocument.createElement('li');item.textContent=labelFor(f);list.append(item);}
  const note=root.ownerDocument.createElement('p');
  note.textContent=!canSave?t('या सेटिंग्ज प्रथम त्यांच्या जतन बटणाने जतन करा.','Save these settings using their own Save button first.'):publishes?t('मसुदा उपलब्ध असल्यास मसुदा जतन होईल; इतर बदल त्यांच्या नेहमीच्या जतन पद्धतीने वेबसाइटवर लगेच दिसू शकतात.','Drafts will be saved where available. Other changes may appear immediately on the website.'):t('सर्व बदल मसुदा म्हणून जतन होतील. प्रकाशित होणार नाहीत.','All changes will be saved as drafts, not published.');
  const status=root.ownerDocument.createElement('p');status.setAttribute('role','status');
  const button=(label,cls)=>{const b=root.ownerDocument.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;};
  const stay=button(t('संपादन सुरू ठेवा','Keep editing'),'button-lite'),lose=button(t('जतन न करता बाहेर पडा','Discard and leave'),'button-lite gx-discard'),commit=button(t('जतन करा आणि बाहेर पडा','Save and leave'),'btn btn-dark');commit.hidden=!canSave;
  const actions=root.ownerDocument.createElement('div');actions.className='gx-leave-actions';actions.append(stay,lose,commit);d.append(title,desc,list,note,status,actions);root.ownerDocument.body.append(d);
  dialogPromise=new Promise(resolve=>{
   let processing=false;
   const finish=result=>{d.close();d.remove();resolve(result);};
   stay.onclick=()=>finish(false);lose.onclick=()=>{discard();finish(true);};
   d.addEventListener('cancel',e=>{e.preventDefault();if(!processing)finish(false);});
   commit.onclick=async()=>{
    processing=true;stay.disabled=lose.disabled=commit.disabled=true;status.textContent=t('जतन करत आहे…','Saving…');
    try{
     for(const [f,s] of dirty){
      if(!isDirty(f,s))continue;
      if(!f.reportValidity()||!await save(f,draftButton(f)||firstSubmit(f),{leaving:true})){status.textContent=t('जतन पूर्ण झाले नाही. माहिती तपासा.','Save did not complete. Check the fields.');finish(false);return;}
     }
     if(state().dirty||state().pending){finish(false);return;}
     finish(true);
    }catch{finish(false);}
   };
   try{d.showModal();stay.focus();}catch{d.remove();resolve(false);}
  });
  try{return await dialogPromise;}finally{dialogPromise=null;}
 }
 function notice(message){
  const existing=root.querySelector('.gx-save-blocked');if(existing)existing.remove();
  const p=root.ownerDocument.createElement('p');p.className='gx-save-blocked';p.setAttribute('role','alert');p.textContent=message;root.prepend(p);setTimeout(()=>p.remove(),5000);
 }
 return {mount,state,update,begin,end,request,discard,notice,lockSaved};
}
