import assert from 'node:assert/strict';
import {buildChecklist,fixedPositions,loadChecklistRows,personCheck,renderChecklist,savedPhoto} from '../apps/admin/src/admin-checklist.js';
const village={id:'village-a',slug:'test',status:'published',name_mr:'गाव',address_mr:'पत्ता',phone:'1234567890',hero_image_url:'https://example.org/banner.jpg'};
const photo='https://example.org/photo.jpg';
const record=(props={})=>({id:'r',kind:'gallery',slug:'one',title_mr:'फोटो',image_url:photo,status:'published',...props});
const staff=fixedPositions.map(p=>record({...p,id:p.slug,title_mr:'नाव'}));
const rows=[...staff,record()];
assert.equal(savedPhoto('/assets/reference-demo/hero-tree.webp'),false);
assert.equal(savedPhoto('https://example.org/assets/placeholders/portrait.svg'),false);
assert.equal(savedPhoto('javascript:alert(1)'),false);
assert.equal(savedPhoto('//evil.example/path'),false);
assert.equal(savedPhoto(photo),true);
const full=buildChecklist(village,village,rows,'en');
assert.equal(full.complete,full.total);
assert.equal(full.total,14);
assert.equal(full.optional.find(r=>r.key==='news').state,'optional');
const empty=buildChecklist({id:village.id},{id:village.id},[],'en');
assert.equal(empty.complete,0);
assert.equal(empty.attention,14);
assert.equal(personCheck([record({...staff[0],status:'draft'})],fixedPositions[0]).state,'draft');
assert.equal(personCheck([record({...staff[0],deleted_at:'2026-01-01'})],fixedPositions[0]).reason,'removed');
assert.equal(personCheck([staff[0],{...staff[0],id:'different'}],fixedPositions[0]).reason,'duplicate');
assert.equal(personCheck([{...staff[0],image_url:'/assets/reference-demo/photo.webp'}],fixedPositions[0]).state,'partial');
const incomplete=buildChecklist({...village,phone:''},village,[...staff.slice(1),record({status:'draft'}),record({id:'bad',image_url:''}),record({id:'notice',kind:'notices',title_mr:'',status:'draft'})],'en');
assert.equal(incomplete.groups.find(g=>g.key==='contact').state,'draft');
assert.equal(incomplete.groups.find(g=>g.key==='gallery').state,'draft');
assert.equal(incomplete.groups.find(g=>g.key==='leaders').items[0].state,'missing');
assert.equal(incomplete.optional.find(g=>g.key==='gallery-records').missing.length,1);
assert.equal(incomplete.optional.find(g=>g.key==='notices').missing.length,1);
const html=renderChecklist(village,village,rows,'en');
assert.match(html,/100%/);assert.match(html,/All required content is complete/);
const absent=renderChecklist({...village,phone:''},village,[],'en');
assert.match(absent,/things need attention/);assert.match(absent,/content\/leaders\?focus=chief-minister/);assert.match(absent,/Phone number/);
assert.match(renderChecklist(village,village,null,'en'),/Unable to check content/);
assert.doesNotMatch(renderChecklist(village,village,null,'en'),/0%/);
const evil=renderChecklist(village,village,[...rows,record({id:'evil',kind:'notices',title_mr:'',title_en:'<img src=x onerror=alert(1)>'})],'en');
assert.doesNotMatch(evil,/<img src=x/);assert.match(evil,/&lt;img/);

const many=Array.from({length:421},(_,i)=>record({id:String(i),slug:String(i)}));const filters=[];
const db={from(table){assert.equal(table,'content_items');return {select(){return this},eq(k,v){filters.push([k,v]);return this},in(){return this},order(k){assert.equal(k,'id');return this},range(start,end){return Promise.resolve({data:many.slice(start,end+1),count:many.length,error:null})}}}};
assert.equal((await loadChecklistRows(db,village.id)).length,421);assert.deepEqual(filters,[['village_id',village.id],['village_id',village.id],['village_id',village.id]]);
const badDb={from(){return{select(){return this},eq(){return this},in(){return this},order(){return this},range(){return Promise.resolve({data:[],count:1})}}}};
await assert.rejects(loadChecklistRows(badDb,village.id),/changed/);

// Test the actual admin route and fixed editor against a local mock, not production Supabase.
globalThis.location={origin:'https://admin.example.test',pathname:'/admin/villages/village-a/overview',search:''};
globalThis.document={title:''};
let stored=rows, failChecklist=false;const reqs=[];
const mock={from(table){
 const q={params:{},count:false,head:false,ranges:null,
 select(_fields,opts){this.count=!!opts?.count;this.head=!!opts?.head;return this},
 eq(k,v){this.params[k]=v;return this},in(k,v){this.params[k]=v;return this},is(){return this},
 order(){return this},limit(){return this},maybeSingle(){this.single=true;return this},range(a,b){this.ranges=[a,b];return this},
 then(resolve,reject){
  reqs.push([table,this.params]);
  let result;
  if(table==='villages')result={data:village};
  else if(table==='village_site_drafts')result={data:null};
  else if(table==='content_items'){
   let data=stored.filter(r=>!this.params.kind|| (Array.isArray(this.params.kind)?this.params.kind.includes(r.kind):r.kind===this.params.kind));
   if(this.params.status)data=data.filter(r=>r.status===this.params.status);
   const count=data.length;
   if(this.ranges&&failChecklist)result={data:null,error:{message:'offline'}};
   else result={data:this.head?null:this.ranges?data.slice(this.ranges[0],this.ranges[1]+1):data,count,error:null};
  }else result={data:[]};
  return Promise.resolve(result).then(resolve,reject);
 }};return q;
}};
globalThis.window={GRAMOS_CONFIG:{supabaseUrl:'https://mock.supabase.co',supabaseAnonKey:'public-test-key'},supabase:{createClient:()=>mock}};
const {renderAdmin}=await import('../apps/admin/src/admin.js');
const role={admin:false,ids:[village.id],editorIds:[village.id]},user={email:'test@example.test'};
const overview=await renderAdmin(['admin','villages',village.id,'overview'],'en',role,user);
assert.match(overview,/Website checklist/);assert.match(overview,/100%/);
assert.match(overview,/More content/);assert.match(overview,/Publishing & website settings/);
failChecklist=true;
assert.match(await renderAdmin(['admin','villages',village.id,'overview'],'en',role,user),/Unable to check content/);
failChecklist=false;
const reviewer=await renderAdmin(['admin','villages',village.id,'overview'],'en',{admin:false,ids:[village.id],editorIds:[]},user);
assert.doesNotMatch(reviewer,/Website checklist/);assert.match(reviewer,/read-only complaint reviewer/);
location.search='?focus=chief-minister';
stored=rows.filter(r=>r.slug!=='chief-minister');
const leaders=await renderAdmin(['admin','villages',village.id,'content','leaders'],'en',role,user);
assert.match(leaders,/id="chief-minister" class="gx-leader-card gx-check-focus"/);
assert.match(leaders,/Name missing · Photo missing/);
assert.match(leaders,/type="hidden" name="chief-minister-en"/);
stored=[...stored,{...staff[0],deleted_at:'2026-01-01'}];
const archived=await renderAdmin(['admin','villages',village.id,'content','leaders'],'en',role,user);
assert.match(archived,/Restore record/);
assert.doesNotMatch(archived,/name="chief-minister-mr"/);
console.log('PASS: checklist states, sample exclusion, drafts, pagination, failed read, escaping, actual overview/editor routes and reviewer protection');
