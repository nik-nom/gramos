import assert from 'node:assert/strict';
import {renderGalleryPage as publicGallery} from '../apps/public/src/gallery.js';
import {renderGalleryPage as adminGallery} from '../apps/admin/src/gallery.js';
import {peopleCards as publicPeople} from '../apps/public/src/homepage.js';
import {peopleCards as adminPeople} from '../apps/admin/src/homepage.js';
import {renderProjectsPage} from '../apps/public/src/projects.js';
import {renderNewsPage} from '../apps/public/src/news.js';
import {buildChecklist} from '../apps/admin/src/admin-checklist.js';
globalThis.location={origin:'https://admin.example.test',pathname:'/admin/villages/village-a/visual',search:''};
globalThis.document={title:''};
const v={id:'village-a',slug:'test-village',status:'published',name_mr:'गाव',site_settings:{}};
const gallery={id:'g',kind:'gallery',slug:'one',title_mr:'फोटो',image_url:'https://example.test/photo.jpg',status:'published',details:{gallery_type:'development'}};
const hidden={...v,site_settings:{empty_media:{gallery_development:false,gallery_meetings:false,officials:false,leaders:false,news:false,projects:false}}};
for(const render of [publicGallery,adminGallery]){
 assert.match(render(v,[],'mr'),/data-gallery-type="development"/);
 assert.doesNotMatch(render(hidden,[],'mr'),/data-gallery-type="development"/);
 assert.doesNotMatch(render(hidden,[],'mr'),/data-gallery-type="meetings"/);
 assert.match(render(hidden,[gallery],'mr'),/https:\/\/example.test\/photo.jpg/);
}
for(const render of [publicPeople,adminPeople]){
 assert.match(render(v,[],'leaders','mr'),/मुख्यमंत्री/);
 assert.doesNotMatch(render(hidden,[],'officials','mr'),/portrait/);
 assert.match(render(hidden,[{kind:'officials',slug:'official-1',title_mr:'नाव',image_url:'',status:'published'}],'officials','mr'),/नाव/);
 assert.doesNotMatch(render(hidden,[{kind:'officials',slug:'official-1',title_mr:'नाव',image_url:'',status:'published'}],'officials','mr'),/portrait/);
}
assert.match(renderProjectsPage(v,[],'mr'),/placeholders\/photo/);assert.doesNotMatch(renderProjectsPage(hidden,[],'mr'),/placeholders\/photo/);
assert.match(renderNewsPage(v,[],'mr'),/placeholders\/photo/);assert.doesNotMatch(renderNewsPage(hidden,[],'mr'),/placeholders\/photo/);
assert.equal(buildChecklist(hidden,hidden,[]).groups.find(g=>g.key==='leaders').state,'optional');
const queries=[];
const records=[gallery,{id:'custom',kind:'pages',slug:'custom-page',title_mr:'नवीन पान',status:'published'}];
const mock={from(table){const q={filters:{},select(){return this},eq(k,val){this.filters[k]=val;return this},is(){return this},in(k,val){this.filters[k]=val;return this},order(){return this},maybeSingle(){this.single=true;return this},then(ok,err){queries.push(table);let data=table==='villages'?hidden:table==='village_site_drafts'?null:table==='content_items'?records.filter(x=>!this.filters.kind||x.kind===this.filters.kind):[];return Promise.resolve({data,error:null}).then(ok,err);}};return q;}};
globalThis.window={GRAMOS_CONFIG:{supabaseUrl:'https://mock.supabase.co',supabaseAnonKey:'mock-key'},supabase:{createClient:()=>mock}};
const {renderAdmin,submitAdminForm}=await import('../apps/admin/src/admin.js');
const user={id:'u',email:'user@example.test'},base=['admin','villages',v.id];
const full={admin:false,ids:[v.id],editorIds:[v.id]},limited={admin:false,ids:[v.id],editorIds:[],contentEditorIds:[v.id]},reviewer={admin:false,ids:[v.id],editorIds:[]};
const admin=await renderAdmin([...base,'visual'],'mr',full,user);
assert.match(admin,/data-visual-preview/);assert.match(admin,/data-visual-edit/);assert.match(admin,/pages\/custom-page/);assert.match(admin,/main-settings/);
const scoped=await renderAdmin([...base,'visual'],'mr',limited,user);
assert.match(scoped,/data-restricted="true"/);assert.doesNotMatch(scoped,/pages\/custom-page|main-settings|value="services"/);
assert.match(await renderAdmin([...base,'settings'],'mr',limited,user),/आपले काम निवडा/);
assert.match(await renderAdmin([...base,'content','leaders'],'mr',limited,user),/data-form="limitedPeopleForm"/);
assert.doesNotMatch(await renderAdmin([...base,'content','leaders'],'mr',limited,user),/name="subtitle_mr"|name="status"/);
assert.match(await renderAdmin([...base,'visual'],'mr',reviewer,user),/read-only complaint reviewer/);
assert.match(await renderAdmin([...base,'placeholders'],'mr',full,user),/placeholderSettingsForm/);
assert.match(await renderAdmin([...base,'main-settings'],'mr',full,user),/मुख्य सेटिंग्ज/);
await assert.rejects(submitAdminForm({id:'settingsForm',dataset:{id:v.id}},[...base,'settings'],limited,()=>{},()=>{}),/cannot edit/);
await assert.rejects(submitAdminForm({id:'contentForm',dataset:{id:v.id,kind:'services'}},[...base,'content','services'],limited,()=>{},()=>{}),/cannot edit/);
console.log('PASS: original and hidden gallery, real photos, public and admin people, news, projects, optional checklist, all visual roles, direct URL and form guards (mock data)');
