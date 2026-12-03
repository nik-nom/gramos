import assert from 'node:assert/strict';
import {patchAdmin,patchSources,version} from './apply.mjs';
// Minimal synthetic source matching the reviewed leadership1 anchors.
const fixture=[
"const x=rows.find(r=>r.kind===p.kind&&r.slug===p.slug&&!r.deleted_at)||{};",
'<h3>${esc(t(p.subtitle_mr,p.subtitle_en))}</h3>\n   <img',
"const k=p.slug;\n  const mr=String(fd.get(k+'-mr')||'').trim();",
"const q=x?api.from('content_items').update(payload)\n    .eq('id',x.id).eq('village_id',v).eq('kind',p.kind)\n    .is('deleted_at',null)\n    :api.from('content_items').insert({\n     ...payload,village_id:v,kind:p.kind,slug:p.slug\n    });",
'${photos.length} ${tr(lang,"फोटो","photos")} · ${published} ${tr(lang,"प्रकाशित","published")}',
'${csvControls(v,kind,lang,trash)}</div>${entries.length?'
].join('\n');
const result=patchAdmin(fixture);
for(const fragment of ['?trash=1','Multiple records match','minister-1','if(!form.elements.namedItem',"q.eq('updated_at',x.updated_at)",'photos.length-published','Counts exclude built-in samples'])assert.ok(result.includes(fragment),fragment);
assert.throws(()=>patchAdmin('unrecognized source'),/Unexpected source/);
const names=['src/admin.js','src/main.js','src/homepage.js','src/public.js','index.html','admin-shell.html'];
const input=Object.fromEntries(names.map(n=>[n,'./admin.js?v=6.10.5-leadership1']));
input['src/admin.js']+='\n'+fixture;
const out=patchSources(input);
assert.ok(Object.values(out).every(s=>s.includes(version)));
assert.deepEqual(patchSources(out),out);
assert.throws(()=>patchSources({...input,'index.html':'other version'}),/Expected leadership1 source/);
assert.throws(()=>patchSources({...input,'index.html':out['index.html']}),/Partial update/);
console.log('PASS: synthetic anchor, version, missing source, partial update and idempotence tests.');
