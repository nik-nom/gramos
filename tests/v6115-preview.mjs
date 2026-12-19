import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
globalThis.window={GRAMOS_CONFIG:{}};
const {visualWorkspace,previewZoom,previewTarget,previewSection}=await import('../apps/admin/src/visual-editor.js');
const {isAllowedEditorPath}=await import('../apps/admin/src/oneclick.js');
const v={id:'test',slug:'test'},full=visualWorkspace(v,[],false),limited=visualWorkspace(v,[],true);
assert.match(full,/data-visual-zoom/);
assert.match(full,/<option value="0.75" selected>75%/);
assert.match(full,/data-visual-viewport><iframe/);
assert.match(full,/data-visual-visibility disabled/);
assert.doesNotMatch(limited,/data-visual-visibility|main-settings/);
assert.match(full,/data-visual-exit href="\/admin\/villages\/test\/overview"/);
assert.match(limited,/data-visual-exit href="\/admin"/);
for(const z of [0.6,0.75,0.9,1]){const {scale,size}=previewZoom(z);assert.ok(Math.abs(parseFloat(size)*scale-100)<0.001);}
for(const z of [0,2,'bad',null])assert.equal(previewZoom(z),null);
// DOM-like ancestry fixture, including nested section/card/image and browser UI controls.
function n(parentElement=null,kind='normal'){return {parentElement,kind,marked:false,closest(q){for(let x=this;x;x=x.parentElement){if(q==='[data-gx-visual-marked]'&&x.marked)return x;if(q==='[hidden]'&&x.kind==='hidden')return x;if(q.startsWith('button,')&&['button','nav','tab','input'].includes(x.kind))return x;}return null;}};}
const section=n(),slide=n(section),image=n(slide),button=n(slide,'button'),menu=n(section,'nav'),tab=n(section,'tab'),input=n(section,'input'),hidden=n(section,'hidden'),hiddenPhoto=n(hidden);
section.marked=slide.marked=hiddenPhoto.marked=true;
const targets=new WeakMap([[section,{path:'content/gallery'}],[slide,{path:'content/gallery?edit=real-photo'}],[hiddenPhoto,{path:'content/gallery?edit=hidden'}]]);
const sections=new WeakMap([[section,{page:'home',spec:{id:'home:gallery'}}]]);
assert.equal(previewTarget(image,targets),slide);
assert.equal(previewTarget(section,targets),section);
assert.equal(previewSection(slide,sections).spec.id,'home:gallery');
for(const x of [button,menu,tab,input,hiddenPhoto,null])assert.equal(previewTarget(x,targets),null);
assert.equal(previewSection(n(),sections),null);
assert(isAllowedEditorPath('content/gallery?edit=real-photo',true));
assert(!isAllowedEditorPath('visibility?page=home',true));
const code=readFileSync(new URL('../apps/admin/src/visual-editor.js',import.meta.url),'utf8');
assert.doesNotMatch(code,/gx-visual-marker|gx-visual-visibility/);
assert.match(code,/previewTarget\(element,targets\)/);
const css=readFileSync(new URL('../apps/admin/styles.css',import.meta.url),'utf8');
assert.match(css,/transform:scale\(var\(--preview-scale\)\);transform-origin:top left/);
console.log('PASS: visual toolbar markup, zoom geometry, nearest record selection, native controls, hidden tabs, role guards and no injected overlay buttons');
