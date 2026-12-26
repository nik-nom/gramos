import assert from 'node:assert/strict';
import submit from '../apps/public/api/submit.js';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
Object.assign(process.env,{SUPABASE_URL:'https://mock.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'mock-test',SITE_URL:'https://village-a.in',PUBLIC_SHARED_HOST:'gramos-public.vercel.app'});
let inserted=[];
globalThis.fetch=async(input,init={})=>{const u=new URL(input);let data=[];if(u.pathname.endsWith('/village_domains')){assert(u.searchParams.has('hostname'));if(u.searchParams.get('hostname')==='eq.village-a.in')data=[{hostname:'village-a.in',village_id:a}];}else if(u.pathname.endsWith('/villages'))data=[{id:a}];else if(u.pathname.includes('/rpc/'))data=true;else if(u.pathname.endsWith('/submissions')&&init.method==='POST'){inserted.push(JSON.parse(init.body));return new Response(null,{status:201});}return new Response(JSON.stringify(data),{status:200});};
async function request(host,id){const res={setHeader(){},status(n){this.code=n;return this},json(x){this.data=x}};await submit({method:'POST',headers:{host},body:{village_id:id,sender_name:'Test Person',sender_email:'test@example.invalid',message:'Test submission'}},res);return res.code;}
assert.equal(await request('village-a.in',b),403);assert.equal(await request('unknown.in',a),403);assert.equal(await request('bad-.in',a),403);assert.equal(await request('village-a.in',a),201);assert.equal(await request('gramos-public.vercel.app',b),201);assert.equal(inserted.length,2);assert.equal(inserted[0].village_id,a);assert.equal(inserted[1].village_id,b);
console.log('PASS: custom host binding takes precedence over SITE_URL; unknown/malformed/cross-village host rejected; shared host accepts published village.');
