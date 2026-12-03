import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const version='6.10.6-edit-audit1';
const baseVersion='6.10.5-leadership1';
const names=['src/admin.js','src/main.js','src/homepage.js','src/public.js','index.html','admin-shell.html'];
function replaceOnce(s,a,b,label){
 const i=s.indexOf(a);
 if(i<0||s.indexOf(a,i+a.length)>=0)throw new Error('Unexpected source for '+label+'; no changes written.');
 return s.slice(0,i)+b+s.slice(i+a.length);
}
export function patchAdmin(source){
 let s=source;
 const r=(a,b,l)=>{s=replaceOnce(s,a,b,l)};
 // Show archived and duplicate slots instead of presenting unusable blank forms.
 r("const x=rows.find(r=>r.kind===p.kind&&r.slug===p.slug&&!r.deleted_at)||{};",`const matches=rows.filter(r=>r.kind===p.kind&&r.slug===p.slug);
  if(matches.length>1||matches[0]?.deleted_at){
   const duplicate=matches.length>1;
   const href=base+'/content/'+p.kind+(duplicate?'?advanced=1':'?trash=1');
   return \`<article class="gx-leader-card"><h3>\${esc(t(p.subtitle_mr,p.subtitle_en))}</h3><p class="small-muted">\${duplicate?t('एकापेक्षा जास्त नोंदी आहेत. तपासा.','Multiple records match this position. Review them before editing.'):t('ही नोंद काढली आहे. प्रथम परत आणा.','This record was removed. Restore it before editing.')}</p><a class="button-lite" href="\${href}">\${duplicate?t('नोंदी तपासा','Review records'):t('परत आणा','Restore record')}</a></article>\`;
  }
  const x=matches[0]||{};`,'archived slot');
 // Distinguish the two deputy positions in the editor without changing public designations.
 r('<h3>${esc(t(p.subtitle_mr,p.subtitle_en))}</h3>\n   <img','<h3>${esc(t(p.subtitle_mr,p.subtitle_en))}${p.slug===\'minister-1\'?\' (1)\':p.slug===\'minister-2\'?\' (2)\':\'\'}</h3>\n   <img','deputy labels');
 // Blocked cards lack form inputs; do not let them block unrelated saves.
 r("const k=p.slug;\n  const mr=String(fd.get(k+'-mr')||'').trim();","const k=p.slug;\n  if(!form.elements.namedItem(k+'-mr'))continue;\n  const mr=String(fd.get(k+'-mr')||'').trim();",'skip unavailable slots');
 // Conditional update closes the gap between initial version check and network write.
 r("const q=x?api.from('content_items').update(payload)\n    .eq('id',x.id).eq('village_id',v).eq('kind',p.kind)\n    .is('deleted_at',null)\n    :api.from('content_items').insert({\n     ...payload,village_id:v,kind:p.kind,slug:p.slug\n    });",`let q;
   if(x){
    q=api.from('content_items').update(payload).eq('id',x.id).eq('village_id',v).eq('kind',p.kind).is('deleted_at',null);
    q=x.updated_at==null?q.is('updated_at',null):q.eq('updated_at',x.updated_at);
   }else{
    q=api.from('content_items').insert({...payload,village_id:v,kind:p.kind,slug:p.slug});
   }`,'conditional save');
 // Preserve existing sample media behavior; explain the difference between saved and visible photos.
 r('${photos.length} ${tr(lang,"फोटो","photos")} · ${published} ${tr(lang,"प्रकाशित","published")}', '${photos.length} ${tr(lang,"जतन केलेले फोटो","saved photos")}${trash?\'\':` · ${published} ${tr(lang,"प्रकाशित","published")} · ${photos.length-published} ${tr(lang,"अप्रकाशित","unpublished")}`}', 'photo count');
 r('${csvControls(v,kind,lang,trash)}</div>${entries.length?', '${csvControls(v,kind,lang,trash)}</div>${isCarousel(kind)&&!trash?`<p class="small-muted">${tr(lang,"फक्त जतन केलेले फोटो मोजले जातात. रिकाम्या जागी लेबल केलेले नमुना फोटो दिसू शकतात. मुख्य बॅनर स्वतंत्रपणे संपादित केला जातो. लहान क्रमांक आधी दिसतात.","Counts exclude built-in samples. Labeled sample photos may fill empty slots. The main banner is configured separately. Lower order numbers appear first.")}</p>`:\'\'}${entries.length?', 'photo count explanation');
 return s;
}
export function patchSources(original){
 const result={...original};
 if(names.every(n=>original[n].includes(version)))return result;
 if(names.some(n=>original[n].includes(version)))throw Error('Partial update detected. Review git diff before continuing.');
 for(const n of names){if(!original[n].includes(baseVersion))throw Error('Expected leadership1 source in '+n+'; no changes written.');}
 result['src/admin.js']=patchAdmin(result['src/admin.js']);
 // Only the changed admin module and application entry point need fresh cache keys.
 for(const n of names){
  result[n]=result[n].replace(/((?:admin|main|public|homepage|media-slots)\.js|styles\.css)\?v=6\.10\.5-leadership1/g,'$1?v='+version);
  // Public and homepage also have existing versioned imports, so align all references.
 }
 return result;
}
function run(){
 const root=path.resolve(process.argv[2]||'.');
 const admin=path.join(root,'apps/admin');
 const input=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(admin,n),'utf8').replace(/\r\n/g,'\n')]));
 const output=patchSources(input);
 const changed=names.filter(n=>input[n]!==output[n]);
 if(!changed.length){console.log('Already updated.');return;}
 for(const n of changed.filter(n=>n.endsWith('.js'))){
  const checked=spawnSync(process.execPath,['--input-type=module','--check'],{input:output[n],encoding:'utf8'});
  if(checked.status!==0)throw Error(n+': '+(checked.stderr||'syntax validation failed')+'; no changes written.');
 }
 if(process.argv.includes('--check')){console.log('Source anchors and JS syntax passed. Would modify: '+changed.join(', '));return;}
 for(const n of changed)fs.writeFileSync(path.join(admin,n),output[n]);
 console.log('Updated: '+changed.join(', '));
 console.log('Review git diff and complete the manual test checklist before deployment.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))try{run()}catch(e){console.error(e.message);process.exitCode=1;}
