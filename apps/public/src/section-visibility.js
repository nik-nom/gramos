import {isDistrictOfficial,officialPositionRows} from './media-slots.js?v=6.11.6-officials';
// Shared with public app. Selectors are developer-owned, never taken from the database.
const c=(k,p='')=>'content/'+k+(p?'?'+p:'');
const s=(p,part='')=>p+'?view=settings'+(part?'&part='+part:'');
const row=(key,label,selector,path,kind='',category='',field='',fallback='')=>({key,label,selector,path,kind,category,field,fallback});
const gallery=[['meetings','सभा'],['campaigns','अभियान'],['development','विकासकामे'],['cultural','सांस्कृतिक कार्यक्रम'],['press','पेपर कात्रणे'],['videos','व्हिडिओ']];
const notices=[['notice','सूचना'],['financial','जमा खर्च'],['rti','माहितीचा अधिकार'],['resolutions','शासन निर्णय']];
const project=[['ongoing','सुरू असलेले प्रकल्प'],['completed','पूर्ण प्रकल्प'],['upcoming','आगामी प्रकल्प'],['other','इतर प्रकल्प']];
const common=[row('brand','गावाचा लोगो व नाव','.sv-brand','branding'),row('ticker','धावती सूचना','.sv-ticker',s('home','announcement')),row('logos','तळाचे लोगो','.sv-page-logo-band','footer'),row('footer','फूटर','.sv-footer','footer')];
const definitions={
 home:[row('banner','मुख्य फोटो','#svHero',s('home','banner'),'banners'),row('welcome','स्वागत मजकूर','.sv-welcome',s('home','welcome')),row('gallery','फोटो गॅलरी','.sv-gallery-area',c('gallery'),'gallery'),row('notices','सूचना','.sv-notices',c('notices'),'notices'),row('leaders','मंत्री','.sv-people-panel:has(.sv-profile-leaders),.sv-people-panel:has(#svLeaders)',c('leaders'),'leaders'),row('district-officials','जिल्हा व तालुका अधिकारी','.sv-district-people',c('officials','group=district'),'officials'),row('officials','पदाधिकारी','.sv-people-panel:has(.sv-profile-officials)',c('officials','group=local'),'officials'),row('schemes','योजना','.sv-schemes-box',c('schemes')),row('contact','संपर्क','.sv-contact-box','settings'),row('weather','हवामान','.sv-weather-box',s('home','weather')),row('services','नागरिक सेवा','.sv-service-column',c('services'),'services'),row('video','व्हिडिओ','.sv-video',c('videos'),'videos'),row('news','बातम्या','.sv-news',c('news'),'news'),row('projects','विकासकामे','.sv-projects',c('projects'),'projects'),row('metrics','सुविधा व आकडे','.sv-facilities',c('metrics'),'metrics')],
 about:[row('intro','पानाचे शीर्षक','.sv-a-pagehead > h1,.sv-a-pagehead > p',s('about')),row('facts','गावाची माहिती','.sv-a-primary',c('about_facts')),row('mission','ध्येय व मूल्ये','.sv-a-pillars',s('about')),row('extra','अतिरिक्त माहिती','.sv-a-extra-plain',c('about_sections'),'about_sections'),row('officials','पदाधिकारी','[data-visibility-about="officials"],#about-panel-officials > h2,#about-panel-officials .sv-a-people-grid',c('officials','category=representatives'),'officials','representatives','about_group','representatives'),row('staff','कर्मचारी','[data-visibility-about="staff"],#about-panel-staff > h2,#about-panel-staff .sv-a-people-grid',c('officials','category=staff'),'officials','staff','about_group','representatives'),row('committees','समित्या','[data-visibility-about="committees"],#about-panel-committees > h2,#about-panel-committees .sv-a-committee,#about-panel-committees .sv-a-committee-empty',c('committees'),'committees'),row('facilities','सुविधा','[data-visibility-about="facilities"],#about-panel-facilities > h2,#about-panel-facilities .sv-a-facility-background',c('about_facilities'),'about_facilities'),row('duties','जबाबदाऱ्या','#about-panel-duties > h2,.sv-a-duties-intro,.sv-a-duties-grid',c('duties')),row('blocks','अधिक घटक','.sv-a-block',c('about_blocks'),'about_blocks')],
 services:[row('intro','पानाचे शीर्षक','.sv-l-intro > h1,.sv-l-intro > p',s('services')),...[['available','सेवा','services'],['steps','अर्ज प्रक्रिया','service_steps'],['forms','PDF अर्ज','service_forms'],['links','नागरिक सेवा लिंक','service_links'],['payment','QR कोड','']].map(([k,l,t])=>row(k,l,'.sv-l-'+k,t?c(t):s('services'),t))],
 schemes:[row('intro','पानाचे शीर्षक','.sv-g-intro > h1,.sv-g-intro > p',s('schemes')),...[['individual','वैयक्तिक योजना'],['public','सार्वजनिक योजना']].map(([k,l])=>row(k,l,'.sv-g-'+k,c('schemes','category='+k),'schemes',k,'scheme_type','individual'))],
 beneficiaries:[row('intro','पानाचे शीर्षक','.sv-g-intro > h1,.sv-g-intro > p',s('schemes')),row('lists','लाभार्थी यादी','.sv-bene-section:not(.sv-bene-schemes)',c('beneficiary_lists'),'beneficiary_lists'),row('schemes','इतर योजना','.sv-bene-schemes',c('schemes'),'schemes')],
 projects:[row('intro','पानाचे शीर्षक','.sv-p-intro > h1,.sv-p-intro > p',s('projects')),...project.map(([k,l])=>row(k,l,'.sv-p-'+k,c('projects','category='+(k==='other'?'unclassified':k)),'projects',k==='other'?'unclassified':k,'project_status','unclassified'))],
 news:[row('intro','पानाचे शीर्षक','.sv-news-intro',s('news')),row('list','बातम्या','.sv-news-main-grid',c('news'),'news'),row('sidebar','बातम्यांची यादी','.sv-news-sidebar',c('news'),'news'),row('article','बातमी','.sv-news-detail-article',c('news'),'news'),row('related','इतर बातम्या','.sv-news-related',c('news'),'news')],
 notices:[row('intro','पानाचे शीर्षक','.sv-n-intro > h1,.sv-n-intro > p',s('notices')),...notices.map(([k,l])=>row(k,l,'#notices-panel-all .sv-n-section[data-notice-type="'+k+'"],#notices-panel-'+k+' .sv-n-section',c('notices','category='+k),'notices',k,'notice_type','notice'))],
 gallery:[row('intro','पानाचे शीर्षक','.sv-gallery-intro > h1,.sv-gallery-intro > p',s('gallery')),...gallery.map(([k,l])=>row(k,l,'.sv-gallery-group[data-gallery-type="'+k+'"]',k==='videos'?c('videos'):c('gallery','category='+k),k==='videos'?'videos':'gallery',k==='videos'?'':k,'gallery_type','meetings'))],
 contact:[row('intro','पानाचे शीर्षक','.sv-contact-intro > h1,.sv-contact-intro > p',s('contact')),row('details','संपर्क माहिती','.sv-contact-info-grid > .sv-contact-panel:not(.sv-contact-map-box)','settings'),row('map','नकाशा','.sv-contact-map-box,.sv-contact-map-standalone',s('contact')),row('social','समाजमाध्यमे','.sv-contact-social-small,#contact-panel-social > article','footer'),row('form','नागरिक अर्ज','.sv-contact-form-panel,.sv-contact-form-link',s('contact'))],
 leaders:[row('people','मंत्री','.sv-people-panel',c('leaders'),'leaders')],
 staff:[row('people','पदाधिकारी','.sv-people-panel:not(.sv-district-people)',c('officials','group=local'),'officials'),row('district-officials','जिल्हा व तालुका अधिकारी','.sv-district-people',c('officials','group=district'),'officials')],
 facilities:[row('list','सुविधा','.gp-content-cards',c('facilities'),'facilities')],
 pages:[row('body','पानाची माहिती','.gp-detail',c('pages'),'pages')]
};
export const visibilityPages=Object.keys(definitions);
export function specsFor(page){const key=page.startsWith('pages/')?'pages':page;return [...common,...(Object.hasOwn(definitions,key)?definitions[key]:[]),row('elements','अधिक माहिती','.sv-page-elements',c('page_elements','from='+encodeURIComponent(page)),'page_elements',page,'page_target')].map(x=>({...x,id:(common.includes(x)?'global':page)+':'+x.key}));}
export const validMode=m=>['show','filled','hide'].includes(m);
export function sectionMode(v,id){const m=v.site_settings?.section_visibility?.[id];return validMode(m)?m:'show';}
const realPhoto=x=>typeof x==='string'&&(/^(https:\/\/|\/(?!\/))/i.test(x))&&!/\/assets\/(?:placeholders\/|reference-demo\/|(?:gp-mark|mark|landscape)\.svg$)/i.test(x);
const value=x=>x!==undefined&&x!==null&&String(x).trim()!=='';
export function hasSectionContent(v,items,spec,page){
 const ss=v.site_settings||{};
 const live=items.filter(x=>x.status==='published'&&!x.deleted_at);
 if(spec.id==='staff:district-officials')return live.some(x=>isDistrictOfficial(x)&&value(x.title_mr||x.title_en));
 if(spec.key==='district-officials'||spec.id==='home:officials')return officialPositionRows(live,spec.key==='district-officials').some(x=>value(x.title_mr||x.title_en));
 if(spec.id==='global:logos')return (Array.isArray(ss.footer_logos)?ss.footer_logos:[]).some(x=>realPhoto(typeof x==='string'?x:x?.url))||realPhoto(ss.footer_logo_url);
 if(spec.id==='global:ticker')return true; // default quote is real template text
 if(spec.key==='banner')return realPhoto(v.hero_image_url)||items.some(x=>x.kind==='banners'&&x.status==='published'&&!x.deleted_at&&realPhoto(x.image_url));
 if(spec.key==='payment')return realPhoto(ss.services_payment_qr_url);
 if(spec.id==='home:contact')return value(v.name_mr||v.name_en||v.taluka_mr||v.district_mr);
 if(spec.key==='details')return value(v.address_mr||v.address_en||v.phone||v.email||ss.office_hours_mr);
 if(spec.key==='map')return value(v.address_mr||v.address_en||ss.contact_map_url||ss.contact_map_embed_url);
 if(spec.id==='home:weather')return value(ss.weather_embed_url);
 if(spec.key==='social')return ['facebook_url','instagram_url','youtube_url','whatsapp_url','linkedin_url'].some(k=>value(ss[k]));
 if(page==='schemes'&&['individual','public'].includes(spec.key)||page==='notices'&&spec.key==='rti')return true; // existing bundled official reference material is content
 if(page==='services'&&['available','steps','forms','links'].includes(spec.key))return true;
 if(!spec.kind)return true; // essential/static template copy is already actual content.
 return items.some(x=>{
  if(x.deleted_at||x.status!=='published'||String(x.id||'').startsWith('template-'))return false;
  if(spec.kind==='officials'&&isDistrictOfficial(x))return false;
  if(x.kind!==spec.kind&&!(spec.kind==='about_facilities'&&x.kind==='facilities')&&!(spec.kind==='committees'&&x.kind==='committee_groups'))return false;
  if(spec.category&&(x.details?.[spec.field]||spec.fallback)!==spec.category&&!(spec.kind==='page_elements'&&page.startsWith('pages/')&&x.details?.page_target==='pages'))return false;
  if(spec.kind==='pages'&&page.startsWith('pages/')&&x.slug!==page.slice(6))return false;
  if(['gallery','banners'].includes(spec.kind))return realPhoto(x.image_url);
  if(spec.kind==='videos')return typeof x.external_url==='string'&&/^https:\/\//i.test(x.external_url);
  if(['metrics','about_facilities','facilities'].includes(spec.kind))return value(x.details?.value_mr??x.details?.value??x.body_mr);
  return value(x.title_mr||x.title_en||x.body_mr||x.external_url);
 });
}
export function sectionHidden(v,items,spec,page){const m=sectionMode(v,spec.id);return m==='hide'||m==='filled'&&!hasSectionContent(v,items,spec,page);}
// Photos are opt-in on real sites. Section visibility is independent of photo visibility.
export const emptyMediaKeys=['banners','home_gallery','leaders','officials','district_officials','news','projects','gallery_meetings','gallery_campaigns','gallery_development','gallery_cultural','gallery_press','gallery_videos','extra_images'];
export function placeholderEnabled(v,key){
 return v._visualEditing===true || (v.id==='demo'?v.site_settings?.empty_media?.[key]!==false:v.site_settings?.empty_media?.[key]===true);
}
export function visibilityVillage(v,page,editing=false){
 const ss=v.site_settings||{};
 const empty={...ss.empty_media,...Object.fromEntries(emptyMediaKeys.map(k=>[k,placeholderEnabled({...v,_visualEditing:editing},k)]))};
 return {...v,_visualEditing:editing,site_settings:{...ss,empty_media:empty}};
}
// Do not present previously saved template paths as genuine uploaded photos.
export function cleanPlaceholderRecords(v,items,editing=false){
 if(editing||v.id==='demo')return items;
 return items.map(x=>x.image_url&&!realPhoto(x.image_url)?{...x,image_url:''}:x);
}
export function visibilityStyle(v,items,page,preview=false){
 const specs=specsFor(page).filter(x=>sectionHidden(v,items,x,page));
 const selectors=specs.flatMap(x=>x.selector.split(',').map(s=>'.sv-site '+s));
 if(preview)return '<style data-gramos-visibility-edit="'+specs.map(x=>x.key).join(' ')+'"></style>';
 if(!selectors.length)return '';
 const hidden=new Set(specs.map(x=>x.key)),extra=[];
 if(page==='home'){
  if(hidden.has('gallery')&&hidden.has('notices'))extra.push('.sv-site .sv-gallery-row{display:none!important}');
  else if(hidden.has('gallery')||hidden.has('notices'))extra.push('.sv-site .sv-gallery-row{grid-template-columns:1fr!important}');
  if(hidden.has('services')&&hidden.has('video'))extra.push('.sv-site .sv-service-video{display:none!important}');
 }
 if(page==='contact'&&(hidden.has('details')||hidden.has('map')))extra.push('.sv-site .sv-contact-info-grid{grid-template-columns:1fr!important}');
 const tabKeys={about:['officials','staff','committees','facilities','duties'],services:['available','steps','forms','links','payment'],schemes:['individual','public'],projects:['ongoing','completed','upcoming'],notices:['notice','financial','rti','resolutions'],gallery:gallery.map(([k])=>k),contact:['details','map','social','form']}[page]||[];
 const tabs=tabKeys.filter(k=>hidden.has(k)).filter(k=>!(page==='contact'&&k==='details'&&(!hidden.has('map')||!hidden.has('social')))).map(k=>page+'-tab-'+(k==='payment'?'qr':k));
 return '<style data-gramos-visibility data-gramos-hidden-tabs="'+tabs.join(' ')+'">'+selectors.join(',')+'{display:none!important}'+extra.join('')+'</style>';
}

