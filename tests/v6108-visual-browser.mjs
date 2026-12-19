import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {getDemo} from '../apps/admin/src/demo.js';
const root=resolve('apps/admin');
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.html':'text/html','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
 let path=new URL(req.url,'http://localhost').pathname;
 if(path.startsWith('/admin')||path.startsWith('/v/')||path==='/')path='/index.html';
 const file=resolve(root,'.'+path);if(!file.startsWith(root+'/')){res.writeHead(403).end();return;}
 try{const data=await readFile(file);res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');res.end(data);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const id='12345678-1234-1234-1234-123456789abc';
const demo=getDemo();
const village={...demo.village,id,slug:'test-village',site_settings:{...demo.village.site_settings,empty_media:{gallery_development:false,gallery_campaigns:false}}};
const items=demo.items.filter(x=>x.kind!=='gallery').map((x,i)=>({...x,id:'mock-'+i,village_id:id,updated_at:'2026-01-01T00:00:00Z',deleted_at:null}));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 for(const principal of ['editor','content_editor']){
  const context=await browser.newContext({viewport:{width:1440,height:940}});
  await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await context.addInitScript(({village,items,id,principal})=>{
   const tables={villages:[village],content_items:items,village_members:[{village_id:id,user_id:'u1',role:principal}],platform_admins:[],village_site_drafts:[],village_domains:[]};
   class Query{
    constructor(t){this.table=t;this.rows=[...(tables[t]||[])];this.single=false;}
    select(){return this;}eq(k,v){this.rows=this.rows.filter(x=>x[k]===v);return this;}in(k,v){this.rows=this.rows.filter(x=>v.includes(x[k]));return this;}is(k,v){this.rows=this.rows.filter(x=>(x[k]??null)===v);return this;}not(k,op,v){this.rows=this.rows.filter(x=>(x[k]??null)!==v);return this;}order(){return this;}limit(){return this;}range(start,end){this.rows=this.rows.slice(start,end+1);return this;}maybeSingle(){this.single=true;return this;}then(ok,err){return Promise.resolve({data:this.single?this.rows[0]||null:this.rows,error:null,count:this.rows.length}).then(ok,err);}
   }
   window.GRAMOS_CONFIG={supabaseUrl:'https://mock.supabase.co',supabaseAnonKey:'mock-publishable-key'};
   window.supabase={createClient:()=>({from:t=>new Query(t),auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}},error:null})}})};
  },{village,items,id,principal});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/admin/villages/'+id+'/visual');
  await page.locator('.gx-visual').waitFor({timeout:15000});
  const preview=page.frameLocator('[data-visual-preview]');
  const editor=page.frameLocator('[data-visual-edit]');
  await preview.locator('.sv-site').waitFor();
  await preview.locator('[data-gx-visual-marked]').first().waitFor();
  assert.equal(await preview.locator('.gx-visual-marker,.gx-visual-visibility').count(),0);
  if(principal==='editor'){
   await preview.locator('.sv-welcome h1').click();
   await editor.locator('#homeForm').waitFor();
   const frame=page.locator('[data-visual-preview]');
   const zoom=page.locator('[data-visual-zoom]');
   assert.equal(await zoom.inputValue(),'0.75');
   const viewport=page.locator('[data-visual-viewport]');
   const sizes=await frame.evaluate(f=>({inner:f.contentWindow.innerWidth,shown:f.getBoundingClientRect().width}));
   assert.ok(sizes.inner/sizes.shown>1.3);
   await zoom.selectOption('0.6');assert.ok(await frame.evaluate(f=>f.contentWindow.innerWidth/f.getBoundingClientRect().width>1.6));
   await zoom.selectOption('0.75');
   const galleryPhoto=preview.locator('#svGallery .sv-slide.active img');
   await galleryPhoto.click();
   assert.match(await frame.getAttribute('src'),/preview=1/);
   assert.match(await page.locator('[data-visual-edit]').getAttribute('src'),/content\/gallery\?(edit|template)=/);
   assert.match(await page.locator('[data-visual-selection]').textContent(),/फोटो बदला/);
   assert.equal(await page.locator('[data-visual-visibility]').isEnabled(),true);
   await page.locator('[data-visual-visibility]').click();
   assert.match(await page.locator('[data-visual-edit]').getAttribute('src'),/section=home%3Agallery/);
   await page.locator('[data-visual-mode]').click();
   assert.equal(await page.locator('[data-visual-mode]').getAttribute('aria-pressed'),'false');
   const savedSrc=await page.locator('[data-visual-edit]').getAttribute('src');
   await galleryPhoto.click();
   assert.equal(await page.locator('[data-visual-edit]').getAttribute('src'),savedSrc);
   await page.locator('[data-visual-mode]').click();
   if(process.env.GRAMOS_SCREENSHOT)await page.screenshot({path:process.env.GRAMOS_SCREENSHOT});
   await page.setViewportSize({width:390,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
   await page.setViewportSize({width:1440,height:940});
   await page.locator('[data-visual-page]').selectOption('gallery');
   await preview.locator('.sv-gallery-page').waitFor();
   assert.ok(await preview.locator('.sv-gallery-group[data-gallery-type="development"]').count()>0);
   assert.ok(await preview.locator('.sv-gallery-group[data-gallery-type="meetings"]').count()>0);
   await preview.locator('#gallery-panel-all .sv-gallery-group[data-gallery-type="meetings"] > h2').click();
   await editor.locator('.gx-simple-section').first().waitFor();
   assert.match(await page.locator('[data-visual-edit]').getAttribute('src'),/category=meetings/);
   await page.getByRole('link',{name:'मुख्य सेटिंग्ज →'}).click();
   await page.getByRole('heading',{name:'मुख्य सेटिंग्ज',exact:true}).waitFor();
   await page.getByRole('link',{name:/रिकामे फोटो दाखवा/}).click();
   await page.locator('#placeholderSettingsForm').waitFor();
   assert.equal(await page.locator('[name=gallery_development]').isChecked(),false);
  }else{
   assert.equal(await page.locator('[data-visual-page] option').count(),5);
   assert.equal(await preview.locator('.sv-header[data-gx-visual-marked]').count(),0);
   await page.locator('[data-visual-quick]').getByRole('button',{name:'पदाधिकारी',exact:true}).click();
   await editor.locator('form[data-form=limitedPeopleForm]').first().waitFor();
   assert.equal(await editor.locator('form[data-form=limitedPeopleForm] input[name=subtitle_mr]').count(),0);
   await page.goto(origin+'/admin/villages/'+id+'/settings');
   await page.getByRole('heading',{name:'आपले काम निवडा'}).waitFor();
   assert.equal(await page.locator('#settingsForm').count(),0);
  }
  assert.deepEqual(errors,[]);console.log('PASS visual browser:',principal);
  await context.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
