import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSaveGuard,snapshot,trackedForms} from '../apps/admin/src/save-guard.js';
import {attachVoiceTyping,voiceField,voiceError} from '../apps/admin/src/oneclick.js';
// A minimal DOM/event harness exercises the actual guard and dictation code.
// Audio recognition is deliberately mocked; no browser service is contacted.
class Node extends EventTarget {
 constructor(tag='div'){super();this.tagName=tag.toUpperCase();this.dataset={};this.children=[];this.isConnected=true;this.attrs={};this.textContent='';this.hidden=false;this.disabled=false;}
 append(...nodes){this.children.push(...nodes);}
 prepend(node){this.children.unshift(node);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this.attrs[k]=v;}
 focus(){}
 close(){this.open=false;}
 showModal(){this.open=true;}
 remove(){this.isConnected=false;}
 after(node){this.afterNode=node;}
 closest(){return null;}
}
const body=new Node('body');
const doc={body,createElement:tag=>new Node(tag),querySelector:()=>null};
function field(name,value='',type='text'){return Object.assign(new Node('input'),{name,value,defaultValue:value,type,checked:false,maxLength:-1,files:[]});}
function makeForm(id,fields,draft=true){
 const f=new Node('form');f.id=id;f.elements=fields;f.ownerDocument=doc;
 const btn=Object.assign(new Node('button'),{dataset:{saveMode:'publish'}});
 const draftBtn=draft?Object.assign(new Node('button'),{dataset:{saveMode:'draft'}}):null;
 f.querySelectorAll=sel=>sel==='input[name],textarea[name]'?fields:sel==='[data-upload-failed]'?fields.filter(e=>e.dataset.uploadFailed):[];
 f.querySelector=sel=>sel.includes('data-save-mode="draft"')?draftBtn:sel.includes('type="submit"')?btn:sel.includes('data-uploading')?fields.find(e=>e.dataset.uploading==='true')??null:sel.includes('data-upload-failed')?fields.find(e=>e.dataset.uploadFailed==='true')??null:null;
 f.reportValidity=()=>true;f.reset=()=>{for(const el of fields){el.value=el.defaultValue;el.files=[];el.checked=false;}};
 return f;
}
const title=field('title_mr','Original'),file=field('photo','','file'),name=field('name','Original'),a=makeForm('contentForm',[title,file]),b=makeForm('simpleValueForm',[name],false);
const root=new Node();root.ownerDocument=doc;root.querySelectorAll=()=>[a,b];root.querySelector=()=>null;
let failure=false;const calls=[];
const guard=createSaveGuard(root,{lang:()=> 'en',save:async(f,btn,{leaving})=>{calls.push([f.id,btn.dataset.saveMode,leaving]);guard.begin(f);guard.end(f,{success:!failure,failed:failure});return !failure;}});
guard.mount();assert.deepEqual(guard.state(),{dirty:0,pending:false,failed:false});
title.value='Changed';name.value='Another';guard.update();assert.equal(guard.state().dirty,2);
guard.begin(a);assert.equal(guard.state().pending,true);assert.equal(await guard.request(),false);
guard.end(a,{success:true});assert.equal(guard.state().dirty,1,'other form remains dirty');
guard.begin(b);guard.end(b,{failed:true});assert.equal(guard.state().failed,true);
const dialog=()=>body.children.findLast(n=>n.tagName==='DIALOG'&&n.isConnected);
const buttons=()=>dialog().children.at(-1).children;
const stay=guard.request();buttons()[0].onclick();assert.equal(await stay,false);assert.equal(guard.state().dirty,1);
failure=true;const rejected=guard.request();await buttons()[2].onclick();assert.equal(await rejected,false);assert.equal(guard.state().failed,true);
failure=false;title.value='New title';const saved=guard.request();await buttons()[2].onclick();assert.equal(await saved,true);assert.equal(guard.state().dirty,0);
assert.deepEqual(calls.slice(-2),[['contentForm','draft',true],['simpleValueForm','publish',true]]);
file.files=[{name:'photo.jpg',size:1024,lastModified:1,type:'image/jpeg'}];assert.equal(guard.state().dirty,1);
file.dataset.uploading='true';assert.equal(await guard.request(),false);delete file.dataset.uploading;
file.dataset.uploadFailed='true';assert.equal(guard.state().failed,true);
const discard=guard.request();buttons()[1].onclick();assert.equal(await discard,true);assert.equal(guard.state().dirty,0);assert.equal(file.files.length,0);
assert.ok(!snapshot(makeForm('createStaffLoginForm',[field('password','secret','password')])).includes('secret'));
for(const f of ['homeForm','footerForm','sectionVisibilityForm','placeholderSettingsForm','userPhotoForm','userFactForm','userVillageForm','leadershipForm','contactSettingsForm','batchPhotoForm'])assert.ok(trackedForms.has(f),f);
assert.equal(voiceField(field('title_mr')),true);assert.equal(voiceField(field('about_intro_mr')),true);assert.equal(voiceField(field('email','','email')),false);assert.match(voiceError('not-allowed'),/परवानगी/);
let recognition;
globalThis.SpeechRecognition=class {constructor(){recognition=this;}start(){this.onstart();}stop(){this.onend();}abort(){this.onend();}};
globalThis.document=doc;
const spoken=field('title_mr','');const vf=makeForm('contentForm',[spoken]);const vr=new Node();vr.querySelectorAll=()=>[vf];
let inputEvents=0;spoken.addEventListener('input',()=>inputEvents++);
attachVoiceTyping(vr);const [mic,status]=spoken.afterNode.children;mic.onclick();assert.equal(recognition.lang,'mr-IN');assert.equal(mic.attrs['aria-pressed'],'true');
recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'नमस्कार'}],{isFinal:true})]});recognition.onend();assert.equal(spoken.value,'नमस्कार');assert.equal(inputEvents,1);assert.equal(mic.attrs['aria-pressed'],'false');
mic.onclick();recognition.onerror({error:'not-allowed'});assert.match(status.textContent,/परवानगी/);assert.equal(mic.attrs['aria-pressed'],'false');
delete globalThis.SpeechRecognition;
const unsupported=field('title_mr');const uf=makeForm('contentForm',[unsupported]);const ur=new Node();ur.querySelectorAll=()=>[uf];attachVoiceTyping(ur);assert.equal(unsupported.afterNode.children[0].disabled,true);
const admin=JSON.parse(readFileSync('apps/admin/vercel.json','utf8')),publicConfig=JSON.parse(readFileSync('apps/public/vercel.json','utf8'));
const policy=c=>c.headers.flatMap(r=>r.headers).find(x=>x.key==='Permissions-Policy').value;
assert.match(policy(admin),/microphone=\(self\)/);assert.match(policy(publicConfig),/microphone=\(\)/);assert.match(readFileSync('apps/admin/api/page.js','utf8'),/microphone=\(\)/);
console.log('PASS: independent dirty forms, pending upload, canceled navigation, save failed/retry, draft preference, discard, speech events/errors/fallback, admin/public microphone policy (mock DOM)');