// Disable navigation to hidden sections; keep keyboard/ARIA tab state coherent.
export function applySectionTabs(root){
 const style=root.querySelector('[data-gramos-hidden-tabs]');
 if(!style)return;
 const ids=new Set((style.dataset.gramosHiddenTabs||'').split(' ').filter(Boolean));
 for(const tablist of root.querySelectorAll('[role="tablist"]')){
  const buttons=[...tablist.querySelectorAll('[role="tab"]')];
  if(!buttons.some(b=>ids.has(b.id)))continue;
  for(const b of buttons.filter(b=>ids.has(b.id))){
   b.hidden=true;b.style.setProperty('display','none','important');b.tabIndex=-1;
   b.setAttribute('aria-selected','false');b.classList.remove('active');
   const panel=root.querySelector('#'+b.getAttribute('aria-controls'));if(panel)panel.hidden=true;
  }
  const available=buttons.filter(b=>!b.hidden);
  if(!available.length){tablist.hidden=true;tablist.style.setProperty('display','none','important');continue;}
  if(!available.some(b=>b.getAttribute('aria-selected')==='true')){
   const active=available[0];active.setAttribute('aria-selected','true');active.tabIndex=0;active.classList.add('active');
   const panel=root.querySelector('#'+active.getAttribute('aria-controls'));if(panel)panel.hidden=false;
  }
 }
}
