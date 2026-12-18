// The simple editor never creates records just by visiting a page.
export const factSlots=[
 ['village-area','गावाचे क्षेत्रफळ','Village area','basic'],
 ['established-year','स्थापना वर्ष','Year established','basic'],
 ['total-population','एकूण लोकसंख्या','Total population','population'],
 ['male-population','पुरुष लोकसंख्या','Male population','population'],
 ['female-population','महिला लोकसंख्या','Female population','population'],
 ['households','एकूण कुटुंब संख्या','Total households','population']
].map(([slug,title_mr,title_en,group],sort_order)=>({slug,title_mr,title_en,sort_order,details:{group}}));
export const facilitySlots=[
 ['population','ग्रामपंचायतीची लोकसंख्या','Gram Panchayat Population'],
 ['households','एकूण कुटुंब संख्या','Total Households'],
 ['job-card-households','जॉबकार्ड धारक कुटुंब संख्या','Job Card Holder Households'],
 ['cctv','बसविण्यात आलेले CCTV','Installed CCTV Cameras']
].map(([slug,title_mr,title_en],sort_order)=>({slug,title_mr,title_en,sort_order}));
export const photoRequired=kind=>['banners','gallery'].includes(kind);
export const photoTypes=kind=>['banners','gallery','leaders','officials','news','projects','videos','about_blocks','schemes','page_elements','services','facilities'].includes(kind);
export const ordered=(rows)=>[...rows].sort((a,b)=>(a.sort_order??0)-(b.sort_order??0)||String(a.id).localeCompare(String(b.id)));
export function movePosition(rows,id,position){
 const result=ordered(rows),index=result.findIndex(x=>x.id===id);
 if(index<0||!Number.isInteger(position)||position<1||position>result.length)throw Error('Invalid display position');
 const [row]=result.splice(index,1);result.splice(position-1,0,row);
 return result.map((x,i)=>({id:x.id,sort_order:i}));
}
export const nextLabel=(kind)=>({
 banners:'पुढचा बॅनर फोटो',gallery:'पुढचा फोटो',news:'नवीन बातमी लिहा',notices:'नवीन सूचना लिहा',
 projects:'विकासकामाची माहिती भरा',schemes:'योजनेची माहिती भरा',services:'सेवेची माहिती भरा',
 service_forms:'PDF अर्ज जोडा',service_links:'सेवेची लिंक भरा',service_steps:'पुढचा टप्पा',
 beneficiary_lists:'लाभार्थी यादी अपलोड करा',videos:'व्हिडिओची लिंक भरा',committee_groups:'समितीचे नाव भरा',
 committees:'समिती सदस्याची माहिती भरा',about_sections:'अधिक माहिती भरा',about_blocks:'माहिती भरा',
 duties:'जबाबदारी भरा',metrics:'आकडेवारी भरा',facilities:'सुविधेची माहिती भरा',
 pages:'नवीन पान तयार करा',page_elements:'पुढील घटक',officials:'पदाधिकाऱ्याची माहिती',leaders:'मंत्र्याची माहिती'
}[kind]||'माहिती भरा');
