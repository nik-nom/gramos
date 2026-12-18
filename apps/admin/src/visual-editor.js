import {api,villageById,getSiteDraft,withVillageDraft} from './data.js?v=6.11.0-oneclick';
import {loadChecklistRows} from './admin-checklist.js?v=2';
import {quickChecklist,pageForPath,isAllowedEditorPath,userContentKinds} from './oneclick.js?v=1';
import {esc} from './utils.js?v=6.9.3';
const pages=[['home','मुख्यपृष्ठ'],['about','गावाबद्दल'],['services','लोकसेवा'],['schemes','योजना'],['beneficiaries','लाभार्थी'],['projects','विकासकामे'],['news','बातम्या'],['notices','सूचना'],['gallery','गॅलरी'],['contact','संपर्क'],['leaders','मंत्री'],['staff','पदाधिकारी'],['facilities','सुविधा']];
const settings=(p,part='')=>p+'?view=settings'+(part?'&part='+part:'');
const content=(k,extra='')=>'content/'+k+(extra?'?'+extra:'');
const sections=[
 ['.sv-header','लोगो व मेनू','branding'],['.sv-ticker','धावती सूचना',settings('home','announcement')],['#svHero','मुख्य फोटो',content('banners')],['.sv-welcome','स्वागत मजकूर',settings('home','welcome')],['.sv-gallery-area','फोटो गॅलरी',content('gallery')],['.sv-notices','सूचना',content('notices')],['.sv-profile-leaders, #svLeaders','मंत्री',content('leaders')],['.sv-profile-officials,.sv-profile-grid.sv-profile-officials','पदाधिकारी',content('officials')],['.sv-schemes-box','योजना','schemes'],['.sv-contact-box','संपर्क','contact'],['.sv-weather-box','हवामान',settings('home','weather')],['.sv-service-column','नागरिक सेवा','services'],['.sv-video','व्हिडिओ',content('videos')],['.sv-news','बातम्या',content('news')],['.sv-projects','विकासकामे',content('projects')],['.sv-facilities','सुविधा व आकडे',content('metrics')],['.sv-a-primary','गावाची माहिती',content('about_facts')],['.sv-a-extra-plain','अतिरिक्त माहिती',content('about_sections')],['.sv-a-people-grid','पदाधिकारी',content('officials')],['.sv-a-committee','समित्या',content('committees')],['.sv-a-facility-grid','सुविधा',content('about_facilities')],['.sv-a-duties-grid','जबाबदाऱ्या',content('duties')],['.sv-a-pillars','ध्येय व मूल्ये',settings('about')],['.sv-l-available','सेवा',content('services')],['.sv-l-steps','अर्ज प्रक्रिया',content('service_steps')],['.sv-l-forms','PDF अर्ज',content('service_forms')],['.sv-l-links','नागरिक सेवा लिंक',content('service_links')],['.sv-l-payment','QR कोड',settings('services')],['.sv-g-individual','वैयक्तिक योजना',content('schemes','category=individual')],['.sv-g-public','सार्वजनिक योजना',content('schemes','category=public')],['.sv-bene-section','लाभार्थी यादी',content('beneficiary_lists')],['.sv-p-ongoing','सुरू असलेले प्रकल्प',content('projects','category=ongoing')],['.sv-p-completed','पूर्ण प्रकल्प',content('projects','category=completed')],['.sv-p-upcoming','आगामी प्रकल्प',content('projects','category=upcoming')],['.sv-news-main-grid','बातम्या',content('news')],['.sv-contact-info-grid','संपर्क माहिती','settings'],['.sv-contact-map-box','नकाशा',settings('contact')],['.sv-contact-social-small','सोशल मीडिया','footer'],['.sv-contact-form-panel','नागरिक अर्ज',settings('contact')],['.sv-page-logo-band,.sv-footer','फूटर व लोगो','footer']
];
const pageRoute=p=>({leaders:'content/leaders',staff:'content/officials',facilities:'content/facilities',beneficiaries:'content/beneficiary_lists'}[p]||p);
export function visualWorkspace(v,custom,restricted=false){
 const base='/admin/villages/'+encodeURIComponent(v.id), options=[...(restricted?pages.filter(([p])=>['home','leaders','staff','news','gallery'].includes(p)):pages),...(!restricted?custom.map(x=>['pages/'+x.slug,x.title_mr||x.title_en]):[])];
 return '<section class="gx-visual" data-base="'+esc(base)+'" data-slug="'+esc(v.slug)+'" data-restricted="'+restricted+'" data-custom="'+esc(JSON.stringify(Object.fromEntries(custom.map(x=>['pages/'+x.slug,x.id]))))+'"><header class="gx-visual-top"><a href="/admin">← GramOS</a><h1>वेबसाइट संपादित करा</h1><label>पान निवडा <select data-visual-page>'+options.map(([p,n])=>'<option value="'+esc(p)+'">'+esc(n)+'</option>').join('')+'</select></label><button type="button" data-visual-refresh>↻ पूर्वावलोकन</button><button type="button" data-one-tasks aria-expanded="false">अपूर्ण माहिती <span data-one-count></span></button>'+(!restricted?'<a href="'+esc(base)+'/placeholders">रिकामे फोटो</a><a href="'+esc(base)+'/main-settings">मुख्य सेटिंग्ज →</a>':'')+'</header><section class="gx-one-check" data-one-check hidden><div data-one-progress role="status">माहिती तपासत आहे…</div><div data-one-list></div></section><div class="gx-visual-body"><section class="gx-visual-preview"><div class="gx-visual-caption">वेबसाइट · निळे संपादन बटण दाबा</div><iframe title="Website preview" data-visual-preview></iframe></section><section class="gx-visual-panel"><div class="gx-visual-caption"><span data-visual-label>बदलण्यासाठी विभाग निवडा</span><button type="button" data-visual-back>पानाचे पर्याय</button></div><div class="gx-visual-quick" data-visual-quick></div><iframe title="Section editor" data-visual-edit></iframe></section></div><p class="gx-visual-note">जतन केलेले बदल पूर्वावलोकनात दिसतात. मसुदे प्रकाशित होईपर्यंत नागरिकांना दिसणार नाहीत.</p></section>';
}
export function mountVisual(root){
 const host=root.querySelector('.gx-visual');if(!host)return;
 const {base,slug,restricted}=host.dataset,limited=restricted==='true',custom=JSON.parse(host.dataset.custom||'{}');
 const routeFor=p=>custom[p]?content('pages','edit='+encodeURIComponent(custom[p])):p.startsWith('pages/')?content('pages'):pageRoute(p);
 const preview=host.querySelector('[data-visual-preview]'),editor=host.querySelector('[data-visual-edit]'),select=host.querySelector('[data-visual-page]'),quick=host.querySelector('[data-visual-quick]'),label=host.querySelector('[data-visual-label]');
 const allowed=path=>isAllowedEditorPath(path,limited);
 let page=limited?'leaders':'home',dirty=false;select.value=page;
 const open=(path,name)=>{if(!allowed(path))return false;if(dirty&&!confirm('जतन न केलेले बदल सोडायचे? फोटो पुन्हा निवडावे लागू शकतात.'))return false;dirty=false;label.textContent=name;editor.src=base+'/'+path;if(matchMedia('(max-width: 820px)').matches)host.querySelector('.gx-visual-panel').scrollIntoView({block:'start',behavior:'auto'});return true;};
 const controls=()=>{quick.replaceChildren();const choices=limited?[['मंत्री',content('leaders')],['पदाधिकारी',content('officials')],['बातम्या',content('news')],['फोटो',content('gallery')]]:[['पानाचे सर्व विभाग',routeFor(page)],['पानाचा मजकूर / सेटिंग्ज',page.startsWith('pages/')?routeFor(page):settings(({beneficiaries:'schemes',leaders:'home',staff:'about',facilities:'about'}[page]||page))],['अधिक घटक',content('page_elements','page='+encodeURIComponent(page.split('/')[0])+'&from='+encodeURIComponent(page.split('/')[0]))]];
 for(const [name,path] of choices){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>open(path,name);quick.append(b);}};
 const tasksButton=host.querySelector('[data-one-tasks]'),tasks=host.querySelector('[data-one-check]'),progress=host.querySelector('[data-one-progress]'),taskList=host.querySelector('[data-one-list]'),count=host.querySelector('[data-one-count]');
 tasksButton.onclick=()=>{tasks.hidden=!tasks.hidden;tasksButton.setAttribute('aria-expanded',String(!tasks.hidden));};
 let checkGeneration=0;
 async function loadTasks(){
  const generation=++checkGeneration;progress.textContent='माहिती तपासत आहे…';taskList.replaceChildren();
  try{const id=decodeURIComponent(base.split('/').pop());const [v,rows,draft]=await Promise.all([villageById(id),loadChecklistRows(api,id,limited?userContentKinds:null),limited?Promise.resolve(null):getSiteDraft(id)]);if(!v||generation!==checkGeneration||!host.isConnected)return;
   const c=quickChecklist(v,withVillageDraft(v,draft?.changes),rows,limited);
   count.textContent=c.tasks.length?'('+c.tasks.length+')':'✓';progress.textContent=c.total?c.complete+' / '+c.total+' आवश्यक माहिती पूर्ण':'आवश्यक माहिती नाही';
   if(c.total){const bar=document.createElement('progress');bar.max=c.total;bar.value=c.complete;bar.setAttribute('aria-label','पूर्ण माहिती');progress.append(bar);}
   if(!c.tasks.length){const p=document.createElement('p');p.textContent='तपासलेल्या माहितीमध्ये काहीही अपूर्ण नाही.';taskList.append(p);}
   const taskButton=task=>{const b=document.createElement('button');b.type='button';b.textContent=task.mr+(task.detail?' · '+task.detail:'');b.onclick=()=>{if(open(task.path,task.mr)){const target=pageForPath(task.path);if(Array.from(select.options).some(o=>o.value===target)){page=target;select.value=target;controls();refresh();}tasks.hidden=true;tasksButton.setAttribute('aria-expanded','false');}};return b;};for(const task of c.tasks)taskList.append(taskButton(task));if(c.optionalTasks.length){const d=document.createElement('details');d.className='gx-one-optional';const title=document.createElement('summary');title.textContent='ऐच्छिक रिकामी माहिती ('+c.optionalTasks.length+')';d.append(title);for(const task of c.optionalTasks)d.append(taskButton(task));taskList.append(d);}
  }catch{if(generation!==checkGeneration)return;count.textContent='!';progress.textContent='स्थिती तपासता आली नाही. पूर्वावलोकन पुन्हा उघडा.';const retry=document.createElement('button');retry.textContent='पुन्हा तपासा';retry.onclick=loadTasks;taskList.append(retry);}
 }
 let restoreScroll=0;
 const refresh=(keepPosition=false)=>{try{restoreScroll=keepPosition===true?preview.contentWindow.scrollY:0;}catch{restoreScroll=0;}preview.src='/v/'+encodeURIComponent(slug)+(page==='home'?'':'/'+page)+'?preview=1';};
 const choose=()=>{if(dirty&&!confirm('जतन न केलेले बदल सोडायचे?')){select.value=page;return;}dirty=false;page=select.value;controls();refresh();const path=routeFor(page);if(allowed(path))open(path,'पानाचे पर्याय');else {editor.removeAttribute('src');label.textContent='बदलण्यासाठी विभाग निवडा';}};
 select.onchange=choose;host.querySelector('[data-visual-refresh]').onclick=()=>{refresh(true);loadTasks();};host.querySelector('[data-visual-back]').onclick=()=>{const path=routeFor(page);if(allowed(path))open(path,'पानाचे पर्याय');};
 function decorate(){
  let doc;try{doc=preview.contentDocument;if(!doc||doc.location.origin!==location.origin)return;}catch{return;}
  if(!doc.querySelector('.sv-site,.gp-public'))return;
  if(restoreScroll){doc.defaultView.scrollTo(0,restoreScroll);restoreScroll=0;}
  const parts=doc.location.pathname.split('/').filter(Boolean);
  const actual=parts[2]==='pages'&&parts[3]?'pages/'+decodeURIComponent(parts[3]):parts[2]||'home';
  if(actual!==page&&Array.from(select.options).some(o=>o.value===actual)){page=actual;select.value=actual;controls();}
  if(!doc.getElementById('gx-visual-style')){doc.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();},true);const s=doc.createElement('style');s.id='gx-visual-style';s.textContent='.gx-visual-marker{display:block!important;background:#1256BF!important;color:white!important;border:2px solid white!important;border-radius:6px!important;padding:9px 12px!important;font:700 15px system-ui!important;position:absolute!important;top:6px!important;right:6px!important;z-index:15!important;margin:0!important;cursor:pointer!important}';doc.head.append(s);}
  const mark=(node,name,path)=>{if(!allowed(path)||node.dataset.gxVisualMarked)return;node.dataset.gxVisualMarked='1';const b=doc.createElement('button');b.type='button';b.className='gx-visual-marker';b.textContent='✎ '+name;b.onclick=e=>{e.preventDefault();e.stopPropagation();open(path,name);};if(doc.defaultView.getComputedStyle(node).position==='static')node.style.position='relative';if(node.tagName==='A'){const parent=node.parentElement;if(doc.defaultView.getComputedStyle(parent).position==='static')parent.style.position='relative';node.before(b);const place=()=>{b.style.left=(node.offsetLeft+4)+'px';b.style.top=(node.offsetTop+4)+'px';b.style.right='auto';};place();doc.defaultView.addEventListener('resize',place);}else node.prepend(b);};
  const galleryTypes=['meetings','campaigns','development','cultural','press','videos'];
  for(const [selector,name,path] of sections)doc.querySelectorAll(selector).forEach(n=>{if(!n.closest('[hidden]'))mark(n,name,path);});
  doc.querySelectorAll('.sv-n-tabpanel:not([hidden]) .sv-n-section').forEach(n=>{const key=n.closest('.sv-n-tabpanel')?.id.replace('notices-panel-','');mark(n,n.querySelector('h2')?.textContent||'सूचना',content('notices',key&&key!=='all'?'category='+key:''));});
  doc.querySelectorAll('.sv-gallery-group').forEach((n,i)=>{const type=n.dataset.galleryType||galleryTypes[i%6];mark(n,n.querySelector('h2')?.textContent||'फोटो',type==='videos'?content('videos'):content('gallery','category='+type));});
  doc.querySelectorAll('[data-person-kind][data-person-slug]').forEach(n=>{if(n.closest('[hidden]'))return;const k=n.dataset.personKind,slot=n.dataset.personSlug;if(!slot||!['leaders','officials'].includes(k))return;mark(n,'नाव / फोटो',content(k,'focus='+encodeURIComponent(slot)));});
  doc.querySelectorAll('[data-visual-photo-kind]').forEach(n=>{const k=n.dataset.visualPhotoKind,id=n.dataset.visualPhotoId,slot=n.dataset.visualPhotoSlot;if(!['banners','gallery'].includes(k))return;const path=id==='single'?settings('home','banner'):id?content(k,'edit='+encodeURIComponent(id)):slot?content(k,'template='+encodeURIComponent(slot)):content(k);mark(n,'फोटो बदला',path);});
  doc.querySelectorAll('[data-record-kind][data-record-id]').forEach(n=>{
   if(n.closest('[hidden]'))return;
   const {recordKind:k,recordId:id}=n.dataset;if(!id)return;
   mark(n,'ही नोंद बदला',content(k,'edit='+encodeURIComponent(id)));
  });
  const main=doc.querySelector('main');if(main&&page!=='home'&&!main.querySelector('.gx-visual-marker'))mark(main,'या पानातील माहिती',routeFor(page));
 }
 let observer;preview.addEventListener('load',()=>{observer?.disconnect();try{const doc=preview.contentDocument;if(!doc?.body)return;observer=new MutationObserver(decorate);observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});decorate();}catch{}});
 // The embedded editor is the original authenticated admin. Only its own saved-state events refresh this preview.
 const listener=e=>{if(!host.isConnected){window.removeEventListener('message',listener);return;}if(e.origin===location.origin&&e.source===editor.contentWindow&&e.data==='gramos-visual-saved'){dirty=false;refresh(true);loadTasks();}};
 window.addEventListener('message',listener);
 editor.addEventListener('load',()=>{try{const doc=editor.contentDocument;doc.addEventListener('input',()=>dirty=true);doc.addEventListener('change',()=>dirty=true);}catch{}});

 choose();loadTasks();
}
export function embeddedEditor(){
 try{if(window.parent!==window&&window.frameElement?.hasAttribute('data-visual-edit')){document.documentElement.classList.add('gx-embedded-editor');return true;}}catch{}return false;
}
