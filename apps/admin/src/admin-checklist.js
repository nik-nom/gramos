import {districtOfficialPositions,resolvePosition} from './media-slots.js?v=6.11.6-officials';
// Admin-only, read-only checklist. No template/sample rows or unsaved values count as complete.
const T = (lang,mr,en) => lang==='mr'?mr:en;
const escape = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text = value => typeof value==='string' && value.trim().length>0;
export function savedPhoto(value){
 if(!text(value))return false;
 try{
  const raw=value.trim(),url=new URL(raw,'https://gramos.invalid');
  return (raw.startsWith('/')&&!raw.startsWith('//')||url.protocol==='https:'&&raw.startsWith('https://')) &&
   !/\/assets\/(?:placeholders\/|reference-demo\/|(?:gp-mark|mark|landscape)\.svg$)/i.test(url.pathname);
 }catch{return false;}
}
const validPDF = value => typeof value==='string' && (/^https:\/\//i.test(value)||value.startsWith('/assets/')) && /\.pdf(?:[?#]|$)/i.test(value);
const active = rows => rows.filter(r=>!r.deleted_at);
const live = r=>r.status==='published';
const statusLabels={complete:['पूर्ण','Complete'],draft:['मसुदा','Draft'],partial:['अपूर्ण','Incomplete'],missing:['माहिती नाही','Missing'],review:['तपासा','Review'],optional:['ऐच्छिक','Optional']};
export function statusBadge(status,lang='mr'){
 const label=statusLabels[status]||statusLabels.review;
 return '<span class="gx-check-badge gx-check-'+escape(status)+'">'+escape(T(lang,...label))+'</span>';
}
export const fixedPositions=[
 ['leaders','chief-minister','मुख्यमंत्री','Chief Minister'],
 ['leaders','minister-1','उपमुख्यमंत्री (१)','Deputy Chief Minister (1)'],
 ['leaders','minister-2','उपमुख्यमंत्री (२)','Deputy Chief Minister (2)'],
 ['leaders','minister-3','ग्रामविकास मंत्री','Rural Development Minister'],
 ['leaders','minister-4','ग्रामविकास राज्यमंत्री','Minister of State, Rural Development'],
 ['leaders','minister-5','प्रधान सचिव ग्रामविकास विभाग','Principal Secretary, Rural Development'],
 ['officials','official-1','सरपंच','Sarpanch'],
 ['officials','official-2','उपसरपंच','Deputy Sarpanch'],
 ['officials','official-3','ग्रामपंचायत अधिकारी','Gram Panchayat Officer']
].map(([kind,slug,subtitle_mr,subtitle_en])=>({kind,slug,subtitle_mr,subtitle_en}));
export function personCheck(rows,p){
 const matches=rows.filter(r=>r.kind===p.kind&&r.slug===p.slug);
 if(matches.length>1)return {state:'review',name:false,photo:false,reason:'duplicate'};
 if(matches[0]?.deleted_at)return {state:'review',name:false,photo:false,reason:'removed'};
 const row=matches[0],name=text(row?.title_mr),photo=savedPhoto(row?.image_url);
 return {state:!row?'missing':!name||!photo?'partial':live(row)?'complete':'draft',name,photo,row};
}
const check=(ok,draftOk)=>ok?'complete':draftOk?'draft':'missing';
const summaryState=checks=>checks.every(x=>x.state==='optional')?'optional':checks.every(x=>['complete','optional'].includes(x.state))?'complete':checks.some(x=>x.state==='review')?'review':checks.every(x=>['complete','draft'].includes(x.state))?'draft':checks.every(x=>x.state==='missing')?'missing':'partial';
const entry=(key,mr,en,state,path,detail='')=>({key,mr,en,state,path,detail});
// Paginate scoped lightweight records; failure yields unknown, never a falsely complete score.
export async function loadChecklistRows(api,villageId,allowedKinds=null){
 const rows=[],size=200;
 for(let offset=0;;offset+=size){
  const {data,error,count}=await api.from('content_items')
   .select('id,kind,slug,title_mr,title_en,image_url,external_url,status,deleted_at,updated_at,details',{count:'exact'})
   .eq('village_id',villageId).in('kind',allowedKinds||['banners','gallery','leaders','officials','notices','news','projects','schemes','services','service_forms','videos','about_facts','about_facilities','metrics','facilities'])
   .order('id',{ascending:true}).range(offset,offset+size-1);
  if(error||!Array.isArray(data)||!Number.isSafeInteger(count)||count<0)throw Error(error?.message||'Checklist unavailable');
  rows.push(...data);
  if(rows.length===count)return rows;
  if(data.length!==size||rows.length>count)throw Error('Checklist changed while loading. Refresh to check again.');
 }
}
export function buildChecklist(v,working,rows,lang='mr',{fixed=true}={}){
 const a=active(rows),kind=k=>a.filter(x=>x.kind===k);
 const hidden=k=>v.site_settings?.empty_media?.[k]===false;
 const galleryOff=hidden('home_gallery')&&['meetings','campaigns','development','cultural','press'].every(k=>hidden('gallery_'+k));
 const photos=k=>kind(k).filter(x=>savedPhoto(x.image_url));
 const publishedPhotos=k=>photos(k).filter(live);
 const photoDetail=k=>T(lang,photos(k).length+' फोटो जतन · '+publishedPhotos(k).length+' प्रकाशित',photos(k).length+' photos saved · '+publishedPhotos(k).length+' published');
 const bannerLive=savedPhoto(v.hero_image_url)||publishedPhotos('banners').length>0;
 const bannerSaved=savedPhoto(working.hero_image_url)||photos('banners').length>0;
 const bannerEntry=entry('banner','मुख्य बॅनर फोटो','Homepage banner',hidden('banners')&&!bannerSaved?'optional':check(bannerLive,bannerSaved),'home?view=settings&part=banner',photoDetail('banners'));
 const groups=[
  {key:'home',mr:'मुख्यपृष्ठ',en:'Homepage',items:[bannerEntry]},
  {key:'village',mr:'गावाची माहिती',en:'Village information',items:[entry('name','गावाचे मराठी नाव','Marathi village name',check(text(v.name_mr),text(working.name_mr)),'settings'),entry('address','कार्यालयाचा पत्ता','Office address',check(text(v.address_mr),text(working.address_mr)),'settings')]},
  {key:'contact',mr:'संपर्क',en:'Contact details',items:[entry('phone','संपर्क क्रमांक','Phone number',check(text(v.phone),text(working.phone)),'settings')]},
  {key:'gallery',mr:'फोटो गॅलरी',en:'Photo gallery',items:[entry('gallery','गावाचे फोटो','Village photos',galleryOff&&!photos('gallery').length?'optional':check(publishedPhotos('gallery').length>0,photos('gallery').length>0),'content/gallery',photoDetail('gallery'))]}
 ];
 if(fixed){
  for(const k of ['leaders','officials']){
   groups.splice(groups.length-1,0,{key:k,mr:k==='leaders'?'मंत्री व राज्य पदाधिकारी':'ग्रामपंचायत पदाधिकारी',en:k==='leaders'?'Ministers':'Village officials',items:fixedPositions.filter(p=>p.kind===k).map(p=>{
    const c=personCheck(rows,p);
    const detail=c.reason==='duplicate'?T(lang,'एकापेक्षा जास्त नोंदी','Duplicate records'):c.reason==='removed'?T(lang,'काढलेली नोंद — परत आणा','Removed record — restore first'):[!c.name?T(lang,'नाव नाही','Name missing'):'',!c.photo?T(lang,'फोटो नाही','Photo missing'):''].filter(Boolean).join(' · ');
    const path=c.reason==='removed'?'content/'+k+'?trash=1':c.reason==='duplicate'?'content/'+k+'?advanced=1':'content/'+k+'?focus='+encodeURIComponent(p.slug);
    return entry(p.slug,p.subtitle_mr,p.subtitle_en,hidden(k)&&!c.reason&&!c.row?'optional':hidden(k)&&c.name&&!c.photo?(c.row.status==='published'?'complete':'draft'):c.state,path,hidden(k)&&!c.photo&&!c.reason?T(lang,'फोटोची जागा लपवली आहे','Empty photo hidden'):detail);
   })});
  }
 }else{
  for(const [k,mr,en] of [['leaders','मंत्री','Ministers'],['officials','पदाधिकारी','Officials']]){
   const people=kind(k),good=people.filter(r=>text(r.title_mr)&&savedPhoto(r.image_url));
   groups.splice(groups.length-1,0,{key:k,mr,en,items:[entry(k,mr,en,check(good.some(live),good.length>0),'content/'+k,T(lang,good.length+' नाव व फोटो जतन',good.length+' complete name + photo records'))]});
  }
 }
 const optional=[['banners','अतिरिक्त स्लाइड फोटो','Extra banner slides'],['notices','सूचना','Notices'],['news','बातम्या','News'],['projects','विकासकामे','Projects'],['schemes','योजना','Schemes'],['services','लोकसेवा','Services'],['service_forms','PDF अर्ज','PDF forms'],['videos','व्हिडिओ','Videos']].map(([k,mr,en])=>{
  const list=kind(k),published=list.filter(live).length, drafts=list.filter(r=>!live(r)).length;
  const missing=list.filter(r=>k==='banners'?!savedPhoto(r.image_url):k==='service_forms'?!validPDF(r.external_url):!text(r.title_mr));
  return {...entry(k,mr,en,missing.length?'partial':drafts?'draft':published?'complete':'optional','content/'+k,
   T(lang,list.length+' जतन · '+published+' प्रकाशित · '+drafts+' मसुदे'+(missing.length?' · '+missing.length+' अपूर्ण':''),list.length+' saved · '+published+' published · '+drafts+' drafts'+(missing.length?' · '+missing.length+' incomplete':''))),missing};
 });
 // Incomplete existing photo records also merit attention, even if other photos are published.
 const incompleteGallery=kind('gallery').filter(r=>!savedPhoto(r.image_url)&&!hidden('gallery_'+(r.details?.gallery_type||'meetings')));
 if(incompleteGallery.length)optional.unshift({...entry('gallery-records','रिकामे गॅलरी फोटो','Gallery entries without photos','partial','content/gallery',T(lang,incompleteGallery.length+' फोटो नाहीत',incompleteGallery.length+' missing photos')),missing:incompleteGallery});
 if(fixed)for(const p of districtOfficialPositions){
  const resolved=resolvePosition(rows,p), c=personCheck(rows,resolved?{...p,slug:resolved.slug}:p);
  const state=!c.row&&!c.reason?(v.site_settings?.empty_media?.district_officials===true?'missing':'optional'):c.state;
  optional.push({...entry(p.slug,p.subtitle_mr,p.subtitle_en,state,'content/officials?focus='+encodeURIComponent(resolved?.slug||p.slug),!c.name||!c.photo?T(lang,'नाव किंवा फोटो अपूर्ण','Name or photo incomplete'):''),missing:[]});
 }
 const checks=groups.flatMap(g=>g.items).filter(x=>x.state!=='optional'),complete=checks.filter(c=>c.state==='complete').length;
 return {groups:groups.map(g=>({...g,state:summaryState(g.items)})),optional,complete,total:checks.length,attention:checks.length-complete};
}
export function renderChecklist(v,working,rows,lang='mr',options={}){
 const t=(mr,en)=>T(lang,mr,en),base='/admin/villages/'+encodeURIComponent(v.id)+'/';
 const link=(path)=>escape(base+path);
 if(!Array.isArray(rows))return '<section class="gx-check-dashboard admin-panel" role="status"><h2>'+t('स्थिती तपासता आली नाही','Unable to check content')+'</h2><p>'+t('इंटरनेट तपासा व पान पुन्हा उघडा.','Check your connection and refresh this page.')+'</p></section>';
 const c=buildChecklist(v,working,rows,lang,options);
 const percent=Math.round(c.complete/c.total*100);
 const item=r=>'<li><div><strong>'+escape(t(r.mr,r.en))+'</strong>'+(r.detail?'<small>'+escape(r.detail)+'</small>':'')+'</div>'+statusBadge(r.state,lang)+'<a class="button-lite gx-check-edit" href="'+link(r.path)+'">'+t('बदला','Edit')+' <span aria-hidden="true">›</span></a></li>';
 const list=group=>'<section class="gx-check-group"><h3>'+escape(t(group.mr,group.en))+' '+statusBadge(group.state,lang)+'</h3><ul>'+group.items.map(item).join('')+'</ul></section>';
 const attention=c.groups.flatMap(g=>g.items).filter(x=>!['complete','optional'].includes(x.state));
 const optional=c.optional.map(r=>item(r)+r.missing.map(x=>item(entry(x.id,x.title_mr||'शीर्षक नाही',x.title_en||'Untitled item','partial','content/'+(r.key==='gallery-records'?'gallery':r.key)+'?edit='+encodeURIComponent(x.id),r.key==='service_forms'?t('PDF नाही','PDF missing'):['banners','gallery-records'].includes(r.key)?t('फोटो नाही','Photo missing'):t('मराठी शीर्षक नाही','Marathi title missing')))).join('')).join('');
 return '<section class="gx-check-dashboard admin-panel" aria-labelledby="gx-check-title"><div class="gx-check-top"><div><h2 id="gx-check-title">'+t('वेबसाइटची माहिती पूर्ण करा','Website checklist')+'</h2><p>'+t('काय राहिले आहे ते येथे दिसेल. बदल जतन केल्यानंतर स्थिती आपोआप बदलते.','See what is missing. Status updates from saved data whenever you return.')+'</p></div><strong class="gx-check-percent">'+percent+'%</strong></div>'+
 '<progress aria-label="'+t('आवश्यक माहिती पूर्ण','Required content complete')+'" value="'+c.complete+'" max="'+c.total+'"></progress><div class="gx-check-progress-label">'+c.complete+' / '+c.total+' '+t('आवश्यक नोंदी प्रकाशित / जतन','required checks complete')+' · '+'<span class="gx-check-badge gx-check-'+(v.status==='published'?'complete':'draft')+'">'+escape(v.status==='published'?t('वेबसाइट प्रकाशित','Website published'):v.status==='archived'?t('वेबसाइट संग्रहित','Website archived'):t('वेबसाइट मसुदा','Website draft'))+'</span>'+'</div>'+
 '<div class="gx-check-attention '+(attention.length?'gx-check-has-attention':'')+'"><h3>'+ (attention.length?t(attention.length+' गोष्टी पूर्ण करायच्या आहेत',attention.length+' things need attention'):t('सर्व आवश्यक माहिती पूर्ण आहे','All required content is complete'))+'</h3>'+(attention.length?'<ul>'+attention.slice(0,5).map(item).join('')+'</ul>'+(attention.length>5?'<details class="gx-check-details"><summary>'+t('उर्वरित '+(attention.length-5)+' गोष्टी पहा','See '+(attention.length-5)+' more missing items')+'</summary><ul>'+attention.slice(5).map(item).join('')+'</ul></details>':''):'')+'</div>'+
 '<details class="gx-check-details"><summary>'+t('सर्व विभागांची स्थिती पहा','See all required sections')+'</summary><div class="gx-check-grid">'+c.groups.map(list).join('')+'</div></details>'+
 '<details class="gx-check-details" '+(c.optional.some(r=>r.state==='partial')?'open':'')+'><summary>'+t('इतर माहिती व फोटो (ऐच्छिक)','Other content & photos (optional)')+'</summary><ul>'+optional+'</ul></details>'+
 '<small class="gx-check-note">'+t('नमुना फोटो मोजलेले नाहीत. ऐच्छिक नोंदी टक्केवारीत नाहीत. स्थिती जतन केलेल्या माहितीनुसार आहे; सर्व बाह्य लिंक तपासलेल्या नाहीत.','Sample images and optional content do not count toward completion. Based on stored data, not a live link or website visibility test.')+'</small></section>';
}
export function renderPersonStatus(rows,p,lang){
 const c=personCheck(rows,p),t=(mr,en)=>T(lang,mr,en);
 return '<div class="gx-person-status">'+statusBadge(c.state,lang)+'<small>'+escape(c.reason==='duplicate'?t('एकापेक्षा जास्त नोंदी — तपासा','Duplicate records — review'):c.reason==='removed'?t('काढलेली नोंद — परत आणा','Removed record — restore first'):[c.name?t('नाव जतन','Name saved'):t('नाव नाही','Name missing'),c.photo?t('फोटो जतन','Photo saved'):t('फोटो नाही','Photo missing')].join(' · '))+'</small></div>';
}
