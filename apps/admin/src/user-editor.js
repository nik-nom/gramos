import {api,call,villageById,uploadPublicImage} from './data.js?v=6.11.0-oneclick';
import {esc,imageURL,notif} from './utils.js?v=6.9.3';
import {realMediaURL} from './media-slots.js?v=6.11.6-officials';
import {factSlots,facilitySlots,photoTypes} from './simple-sections.js?v=6.11.4-clean-media';

export const isVillageUser=(role,id)=>Boolean(id&&!role.admin&&!role.editorIds?.includes(id)&&role.contentEditorIds?.includes(id));
export const PHOTO_KINDS=['banners','gallery','leaders','officials','news','projects','videos','about_blocks','page_elements'];
const titles={banners:'स्लाइड फोटो',gallery:'फोटो गॅलरी',leaders:'मंत्री',officials:'पदाधिकारी',news:'बातम्यांचे फोटो',projects:'विकासकामे',videos:'व्हिडिओचे फोटो',about_blocks:'गावाबद्दल फोटो',page_elements:'पानांचे फोटो'};
const categories={meetings:'सभा',campaigns:'अभियान',development:'विकासकामे',cultural:'सांस्कृतिक कार्यक्रम',press:'वृत्तपत्र'};
const hidden=(k,v)=>'<input type="hidden" name="'+k+'" value="'+esc(v||'')+'">';
const input=(k,label,v,type='text')=>'<label class="field"><span>'+label+'</span><input name="'+k+'" type="'+type+'" value="'+esc(v||'')+'" maxlength="2000"></label>';
const save='<button class="btn btn-dark" type="submit">जतन करा व वेबसाइटवर दाखवा</button>';
const upload='<label class="field"><span>फोटो निवडा (JPG, PNG, WebP)</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>';
const form=(v,id,body)=>'<form class="admin-panel stacked-form gx-user-form" data-form="'+id+'" data-id="'+esc(v.id)+'">'+body+'</form>';
const version=r=>hidden('version',r?.updated_at);
const base=v=>'/admin/villages/'+esc(v.id);
const preview=(v,page='')=>'<a class="button-lite" target="_blank" rel="noopener noreferrer" href="/v/'+esc(v.slug)+(page?'/'+page:'')+'?preview=1">वेबसाइट पहा ↗</a>';
const photo=(v,r,kind)=>form(v,'userPhotoForm','<h3>'+esc(r.title_mr||r.title_en||titles[kind]||'मुख्य बॅनर')+'</h3><img class="gx-user-photo" src="'+esc(imageURL(realMediaURL(r.image_url))||'/assets/placeholders/'+(['leaders','officials'].includes(kind)?'portrait':'photo')+'.svg')+'" alt=""><p>'+ (imageURL(realMediaURL(r.image_url))?'फोटो उपलब्ध':'फोटो नाही')+(r.status==='draft'?' · मसुदा — ॲडमिन प्रकाशित करेल':'')+'</p>'+hidden('kind',kind)+hidden('id',r.id)+version(r)+upload+(r.image_url?'<label><input type="checkbox" name="remove"> फोटो काढा</label>':'')+save);
const rowsFor=(id,kind)=>call(api.from('content_items').select('*').eq('village_id',id).eq('kind',kind).is('deleted_at',null).order('sort_order'));
const controls=(v)=>'<nav class="gx-user-nav"><a class="button-lite" href="'+base(v)+'/visual">← मुख्य मेनू</a>'+[['photos','फोटो'],['about','गावाची माहिती'],['contact','संपर्क'],['submissions','आलेले अर्ज (फक्त पहा)']].map(([k,t])=>'<a class="button-lite" href="'+base(v)+'/'+k+'">'+t+'</a>').join('')+preview(v)+'</nav>';
export async function renderUserEditor(v,section,params,inbox){
 const header=controls(v);
 if(section==='submissions')return header+await inbox(v);
 if(section==='photos'){
  const k=PHOTO_KINDS.includes(params.get('kind'))?params.get('kind'):'hero';
  const rows=k==='hero'?[]:await rowsFor(v.id,k);
  const nav=['hero',...PHOTO_KINDS].map(x=>'<a class="button-lite '+(x===k?'gx-user-active':'')+'" href="'+base(v)+'/photos?kind='+x+'">'+(titles[x]||'मुख्य बॅनर')+'</a>').join('');
  const add=['gallery','banners'].includes(k)?form(v,'userGalleryForm','<h3>नवीन फोटो निवडा</h3>'+hidden('kind',k)+(k==='gallery'?'<label class="field">फोटो प्रकार<select name="category">'+Object.entries(categories).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label>':'')+upload+save):'';
  return header+'<h1>फोटो बदला</h1><p>फक्त फोटो बदलता येतात. नाव, पद, मजकूर आणि क्रम ॲडमिन बदलू शकतो.</p><div class="gx-user-nav">'+nav+'</div>'+add+'<div class="gx-user-grid">'+(k==='hero'?photo(v,{id:v.id,updated_at:v.updated_at,image_url:v.hero_image_url,title_mr:'मुख्य बॅनर'},'hero'):rows.length?rows.filter(r=>!['page_elements','about_blocks'].includes(k)||r.details?.element==='image').map(r=>photo(v,r,k)).join(''):'<p>नोंदी नाहीत. ॲडमिनला आधी नोंद तयार करण्यास सांगा.</p>')+'</div>';
 }
 if(section==='about'){
  const fields=await Promise.all(['about_facts','about_facilities','about_sections'].map(k=>rowsFor(v.id,k)));
  const facts=['about_facts','about_facilities'].map((kind,i)=>[...(i?facilitySlots:factSlots),...fields[i].filter(r=>!(i?facilitySlots:factSlots).some(slot=>slot.slug===r.slug))].map(slot=>{
   const r=fields[i].find(x=>x.slug===slot.slug)||null;
   return form(v,'userFactForm','<h3>'+esc(slot.title_mr)+'</h3>'+hidden('kind',kind)+hidden('slot',slot.slug)+hidden('id',r?.id)+version(r)+input('value','माहिती',r?.details?.value_mr??r?.details?.value??r?.details?.value_en??r?.body_mr??r?.body_en??'')+save);
  }).join('')).join('');
  const text=fields[2].map(r=>form(v,'userAboutTextForm','<h3>'+esc(r.title_mr||r.title_en)+'</h3>'+hidden('id',r.id)+version(r)+'<label class="field">माहिती<textarea name="text" rows="5" maxlength="8000">'+esc(r.body_mr||r.body_en||'')+'</textarea></label>'+save)).join('');
  return header+'<h1>गावाची माहिती</h1>'+preview(v,'about')+form(v,'userVillageForm',version(v)+hidden('section','about')+'<label class="field">गावाची ओळख<textarea name="about_intro_mr" rows="5" maxlength="2000">'+esc(v.site_settings?.about_intro_mr||v.site_settings?.about_intro_en||'')+'</textarea></label>'+save)+'<div class="gx-user-grid">'+facts+text+'</div>';
 }
 if(section==='contact')return header+'<h1>संपर्क माहिती</h1>'+preview(v,'contact')+form(v,'userVillageForm',version(v)+hidden('section','contact')+input('address_mr','कार्यालयाचा पत्ता',v.address_mr||v.address_en)+input('phone','फोन',v.phone,'tel')+input('email','ईमेल',v.email,'email')+input('office_hours_mr','कार्यालयीन वेळ',v.site_settings?.office_hours_mr||v.site_settings?.office_hours_en)+input('contact_map_url','Google Maps लिंक',v.site_settings?.contact_map_url,'url')+input('contact_map_embed_url','Google Maps Embed लिंक (पर्यायी)',v.site_settings?.contact_map_embed_url,'url')+save);
 return header+'<h1>काय बदलायचे आहे?</h1><p>एक काम निवडा. जतन केल्यावर प्रकाशित वेबसाइटवर बदल दिसेल.</p><div class="gx-user-grid">'+[['photos','फोटो बदला','बॅनर, पदाधिकारी आणि गॅलरी'],['about','गावाची माहिती','लोकसंख्या, सुविधा आणि ओळख'],['contact','संपर्क माहिती','पत्ता, फोन, ईमेल व नकाशा'],['submissions','आलेले अर्ज पहा','फक्त वाचन']].map(([k,t,d])=>'<a class="admin-panel gx-user-choice" href="'+base(v)+'/'+k+'"><h2>'+t+'</h2><p>'+d+'</p>→</a>').join('')+'</div>';
}
const assert=(condition,message='Access denied')=>{if(!condition)throw Error(message)};
const checked=async q=>assert((await call(q.select('id')))?.length===1,'बदल जतन झाला नाही. पान पुन्हा उघडा.');
const current=async(id,kind,rowId)=>call(api.from('content_items').select('*').eq('village_id',id).eq('kind',kind).eq('id',rowId).is('deleted_at',null).maybeSingle());
const update=(id,r,payload)=>checked(api.from('content_items').update(payload).eq('village_id',id).eq('kind',r.kind).eq('id',r.id).eq('updated_at',r.updated_at).is('deleted_at',null));
export async function submitUserEditor(form,route,rerender){
 const id=route[2],section=route[3],type=form.dataset.form;
 assert(form.dataset.id===id&&['userPhotoForm','userGalleryForm','userFactForm','userAboutTextForm','userVillageForm'].includes(type));
 const fd=new FormData(form),get=k=>String(fd.get(k)||'').trim(),file=fd.get('photo'),kind=get('kind');
 const checkVersion=r=>assert(r&&r.updated_at===get('version'),'माहिती बदलली आहे. पान पुन्हा उघडा.');
 if(type==='userPhotoForm'&&section==='photos'){
  assert(kind==='hero'||PHOTO_KINDS.includes(kind)&&photoTypes(kind));
  const r=kind==='hero'?await villageById(id):await current(id,kind,get('id'));checkVersion(r);assert(!['page_elements','about_blocks'].includes(kind)||r.details?.element==='image');
  assert(Boolean(file?.size)!==Boolean(fd.has('remove')),'फोटो निवडा किंवा काढा.');
  const url=fd.has('remove')?'':await uploadPublicImage(file,id);
  if(kind==='hero')await checked(api.from('villages').update({hero_image_url:url}).eq('id',id).eq('updated_at',r.updated_at));
  else await update(id,r,{image_url:url});
 }else if(type==='userGalleryForm'&&section==='photos'){
  assert(['gallery','banners'].includes(kind)&&file?.size);
  const category=get('category');assert(kind==='banners'||Object.hasOwn(categories,category));
  const image_url=await uploadPublicImage(file,id);
  await checked(api.from('content_items').insert({village_id:id,kind,slug:'user-photo-'+crypto.randomUUID(),title_mr:'फोटो',title_en:'Photo',image_url,status:'published',details:kind==='gallery'?{gallery_type:category}:{}}));
 }else if(type==='userFactForm'&&section==='about'){
  assert(['about_facts','about_facilities'].includes(kind));const slot=(kind==='about_facts'?factSlots:facilitySlots).find(x=>x.slug===get('slot'));
  const value=get('value');assert(value.length>0&&value.length<=2000,'माहिती भरा.');
  const r=(await rowsFor(id,kind)).find(x=>x.slug===get('slot'));
  if(r){assert(r.id===get('id'));checkVersion(r);await update(id,r,{details:{...r.details,value,value_mr:value,value_en:value}});}
  else{assert(slot&&!get('id'));await checked(api.from('content_items').insert({...slot,village_id:id,kind,status:'published',details:{...slot.details,value,value_mr:value,value_en:value}}));}
 }else if(type==='userAboutTextForm'&&section==='about'){
  const r=await current(id,'about_sections',get('id'));checkVersion(r);const value=get('text');assert(value.length<=8000);await update(id,r,{body_mr:value,body_en:value});
 }else if(type==='userVillageForm'&&['contact','about'].includes(section)&&get('section')===section){
  const v=await villageById(id);checkVersion(v);const settings={...v.site_settings};let payload;
  if(section==='about'){const value=get('about_intro_mr');assert(value.length<=2000);settings.about_intro_mr=value;settings.about_intro_en=value;payload={site_settings:settings};}
  else{const address=get('address_mr'),phone=get('phone'),email=get('email'),hours=get('office_hours_mr');
   assert(address.length<=2000&&phone.length<=100&&email.length<=254&&hours.length<=2000&&(!email||/^\S+@\S+\.\S+$/.test(email)),'संपर्क माहिती तपासा.');
   settings.office_hours_mr=hours;settings.office_hours_en=hours;
   for(const k of ['contact_map_url','contact_map_embed_url']){const value=get(k);if(value){const u=new URL(value);assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['www.google.com','maps.google.com',...(k==='contact_map_url'?['maps.app.goo.gl']:[])].includes(u.hostname)&&(k==='contact_map_url'||u.pathname.startsWith('/maps/embed')||u.hostname==='maps.google.com'&&u.pathname==='/maps'),'Google Maps लिंक तपासा.');}settings[k]=value;}
   payload={address_mr:address,address_en:address,phone,email,site_settings:settings};
  }
  await checked(api.from('villages').update(payload).eq('id',id).eq('updated_at',v.updated_at));
 }else throw Error('Access denied');
 notif('बदल जतन झाले');rerender();
}
