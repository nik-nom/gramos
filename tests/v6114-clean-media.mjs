import assert from 'node:assert/strict';
const id='11111111-1111-1111-1111-111111111111';
let village={id,slug:'test-village',name_mr:'परीक्षण',status:'published',site_settings:{}},records=[];
globalThis.location={origin:'https://example.test',pathname:'/v/test-village',hostname:'example.test',search:''};
globalThis.document={title:'',querySelector:()=>null};
globalThis.window={GRAMOS_CONFIG:{supabaseUrl:'https://mock.supabase.co',supabaseAnonKey:'mock-key'},supabase:{createClient:()=>({from(table){return {single:false,select(){return this},eq(){return this},is(){return this},order(){return this},maybeSingle(){this.single=true;return this},then(ok,err){return Promise.resolve({data:table==='villages'?(this.single?village:[village]):table==='content_items'?records:[],error:null}).then(ok,err)}}}})}};
globalThis.fetch=async url=>({ok:true,json:async()=>String(url).includes('/villages?')?[village]:records});
const {renderPublic}=await import('../apps/public/src/public.js');
const {renderPublic:preview}=await import('../apps/admin/src/public.js');
const photo=/\/assets\/placeholders\/(?:photo|portrait)\.svg/;
const sample=/\/assets\/reference-demo\/(?!reference-logo)/;
const route=p=>['v',village.slug,...(p==='home'?[]:p.split('/'))];
for(const page of ['home','about','projects','news','gallery','leaders','staff','services','schemes','beneficiaries','notices','contact','facilities']){
 location.search='';
 const html=await renderPublic(route(page),'mr',{});
 assert.doesNotMatch(html,photo,page);
 assert.doesNotMatch(html,sample,page);
 if(page==='projects')assert.match(html,/कोणतेही पूर्ण प्रकल्प उपलब्ध नाहीत/);
 if(page==='home')assert.doesNotMatch(html,/class="sv-(news|project)-card"/);
}
for(const page of ['home','about','projects','news','gallery','leaders','staff']){
 location.search='?preview=1&visual=1';
 const html=await preview(route(page),'mr',{editorIds:[id]});
 assert(photo.test(html)||sample.test(html),page+' visual editing has slots');
}
location.search='';
const item=(kind,slug,details={},image_url='')=>({kind,slug,id:'id-'+slug,title_mr:'ACTUAL_'+slug,details,image_url,status:'published'});
records=[item('projects','without-photo',{project_status:'completed'}),item('projects','real',{project_status:'ongoing'},'https://example.test/real.jpg'),item('projects','legacy',{},'/assets/placeholders/photo.svg'),item('news','text-only'),item('officials','official-1'),item('gallery','real-photo',{gallery_type:'development'},'https://example.test/gallery.jpg'),item('gallery','sample',{gallery_type:'development'},'/assets/reference-demo/gallery-photo.webp'),item('page_elements','empty-extra',{page_target:'home',element:'image'})];
for(const page of ['home','projects','news','about','staff','gallery']){
 const html=await renderPublic(route(page),'mr',{});
 assert.doesNotMatch(html,photo,page);assert.doesNotMatch(html,sample,page);
 if(page==='projects'){assert.match(html,/ACTUAL_without-photo/);assert.match(html,/ACTUAL_legacy/);assert.match(html,/https:\/\/example.test\/real.jpg/);}
 if(page==='gallery'){assert.match(html,/https:\/\/example.test\/gallery.jpg/);assert.doesNotMatch(html,/ACTUAL_sample/);}
 if(page==='news')assert.match(html,/ACTUAL_text-only/);
}
village={...village,site_settings:{empty_media:{projects:true},section_visibility:{'projects:completed':'show'}}};
assert.match(await renderPublic(route('projects'),'mr',{}),photo);
assert.doesNotMatch(await renderPublic(route('news'),'mr',{}),photo);
village.site_settings.empty_media.projects=false;
assert.doesNotMatch(await renderPublic(route('projects'),'mr',{}),photo);
console.log('PASS: 13 public pages without empty photo cards, 7 visual previews with editable slots, uploaded photos and text-only records preserved, legacy sample paths excluded, independent opt-in');
