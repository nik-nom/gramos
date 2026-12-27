import {specsFor} from './section-visibility.js?v=6.11.6-officials';
import {api,villageById,getSiteDraft,withVillageDraft} from './data.js?v=6.11.0-oneclick';
import {loadChecklistRows} from './admin-checklist.js?v=3';
import {quickChecklist,pageForPath,isAllowedEditorPath,userContentKinds} from './oneclick.js?v=6.11.8-save';
import {esc} from './utils.js?v=6.9.3';
const pages=[['home','मुख्यपृष्ठ'],['about','गावाबद्दल'],['services','लोकसेवा'],['schemes','योजना'],['beneficiaries','लाभार्थी'],['projects','विकासकामे'],['news','बातम्या'],['notices','सूचना'],['gallery','गॅलरी'],['contact','संपर्क'],['leaders','मंत्री'],['staff','पदाधिकारी'],['facilities','सुविधा']];
const settings=(p,part='')=>p+'?view=settings'+(part?'&part='+part:'');
const content=(k,extra='')=>'content/'+k+(extra?'?'+extra:'');
const pageRoute=p=>({leaders:'content/leaders',staff:'content/officials',facilities:'content/facilities',beneficiaries:'content/beneficiary_lists'}[p]||p);
// Shared hit-testing helpers: one nearest editable target; native controls retain their behaviour.
export const previewZoom=value=>{const scale=Number(value);return [0.6,0.75,0.9,1].includes(scale)?{scale,size:100/scale+'%'}:null;};
export function previewTarget(element,targets){
 if(!element?.closest||element.closest('button,input,select,textarea,summary,[role="tab"],.sv-menu,.sv-lang-picker,.sv-mobile,.sv-to-top'))return null;
 const node=element.closest('[data-gx-visual-marked]');return node&&!node.closest('[hidden]')&&targets.has(node)?node:null;
}
export function previewSection(node,sections){for(let n=node;n;n=n.parentElement)if(sections.has(n))return sections.get(n);return null;}
export function visualWorkspace(v,custom,restricted=false){
 const base='/admin/villages/'+encodeURIComponent(v.id), options=[...(restricted?pages.filter(([p])=>['home','leaders','staff','news','gallery'].includes(p)):pages),...(!restricted?custom.map(x=>['pages/'+x.slug,x.title_mr||x.title_en]):[])];
 return '<section class="gx-visual" data-base="'+esc(base)+'" data-slug="'+esc(v.slug)+'" data-restricted="'+restricted+'" data-custom="'+esc(JSON.stringify(Object.fromEntries(custom.map(x=>['pages/'+x.slug,x.id]))))+'"><header class="gx-visual-top"><a class="gx-visual-exit" data-visual-exit href="'+esc(restricted?'/admin':base+'/overview')+'">← बाहेर पडा</a><h1>वेबसाइट संपादित करा</h1><label>पान निवडा <select data-visual-page>'+options.map(([p,n])=>'<option value="'+esc(p)+'">'+esc(n)+'</option>').join('')+'</select></label><button type="button" data-visual-refresh>↻ पूर्वावलोकन</button><span class="gx-visual-save-state" data-visual-save-state role="status">बदल केलेले नाहीत</span><button type="button" data-one-tasks aria-expanded="false">अपूर्ण माहिती <span data-one-count></span></button>'+(!restricted?'<a href="'+esc(base)+'/placeholders">रिकामे फोटो</a><a href="'+esc(base)+'/main-settings">मुख्य सेटिंग्ज →</a>':'')+'</header><section class="gx-one-check" data-one-check hidden><div data-one-progress role="status">माहिती तपासत आहे…</div><div data-one-list></div></section><div class="gx-visual-body"><section class="gx-visual-preview"><div class="gx-visual-caption gx-preview-tools"><strong>वेबसाइट पूर्वावलोकन</strong><label class="gx-preview-zoom">आकार <select data-visual-zoom aria-label="पूर्वावलोकनाचा आकार"><option value="0.6">60%</option><option value="0.75" selected>75%</option><option value="0.9">90%</option><option value="1">100%</option></select></label><button type="button" data-visual-mode aria-label="पूर्वावलोकन संपादन मोड" aria-pressed="true">✎ संपादन चालू</button></div><div class="gx-preview-selection"><span data-visual-selection role="status">बदलण्यासाठी फोटो किंवा मजकुरावर दाबा</span>'+(!restricted?'<button type="button" data-visual-visibility disabled>दाखवा / लपवा</button>':'')+'</div><div class="gx-preview-viewport" data-visual-viewport><iframe title="Website preview" data-visual-preview allow="microphone \'none\'; camera \'none\'; geolocation \'none\'"></iframe></div></section><section class="gx-visual-panel"><div class="gx-visual-caption"><span data-visual-label>बदलण्यासाठी विभाग निवडा</span><button type="button" data-visual-back>पानाचे पर्याय</button></div><div class="gx-visual-quick" data-visual-quick></div><iframe title="Section editor" data-visual-edit allow="microphone \'self\'; camera \'none\'; geolocation \'none\'"></iframe></section></div><p class="gx-visual-note">जतन केलेले बदल पूर्वावलोकनात दिसतात. मसुदे प्रकाशित होईपर्यंत नागरिकांना दिसणार नाहीत.</p></section>';
}
export function mountVisual(root){
 const host=root.querySelector('.gx-visual');if(!host)return;
 const {base,slug,restricted}=host.dataset,limited=restricted==='true',custom=JSON.parse(host.dataset.custom||'{}');
 const routeFor=p=>custom[p]?content('pages','edit='+encodeURIComponent(custom[p])):p.startsWith('pages/')?content('pages'):pageRoute(p);
 const preview=host.querySelector('[data-visual-preview]'),editor=host.querySelector('[data-visual-edit]'),select=host.querySelector('[data-visual-page]'),quick=host.querySelector('[data-visual-quick]'),label=host.querySelector('[data-visual-label]');
 const allowed=path=>isAllowedEditorPath(path,limited);
 let page=limited?'leaders':'home';select.value=page;
 const viewport=host.querySelector('[data-visual-viewport]'),zoom=host.querySelector('[data-visual-zoom]'),mode=host.querySelector('[data-visual-mode]'),selection=host.querySelector('[data-visual-selection]'),visibilityButton=host.querySelector('[data-visual-visibility]');
 const targets=new WeakMap(),sectionTargets=new WeakMap();
 let editing=true,activeNode=null,hoverNode=null,activeSection=null;
 const help='बदलण्यासाठी फोटो किंवा मजकुरावर दाबा';
 const clearHover=()=>{hoverNode?.classList.remove('gx-preview-hover');hoverNode=null;};
 const clearSelection=()=>{activeNode?.classList.remove('gx-preview-selected');activeNode=null;activeSection=null;selection.textContent=editing?help:'फक्त पाहा · मेनू व दुवे वापरा';if(visibilityButton)visibilityButton.disabled=true;clearHover();};
 const setZoom=()=>{const z=previewZoom(zoom.value);if(!z)return;viewport.style.setProperty('--preview-scale',String(z.scale));viewport.style.setProperty('--preview-size',z.size);};
 if(matchMedia('(max-width: 820px)').matches)zoom.value='1';
 zoom.onchange=setZoom;setZoom();
 mode.onclick=()=>{editing=!editing;mode.textContent=editing?'✎ संपादन चालू':'फक्त पाहा';mode.setAttribute('aria-pressed',String(editing));try{preview.contentDocument?.documentElement.classList.toggle('gx-preview-editing',editing);}catch{}clearSelection();};
 if(visibilityButton)visibilityButton.onclick=()=>{if(activeSection)open('visibility?page='+encodeURIComponent(activeSection.page)+'&section='+encodeURIComponent(activeSection.spec.id),activeSection.spec.label);};
 const guard=()=>{try{return editor.contentWindow?.gramosSaveGuard;}catch{return null;}};
 const mayLeave=async()=>!guard()||await guard().request();
 const saveState=host.querySelector('[data-visual-save-state]');
 const showState=s=>{if(!saveState)return;saveState.dataset.state=s.pending?'busy':s.failed?'error':s.dirty?'dirty':'clean';saveState.textContent=s.pending?'जतन / अपलोड सुरू…':s.failed?'जतन अयशस्वी':s.dirty?s.dirty+' बदल जतन करणे बाकी':'जतन बाकी नाही';};
 const showEditor=(path,name)=>{label.textContent=name;editor.src=base+'/'+path;showState({});if(matchMedia('(max-width: 820px)').matches)host.querySelector('.gx-visual-panel').scrollIntoView({block:'start',behavior:'auto'});};
 const open=async(path,name)=>{if(!allowed(path)||!await mayLeave())return false;showEditor(path,name);return true;};
 const controls=()=>{quick.replaceChildren();const choices=limited?[['मंत्री',content('leaders')],['पदाधिकारी',content('officials')],['बातम्या',content('news')],['फोटो',content('gallery')]]:[['पानाचे सर्व विभाग',routeFor(page)],['पानाचा मजकूर / सेटिंग्ज',page.startsWith('pages/')||['leaders','staff','facilities'].includes(page)?routeFor(page):settings(page==='beneficiaries'?'schemes':page,page==='home'?'headings':'')],['विभाग दाखवा / लपवा','visibility?page='+encodeURIComponent(page)],['अधिक घटक',content('page_elements','page='+encodeURIComponent(page)+'&from='+encodeURIComponent(page))]];
 if(!limited&&page==='home')choices.push(['मुख्यपृष्ठाचा क्रम',settings('home','order')],['मेनूची नावे',settings('home','navigation')]);
 for(const [name,path] of choices){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>open(path,name);quick.append(b);}if(!limited){const d=document.createElement('details');const summary=document.createElement('summary');summary.textContent='या पानातील प्रत्येक विभाग';d.append(summary);for(const spec of specsFor(page)){const r=document.createElement('div');r.className='gx-visibility-row';r.dataset.specId=spec.id;const edit=document.createElement('button');edit.type='button';edit.textContent=spec.label;edit.onclick=()=>open(spec.key==='body'&&custom[page]?routeFor(page):spec.path,spec.label);const visibility=document.createElement('button');visibility.type='button';visibility.textContent='दाखवा / लपवा';visibility.onclick=()=>open('visibility?page='+encodeURIComponent(page)+'&section='+encodeURIComponent(spec.id),spec.label);const state=document.createElement('small');state.dataset.specState='';state.textContent='तपासत आहे…';r.append(edit,visibility,state);d.append(r);}quick.append(d);}};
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
   const taskButton=task=>{const b=document.createElement('button');b.type='button';b.textContent=task.mr+(task.detail?' · '+task.detail:'');b.onclick=async()=>{if(await open(task.path,task.mr)){const target=pageForPath(task.path);if(Array.from(select.options).some(o=>o.value===target)){page=target;select.value=target;controls();refresh();}tasks.hidden=true;tasksButton.setAttribute('aria-expanded','false');}};return b;};for(const task of c.tasks)taskList.append(taskButton(task));if(c.optionalTasks.length){const d=document.createElement('details');d.className='gx-one-optional';const title=document.createElement('summary');title.textContent='ऐच्छिक रिकामी माहिती ('+c.optionalTasks.length+')';d.append(title);for(const task of c.optionalTasks)d.append(taskButton(task));taskList.append(d);}
  }catch{if(generation!==checkGeneration)return;count.textContent='!';progress.textContent='स्थिती तपासता आली नाही. पूर्वावलोकन पुन्हा उघडा.';const retry=document.createElement('button');retry.textContent='पुन्हा तपासा';retry.onclick=loadTasks;taskList.append(retry);}
 }
 let restoreScroll=0;
 const refresh=(keepPosition=false)=>{let path='/v/'+encodeURIComponent(slug)+(page==='home'?'':'/'+page)+'?preview=1&visual=1';
  try{restoreScroll=keepPosition===true?preview.contentWindow.scrollY:0;if(keepPosition){const u=new URL(preview.contentWindow.location.href);if(u.origin===location.origin&&u.pathname.startsWith('/v/'+encodeURIComponent(slug))){u.searchParams.set('preview','1');u.searchParams.set('visual','1');path=u.pathname+u.search+u.hash;}}}catch{restoreScroll=0;}preview.src=path;};
 const choose=async()=>{const next=select.value;if(!await mayLeave()){select.value=page;return;}clearSelection();page=next;select.value=page;controls();refresh();const path=routeFor(page);if(allowed(path))showEditor(path,'पानाचे पर्याय');else {editor.removeAttribute('src');label.textContent='बदलण्यासाठी विभाग निवडा';}};
 select.onchange=choose;host.querySelector('[data-visual-refresh]').onclick=()=>{refresh(true);loadTasks();};host.querySelector('[data-visual-back]').onclick=()=>{const path=routeFor(page);if(allowed(path))open(path,'पानाचे पर्याय');};
 function decorate(){
  let doc;try{doc=preview.contentDocument;if(!doc||doc.location.origin!==location.origin)return;}catch{return;}
  if(!doc.querySelector('.sv-site,.gp-public'))return;
  if(restoreScroll){doc.defaultView.scrollTo(0,restoreScroll);restoreScroll=0;}
  const parts=doc.location.pathname.split('/').filter(Boolean);
  const actual=parts[2]==='pages'&&parts[3]?'pages/'+decodeURIComponent(parts[3]):parts[2]||'home';
  if(actual!==page&&Array.from(select.options).some(o=>o.value===actual)){clearSelection();page=actual;select.value=actual;controls();const path=routeFor(page);if(allowed(path))open(path,'पानाचे पर्याय');else editor.removeAttribute('src');}
  if(activeNode&&(!activeNode.isConnected||activeNode.closest('[hidden]')))clearSelection();
  doc.documentElement.classList.toggle('gx-preview-editing',editing);
  if(!doc.getElementById('gx-visual-style')){
   const s=doc.createElement('style');s.id='gx-visual-style';s.textContent='.gx-preview-editing [data-gx-visual-marked]{cursor:pointer!important}.gx-preview-editing .gx-preview-hover{outline:2px dashed #2978d6!important;outline-offset:-2px!important}.gx-preview-editing .gx-preview-selected{outline:3px solid #1256bf!important;outline-offset:-3px!important}.gx-preview-editing [data-gx-visual-marked]:focus-visible{outline:3px solid #1256bf!important;outline-offset:-3px!important}';doc.head.append(s);
   const findTarget=element=>previewTarget(element,targets);
   const highlight=node=>{if(node===hoverNode)return;clearHover();if(editing&&node){hoverNode=node;node.classList.add('gx-preview-hover');}};
   const activate=async node=>{const target=targets.get(node);if(!target)return;if(activeNode===node&&editor.getAttribute('src')===base+'/'+target.path)return;if(!await open(target.path,target.name))return;clearSelection();activeNode=node;node.classList.add('gx-preview-selected');activeSection=previewSection(node,sectionTargets);selection.textContent='निवडले: '+target.name;if(visibilityButton)visibilityButton.disabled=!activeSection;};
   doc.addEventListener('pointermove',e=>highlight(editing?findTarget(e.target):null),{passive:true});
   doc.addEventListener('pointerleave',clearHover);
   doc.addEventListener('focusin',e=>highlight(editing?findTarget(e.target):null));
   doc.addEventListener('keydown',e=>{if(!editing||!['Enter',' '].includes(e.key)||e.target.tagName==='A')return;const node=findTarget(e.target);if(node===e.target){e.preventDefault();e.stopImmediatePropagation();activate(node);}},true);
   doc.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();},true);
   doc.addEventListener('click',e=>{
    const node=editing?findTarget(e.target):null;
    if(node){e.preventDefault();e.stopImmediatePropagation();activate(node);return;}
    const a=e.target.closest('a[href]');if(!a||a.target==='_blank'||e.defaultPrevented)return;const u=new URL(a.href,doc.location.href);const prefix='/v/'+encodeURIComponent(slug);if(u.origin!==doc.location.origin||!(u.pathname===prefix||u.pathname.startsWith(prefix+'/')))return;
    u.searchParams.set('preview','1');u.searchParams.set('visual','1');
    const state=guard()?.state();
    if(state?.dirty||state?.pending){e.preventDefault();e.stopImmediatePropagation();mayLeave().then(ok=>{if(ok)preview.src=u.pathname+u.search+u.hash;});return;}
    a.href=u.pathname+u.search+u.hash;
   },true);
  }
  // Register targets without injecting any controls into the site's layout.
  const mark=(node,name,path)=>{if(!allowed(path)||targets.has(node))return;targets.set(node,{name,path});node.dataset.gxVisualMarked='1';node.dataset.gxEditName=name;if(!node.matches('a,button,input,select,textarea,[tabindex]'))node.tabIndex=0;};
  const galleryTypes=['meetings','campaigns','development','cultural','press','videos'];
  // Record-level targets take priority; section definitions below are authoritative.
  doc.querySelectorAll('.sv-header').forEach(n=>mark(n,'लोगो व मेनू','branding'));
  doc.querySelectorAll('.sv-n-tabpanel:not([hidden]) .sv-n-section').forEach(n=>{const key=n.dataset.noticeType;mark(n,n.querySelector('h2')?.textContent||'सूचना',content('notices',key&&key!=='all'?'category='+key:''));});
  doc.querySelectorAll('.sv-gallery-group').forEach((n,i)=>{const type=n.dataset.galleryType||galleryTypes[i%6];mark(n,n.querySelector('h2')?.textContent||'फोटो',type==='videos'?content('videos'):content('gallery','category='+type));});
  doc.querySelectorAll('[data-person-kind][data-person-slug]').forEach(n=>{if(n.closest('[hidden]'))return;const k=n.dataset.personKind,slot=n.dataset.personSlug;if(!slot||!['leaders','officials'].includes(k))return;mark(n,'नाव / फोटो',content(k,'focus='+encodeURIComponent(slot)));});
  doc.querySelectorAll('[data-visual-photo-kind]').forEach(n=>{const k=n.dataset.visualPhotoKind,id=n.dataset.visualPhotoId,slot=n.dataset.visualPhotoSlot;if(!['banners','gallery'].includes(k))return;const path=id==='single'?settings('home','banner'):id?content(k,'edit='+encodeURIComponent(id)):slot?content(k,'template='+encodeURIComponent(slot)):content(k);mark(n,'फोटो बदला',path);});
  doc.querySelectorAll('.sv-gallery-group .sv-gallery-tile:not([data-record-id]):not([data-visual-photo-slot])').forEach(n=>{const k=n.closest('.sv-gallery-group')?.dataset.galleryType;if(k)mark(n,k==='videos'?'व्हिडिओ जोडा':'फोटो निवडा',k==='videos'?content('videos','new=1'):content('gallery','category='+encodeURIComponent(k)+'&new=1'));});
  doc.querySelectorAll('.sv-news-list-card:not([data-record-id])').forEach(n=>mark(n,'बातमी लिहा',content('news','new=1')));
  doc.querySelectorAll('.sv-p-card:not([data-record-id])').forEach(n=>{const cat=['ongoing','completed','upcoming','other'].find(k=>n.closest('.sv-p-'+k));if(cat)mark(n,'प्रकल्पाची माहिती भरा',content('projects','category='+(cat==='other'?'unclassified':cat)+'&new=1'));});
  doc.querySelectorAll('[data-visual-text]').forEach(n=>mark(n,'मजकूर बदला',settings('about')+'&focus='+encodeURIComponent(n.dataset.visualText)));
  doc.querySelectorAll('[data-reference-card]').forEach(n=>mark(n,'अधिक माहिती बदला',settings('about')+'&focus=duty-'+encodeURIComponent(n.dataset.referenceCard)));
  doc.querySelectorAll('[data-visual-village-fact]').forEach(n=>mark(n,'गावाची माहिती','settings'));
  doc.querySelectorAll('[data-record-kind][data-record-id]').forEach(n=>{
   if(n.closest('[hidden]'))return;
   const {recordKind:k,recordId:id,recordSlug:slot}=n.dataset;if(!k||!id&&!slot){if(['news','projects'].includes(k))mark(n,k==='news'?'बातमी लिहा':'प्रकल्पाची माहिती भरा',content(k,'new=1'));return;}
   const template=id?.startsWith('template-');const path=['about_facts','about_facilities','metrics','facilities'].includes(k)&&slot?content(k,'focus='+encodeURIComponent(slot)):template&&slot?content(k,'template='+encodeURIComponent(slot)):id?content(k,'edit='+encodeURIComponent(id)):content(k);
   mark(n,({gallery:'फोटो बदला',banners:'स्लाइड फोटो',news:'बातमी',projects:'प्रकल्प',leaders:'मंत्री नाव / फोटो',officials:'पदाधिकारी नाव / फोटो'}[k]||'ही नोंद बदला'),path);
  });
  doc.querySelectorAll('[data-visual-value-slot]').forEach(n=>{if(n.dataset.visualValueSlot&&!n.dataset.recordId)mark(n,'संख्या बदला',content('about_facilities','focus='+encodeURIComponent(n.dataset.visualValueSlot)));});
  const hidden=new Set((doc.querySelector('[data-gramos-visibility-edit]')?.dataset.gramosVisibilityEdit||'').split(' '));
  for(const spec of specsFor(actual))doc.querySelectorAll(spec.selector).forEach(n=>{
   if(n.closest('[hidden]'))return;mark(n,spec.label,spec.key==='body'&&custom[actual]?routeFor(actual):spec.path);
   if(!limited&&!sectionTargets.has(n))sectionTargets.set(n,{page:actual,spec});
  });
  for(const spec of specsFor(actual)){
   const row=[...quick.querySelectorAll('[data-spec-id]')].find(r=>r.dataset.specId===spec.id);if(!row)continue;
   const nodes=[...doc.querySelectorAll(spec.selector)],state=row.querySelector('[data-spec-state]');
   const visible=nodes.some(n=>!n.closest('[hidden]'));
   state.textContent=hidden.has(spec.key)?'सार्वजनिक पानावर लपवले आहे':visible?'पूर्वावलोकनात आहे':nodes.length?'दुसऱ्या टॅबमध्ये आहे':'या पानावर सध्या नाही';
   row.dataset.specStatus=hidden.has(spec.key)?'hidden':visible?'present':nodes.length?'tab':'absent';
  }
  const main=doc.querySelector('main');if(main&&page!=='home'&&!main.querySelector('[data-gx-visual-marked]'))mark(main,'या पानातील माहिती',routeFor(page));
 }
 let observer;preview.addEventListener('load',()=>{observer?.disconnect();clearSelection();try{const doc=preview.contentDocument;if(!doc?.body)return;observer=new MutationObserver(decorate);observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});decorate();}catch{}});
 // The embedded editor is the original authenticated admin. Only its own saved-state events refresh this preview.
 const listener=e=>{
  if(!host.isConnected){window.removeEventListener('message',listener);return;}
  if(e.origin!==location.origin||e.source!==editor.contentWindow)return;
  if(e.data==='gramos-visual-saved'){showState(guard()?.state()||{});refresh(true);loadTasks();}
  else if(e.data?.type==='gramos-save-state')showState(e.data);
 };
 window.addEventListener('message',listener);
 editor.addEventListener('load',()=>showState(guard()?.state()||{}));

 choose();loadTasks();
}
export function embeddedEditor(){
 try{if(window.parent!==window&&window.frameElement?.hasAttribute('data-visual-edit')){document.documentElement.classList.add('gx-embedded-editor');return true;}}catch{}return false;
}
