import assert from 'node:assert/strict';
import {movePosition,photoRequired,photoTypes} from '../apps/admin/src/simple-sections.js';
assert.deepEqual(movePosition([{id:'a',sort_order:0},{id:'b',sort_order:1},{id:'c',sort_order:2}],'c',1),[{id:'c',sort_order:0},{id:'a',sort_order:1},{id:'b',sort_order:2}]);
assert.throws(()=>movePosition([{id:'a'}],'a',2),/Invalid/);
assert.equal(photoRequired('banners'),true);
assert.equal(photoTypes('about_facts'),false);
assert.equal(photoTypes('about_sections'),false);
const id='11111111-1111-1111-1111-111111111111';
const v={id,slug:'test',name_mr:'गाव',status:'published',site_settings:{}};
const records=[
 {id:'f',village_id:id,kind:'about_facts',slug:'male-population',title_mr:'पुरुष लोकसंख्या',title_en:'Male population',status:'published',sort_order:0,details:{group:'population',value:'42',other:'keep'},updated_at:'old',deleted_at:null},
 {id:'b1',village_id:id,kind:'banners',slug:'banner-slot-1',title_mr:'बॅनर 1',image_url:'https://example.test/photo.jpg',status:'published',sort_order:0,details:{},updated_at:'old',deleted_at:null},
 {id:'b2',village_id:id,kind:'banners',slug:'banner-slot-2',title_mr:'बॅनर 2',image_url:'',status:'published',sort_order:1,details:{},updated_at:'old',deleted_at:null},
];
let writes=0;
const mock={from(table){const q={filters:[],payload:null,method:'read',select(){return this},eq(k,val){this.filters.push(r=>r[k]===val);return this},in(k,val){this.filters.push(r=>val.includes(r[k]));return this},is(k,val){this.filters.push(r=>(r[k]??null)===val);return this},order(){return this},maybeSingle(){this.single=true;return this},insert(payload){this.method='insert';this.payload=payload;return this},update(payload){this.method='update';this.payload=payload;return this},then(ok,err){let data=table==='villages'?[v]:table==='content_items'?records.filter(x=>this.filters.every(f=>f(x))):[];
if(this.method==='insert'){data=[{id:'new-'+writes,...this.payload}];records.push(...data);writes++;}
if(this.method==='update'){data.forEach(r=>Object.assign(r,this.payload));writes+=data.length;}
return Promise.resolve({data:this.single?data[0]||null:data,error:null}).then(ok,err);}};return q;}};
const toast={classList:{add(){}},textContent:''};
globalThis.location={origin:'https://admin.example.test',pathname:'/admin/villages/'+id+'/content/about_facts',search:''};
globalThis.document={title:'',getElementById:()=>toast};
globalThis.window={GRAMOS_CONFIG:{supabaseUrl:'https://mock.supabase.co',supabaseAnonKey:'mock'},supabase:{createClient:()=>mock}};
globalThis.FormData=class{constructor(form){this.fields=form.fields||{}}get(k){return this.fields[k]??null}has(k){return Object.hasOwn(this.fields,k)}};
const {renderAdmin,submitAdminForm,adminAction}=await import('../apps/admin/src/admin.js');
const base=['admin','villages',id],role={admin:false,ids:[id],editorIds:[id]},user={id:'user'},limited={admin:false,ids:[id],editorIds:[],contentEditorIds:[id]};
const allKinds=['page_elements','service_steps','service_forms','service_links','about_facts','committee_groups','committees','about_facilities','duties','about_blocks','about_sections','banners','gallery','notices','beneficiary_lists','services','videos','news','projects','metrics','schemes','leaders','officials','facilities','pages'];
for(const kind of allKinds){
 const html=await renderAdmin([...base,'content',kind],'mr',role,user);
 if(['leaders','officials'].includes(kind))assert.match(html,/leadershipForm/);
 else {assert.match(html,/gx-simple-section/);assert.doesNotMatch(html,/\+ Add new/);}
}
assert.equal(writes,0,'visiting sections cannot create rows');
let html=await renderAdmin([...base,'content','about_facts'],'mr',role,user);
assert.match(html,/simpleValueForm/);assert.match(html,/पुरुष लोकसंख्या/);assert.match(html,/value="42"/);assert.doesNotMatch(html,/type="file"/);
assert.match(html,/name="slot" value="total-population"/);
const form={dataset:{form:'simpleValueForm',id,kind:'about_facts',edit:'f'},fields:{slot:'male-population',version:'old',value:'51'}};
await submitAdminForm(form,[...base,'content','about_facts'],role,()=>{},()=>{});
assert.equal(records[0].details.value,'51');assert.equal(records[0].details.other,'keep');
await assert.rejects(submitAdminForm(form,[...base,'content','about_facts'],limited,()=>{},()=>{}),/cannot edit|Access denied/);
await submitAdminForm({dataset:{form:'simpleValueForm',id,kind:'about_facts',edit:''},fields:{slot:'total-population',value:'100'}},[...base,'content','about_facts'],role,()=>{},()=>{});
assert.equal(records.find(r=>r.slug==='total-population').details.value,'100');
await assert.rejects(submitAdminForm({dataset:{form:'simpleValueForm',id,kind:'about_facts',edit:''},fields:{slot:'total-population',value:'100'}},[...base,'content','about_facts'],role,()=>{},()=>{}),/already exists/);
html=await renderAdmin([...base,'content','banners'],'mr',role,user);
assert.match(html,/⚠ फोटो नाही/);assert.match(html,/simple-order/);assert.match(html,/banner-slot-3/);
location.search='?category=development';html=await renderAdmin([...base,'content','gallery'],'mr',limited,user);assert.match(html,/gallery-development-1/);
location.search='?new=1&category=development';html=await renderAdmin([...base,'content','gallery'],'mr',limited,user);assert.match(html,/value="फोटो 1"/);assert.match(html,/data-image-input/);
location.search='?template=total-population';html=await renderAdmin([...base,'content','about_facts'],'mr',role,user);assert.doesNotMatch(html,/data-image-input/);
location.search='';
await assert.rejects(submitAdminForm({id:'contentForm',dataset:{id,kind:'banners',saveMode:'publish'},fields:{title_mr:'बॅनर'}},[...base,'content','banners'],role,()=>{},()=>{}),/फोटो/);
await adminAction({dataset:{action:'simple-order',id:'b2'},closest:()=>({querySelector:()=>({value:'1'})})},[...base,'content','banners'],role,()=>{},()=>{});
assert.equal(records.find(r=>r.id==='b2').sort_order,0);assert.equal(records.find(r=>r.id==='b1').sort_order,1);
await assert.rejects(adminAction({dataset:{action:'simple-order',id:'b2'}},[...base,'content','banners'],limited,()=>{},()=>{}),/Access denied|read-only/);
clearTimeout(window.__toastTimer);
console.log('PASS: 25 content types, predefined inputs, photo slots, guarded publication, records preserved, ordering, restricted role');
