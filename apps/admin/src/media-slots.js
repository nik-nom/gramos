// Shared editable slots. Labeled sample media are presentation fallbacks, never village records.
export const officialSlots=Object.freeze([
 {slug:'official-1',title_mr:'सरपंच — फोटो बदला',title_en:'Sarpanch — replace photo',subtitle_mr:'सरपंच',subtitle_en:'Sarpanch',details:{about_group:'representatives'},sort_order:0,sample_image:'/assets/reference-demo/official-1.webp'},
 {slug:'official-2',title_mr:'उपसरपंच — फोटो बदला',title_en:'Deputy Sarpanch — replace photo',subtitle_mr:'उपसरपंच',subtitle_en:'Deputy Sarpanch',details:{about_group:'representatives'},sort_order:1,sample_image:'/assets/reference-demo/official-2.webp'},
 {slug:'official-3',title_mr:'ग्रामपंचायत अधिकारी — फोटो बदला',title_en:'Panchayat officer — replace photo',subtitle_mr:'ग्रामपंचायत अधिकारी',subtitle_en:'Panchayat officer',details:{about_group:'staff'},sort_order:2,sample_image:'/assets/reference-demo/official-3.webp'}
]);
export const slideSlots=Object.freeze(['hero-tree.webp','gallery-photo.webp','project-1.webp'].map((f,i)=>({slug:`banner-slot-${i+1}`,title_mr:`बॅनर फोटो ${i+1}`,title_en:`Banner photo ${i+1}`,sort_order:i,sample_image:'/assets/reference-demo/'+f})));
export const gallerySlots=Object.freeze(slideSlots.map((s,i)=>({...s,slug:`gallery-slot-${i+1}`,title_mr:`गॅलरी फोटो ${i+1}`,title_en:`Gallery photo ${i+1}`,details:{gallery_type:'meetings'}})));
export const leaderSlots=Object.freeze(Array.from({length:5},(_,i)=>({slug:`minister-${i+1}`,sample_image:`/assets/reference-demo/minister-${i+1}.webp`})));
// Reserve explicitly edited slots before assigning other existing records. No duplicate people.
export function missingMediaSlots(slots,records){
 const used=new Set(records.map(x=>x.slug)); const free=slots.filter(s=>!used.has(s.slug));
 const unmatched=records.filter(x=>!slots.some(s=>s.slug===x.slug));
 return free.slice(unmatched.length);
}
export function portraitPlaceholder(slot,preview){return slot?.sample_image||'/assets/placeholders/portrait.svg';}

export function realMediaURL(raw){const value=String(raw||'').trim();if(!value)return '';try{const u=new URL(value,globalThis.location?.origin||'https://local.invalid');if(u.origin===(globalThis.location?.origin||'https://local.invalid')&&(/\/assets\/placeholders\//.test(u.pathname)||/\/assets\/(gp-mark|mark|landscape)\.svg$/.test(u.pathname)))return '';}catch{}return value;}

export const leadershipPositions=[
 ['leaders','chief-minister','मुख्यमंत्री','Chief Minister'],
 ['leaders','minister-1','उपमुख्यमंत्री','Deputy Chief Minister'],
 ['leaders','minister-2','उपमुख्यमंत्री','Deputy Chief Minister'],
 ['leaders','minister-3','ग्रामविकास मंत्री','Rural Development Minister'],
 ['leaders','minister-4','ग्रामविकास राज्यमंत्री','Minister of State, Rural Development'],
 ['leaders','minister-5','प्रधान सचिव ग्रामविकास विभाग','Principal Secretary, Rural Development'],
 ['officials','official-1','सरपंच','Sarpanch'],
 ['officials','official-2','उपसरपंच','Deputy Sarpanch'],
 ['officials','official-3','ग्रामपंचायत अधिकारी','Gram Panchayat Officer'],
 ['officials','district-ceo','मुख्य कार्यकारी अधिकारी, जिल्हा परिषद','Chief Executive Officer, Zilla Parishad'],
 ['officials','district-deputy-ceo','उपमुख्य कार्यकारी अधिकारी (ग्रामपंचायत), जिल्हा परिषद','Deputy CEO (Gram Panchayat), Zilla Parishad'],
 ['officials','district-bdo','गटविकास अधिकारी, पंचायत समिती','Block Development Officer, Panchayat Samiti']
].map(([kind,slug,subtitle_mr,subtitle_en],i)=>({
 kind,slug,subtitle_mr,subtitle_en,
 sort_order:i<6?i:i-6
}));

export const localOfficialPositions=leadershipPositions.filter(p=>p.kind==='officials'&&!p.slug.startsWith('district-'));
export const districtOfficialPositions=leadershipPositions.filter(p=>p.slug.startsWith('district-'));
export const officialGroup=slug=>slug.startsWith('district-')?'district':slug==='official-3'?'staff':'representatives';
const normRole=s=>String(s||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'');
const aliases={
 'official-1':['sarpanch','सरपंच','ग्रामपंचायत सरपंच'],
 'official-2':['deputy sarpanch','upsarpanch','upasarpanch','उपसरपंच','उप सरपंच'],
 'official-3':['gramsevak','gram sevak','ग्रामसेवक','ग्राम सेवक','ग्रामपंचायत अधिकारी','ग्राम विकास अधिकारी','ग्रामविकास अधिकारी','gram panchayat officer','panchayat officer','village development officer','secretary'],
 'district-ceo':['chief executive officer zilla parishad','मुख्य कार्यकारी अधिकारी जिल्हा परिषद','मुख्य कार्यकारी अधिकारी'],
 'district-deputy-ceo':['deputy ceo gram panchayat zilla parishad','deputy chief executive officer gram panchayat','उपमुख्य कार्यकारी अधिकारी ग्रामपंचायत जिल्हा परिषद','उपमुख्य कार्यकारी अधिकारी ग्रामपंचायत'],
 'district-bdo':['block development officer','block development officer panchayat samiti','गटविकास अधिकारी','गटविकास अधिकारी पंचायत समिती']
};
export function positionMatches(row,p){
 if(row.kind!==p.kind)return false;
 if(row.slug===p.slug)return true;
 if(leadershipPositions.some(x=>x.kind===row.kind&&x.slug===row.slug))return false;
 const keys=(aliases[p.slug]||[]).concat(p.subtitle_mr,p.subtitle_en).map(normRole);
 return [row.slug,row.subtitle_mr,row.subtitle_en,row.details?.role].some(x=>x&&keys.includes(normRole(x)));
}
export const isDistrictOfficial=row=>row.kind==='officials'&&(row.details?.about_group==='district'||districtOfficialPositions.some(p=>positionMatches(row,p)));
export function resolvePosition(rows,p){
 const active=rows.filter(x=>!x.deleted_at);
 return active.find(x=>x.kind===p.kind&&x.slug===p.slug)||active.find(x=>positionMatches(x,p));
}
export function officialPositionRows(rows,district=false){
 const positions=district?districtOfficialPositions:localOfficialPositions;
 const candidates=rows.filter(x=>x.kind==='officials'&&!x.deleted_at&&isDistrictOfficial(x)===district);
 return positions.map(p=>resolvePosition(candidates,p)).filter(Boolean);
}
