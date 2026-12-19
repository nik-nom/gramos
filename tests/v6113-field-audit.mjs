import assert from 'node:assert/strict';
const id='11111111-1111-1111-1111-111111111111';
const village={id,slug:'audit-village',name_mr:'गाव',status:'published',site_settings:{
 beneficiaries_page_title_mr:'AUDIT_BENEFICIARY_TITLE',beneficiaries_page_intro_mr:'AUDIT_BENEFICIARY_INTRO',
 gallery_empty_mr:'AUDIT_GALLERY_EMPTY',contact_social_heading_mr:'AUDIT_SOCIAL_HEADING',contact_tab_social_mr:'AUDIT_SOCIAL_TAB',
 about_information_heading_mr:'AUDIT_FACT_HEADING',about_representatives_heading_mr:'AUDIT_OFFICIAL_HEADING'
}};
globalThis.location={origin:'https://audit.example',pathname:'/v/audit-village',hostname:'audit.example',search:''};
globalThis.document={title:'',querySelector:()=>null};
globalThis.window={GRAMOS_CONFIG:{supabaseUrl:'https://mock.supabase.co',supabaseAnonKey:'mock-key'},supabase:{createClient:()=>({from(table){return {single:false,select(){return this},eq(){return this},is(){return this},order(){return this},maybeSingle(){this.single=true;return this},then(ok,err){return Promise.resolve({data:table==='villages'?(this.single?village:[village]):table==='content_items'?records:[],error:null}).then(ok,err)}}}})}};
const {visualWorkspace}=await import('../apps/admin/src/visual-editor.js');
const row=(kind,slug,details={},extra={})=>({id:'id-'+slug,kind,slug,title_mr:'TITLE_'+slug,status:'published',details,...extra});
const records=[
 row('about_facts','total-population',{group:'population',value_mr:0}),
 row('about_facilities','population',{value:0}),
 row('metrics','population',{value_mr:'AUDIT_METRIC',value:'OLD'}),
 row('facilities','legacy',{value:0}),
 row('pages','one',{}, {body_mr:'AUDIT_PAGE_ONE'}),
 row('pages','two',{}, {body_mr:'AUDIT_PAGE_TWO'}),
 row('page_elements','element-one',{page_target:'pages/one',element:'text'},{body_mr:'AUDIT_ELEMENT_ONE'}),
 row('page_elements','element-two',{page_target:'pages/two',element:'text'},{body_mr:'AUDIT_ELEMENT_TWO'}),
 row('page_elements','legacy-element',{page_target:'pages',element:'text'},{body_mr:'AUDIT_SHARED_ELEMENT'}),
 row('leaders','cm',{}, {subtitle_mr:'AUDIT_LEADER_TITLE'}),
 row('news','n',{}, {body_mr:'AUDIT_NEWS'}),
 row('projects','p',{project_status:'ongoing',project_year:2026})
];
const full=visualWorkspace(village,[],false),limited=visualWorkspace(village,[],true);
assert.match(full,/data-visual-exit href="\/admin\/villages\/[^"]+\/overview"/);
assert.match(limited,/data-visual-exit href="\/admin"/);
assert.doesNotMatch(limited,/मुख्य सेटिंग्ज/);
for(const app of ['admin','public']){
 const path='../apps/'+app+'/src/';
 const {renderAboutPage}=await import(path+'about.js');
 const {renderGalleryPage}=await import(path+'gallery.js');
 const {renderContactPage}=await import(path+'contact.js');
 const {renderYojanaBeneficiariesPage}=await import(path+'schemes.js');
 const {renderShamvadiHomepage}=await import(path+'homepage.js');
 const {renderPageElements,validPageTarget}=await import(path+'page-elements.js');
 const {specsFor,hasSectionContent}=await import(path+'section-visibility.js');
 const about=renderAboutPage(village,records,'mr');assert.match(about,/AUDIT_FACT_HEADING/);assert.match(about,/AUDIT_OFFICIAL_HEADING/);assert.match(about,/TITLE_total-population :<\/span> 0/);
 assert.match(about,/<strong class="">0<\/strong>/);
 const beneficiary=renderYojanaBeneficiariesPage(village,records,'mr');assert.match(beneficiary,/AUDIT_BENEFICIARY_TITLE/);assert.match(beneficiary,/AUDIT_BENEFICIARY_INTRO/);
 const contact=renderContactPage(village,'mr');assert.match(contact,/AUDIT_SOCIAL_HEADING/);assert.match(contact,/AUDIT_SOCIAL_TAB/);
 assert.match(renderGalleryPage(village,[],'mr'),/AUDIT_GALLERY_EMPTY/);
 const home=renderShamvadiHomepage(village,records,'mr',true);assert.match(home,/AUDIT_METRIC/);assert.doesNotMatch(home,/<span>OLD<\/span>/);
 assert.match(renderShamvadiHomepage(village,[],'mr',true),/sv-site/);
 const els=renderPageElements(records,'pages/one','mr');assert.match(els,/AUDIT_ELEMENT_ONE/);assert.match(els,/AUDIT_SHARED_ELEMENT/);assert.doesNotMatch(els,/AUDIT_ELEMENT_TWO/);
 assert(validPageTarget('pages/one'));assert(!validPageTarget('pages/../bad'));assert(!validPageTarget('pages/x<script>'));
 assert(hasSectionContent(village,records,specsFor('pages/one').find(x=>x.key==='elements'),'pages/one'));
 console.log('PASS:',app,'real renderings for settings, zero values, empty homepage, and custom page isolation');
}
// Actual public route with scoped mock REST rows.
globalThis.fetch=async url=>{const u=new URL(url);const data=u.pathname.endsWith('/villages')?[village]:records.filter(r=>!u.searchParams.has('kind')||u.searchParams.get('kind').slice(4,-1).split(',').includes(r.kind));return {ok:true,json:async()=>data}};
const {renderPublic}=await import('../apps/public/src/public.js');
for(const page of ['home','about','services','schemes','beneficiaries','projects','news','notices','gallery','contact','leaders','staff','facilities','pages/one','pages/two']){
 const html=await renderPublic(['v',village.slug,...(page==='home'?[]:page.split('/'))],'mr',{});
 assert.match(html,/sv-site/,page);
 if(page==='facilities')assert.match(html,/gp-facility-value">0/);
 if(page==='pages/one'){assert.match(html,/AUDIT_PAGE_ONE/);assert.match(html,/AUDIT_ELEMENT_ONE/);assert.doesNotMatch(html,/AUDIT_ELEMENT_TWO/);}
 if(page==='pages/two'){assert.match(html,/AUDIT_ELEMENT_TWO/);assert.doesNotMatch(html,/AUDIT_ELEMENT_ONE/);}
}
console.log('PASS: all 15 public route fixtures through real route and page-scoped data loading');
const {renderPublic:renderPreview}=await import('../apps/admin/src/public.js');
for(const page of ['home','about','services','schemes','beneficiaries','projects','news','notices','gallery','contact','leaders','staff','facilities','pages/one','pages/two']){
 location.search='?preview=1&visual=1';
 const html=await renderPreview(['v',village.slug,...(page==='home'?[]:page.split('/'))],'mr',{editorIds:[id]});
 assert.match(html,/sv-site/,page);
 if(page==='pages/one'){assert.match(html,/AUDIT_ELEMENT_ONE/);assert.doesNotMatch(html,/AUDIT_ELEMENT_TWO/);}
}
console.log('PASS: same 15 routes through authenticated mock admin preview');
