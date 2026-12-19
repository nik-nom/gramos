/** GramOS v3.1 — Marathi-first editable contact, directions, social and message page. */
import {esc,loc,safeLink} from './utils.js?v=6.9.3';
import {socialUrl} from './social.js?v=6.9.3';
import {MARATHI_SOCIAL_HEADING} from './branding.js?v=6.9.3';
const value=(v,key,l)=>String(v.site_settings?.[`${key}_${l}`]||v.site_settings?.[`${key}_${l==='mr'?'en':'mr'}`]||'');
const cfg=(v,key,l,defaultMr)=>value(v,key,l)||defaultMr;
const mapEmbed=u=>{try{const x=new URL(u);return x.protocol==='https:'&&(['www.google.com','maps.google.com'].includes(x.hostname))&&(/^\/maps\/embed/.test(x.pathname)||x.hostname==='maps.google.com'&&x.pathname==='/maps')?x.href:'';}catch{return '';}};
const socialLinks=[['facebook_url','फेसबुक','f'],['instagram_url','इन्स्टाग्राम','◎'],['youtube_url','यूट्यूब','▶'],['whatsapp_url','व्हॉट्सअ‍ॅप','☎'],['linkedin_url','लिंक्डइन','in']];
export function renderContactPage(v,l='mr'){
 const ss=v.site_settings||{};
 const raw=(ss.contact_map_embed_url||'').trim();
 const address=loc(v,'address',l).trim();
 const embed=mapEmbed(raw)||(address?'https://www.google.com/maps?q='+encodeURIComponent(address)+'&output=embed':'');
 const requested=safeLink(ss.contact_map_url);const mapLink=requested&&/^(www\.google\.com|maps\.google\.com|maps\.app\.goo\.gl)$/i.test(new URL(requested).hostname)?requested:address?('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address)):'';
 const links=socialLinks.filter(([key])=>socialUrl(key,ss[key]));
 const query=new URLSearchParams(location.search||'').get('contactTab');const tab=['details','map','social','form'].includes(query)?query:'details';
 const rawSocial=String(ss[`contact_tab_social_${l}`]||'').trim();
 const socialLabel=rawSocial||(l==='mr'?MARATHI_SOCIAL_HEADING:'Social Media');
 const socialHeading=cfg(v,'contact_social_heading',l,socialLabel);
 const tabs=[['details','संपर्क पत्ता'],['map','गुगल नकाशा'],['social',socialLabel],['form','सूचना / तक्रार फॉर्म']];
 const canSubmit=v.id!=='demo'&&v.status==='published'&&new URLSearchParams(location.search||'').get('preview')!=='1';
 const tr=(mr,en)=>l==='mr'?mr:en;
 return `<div class="sv-contact-page sv-wrap"><header class="sv-contact-intro"><h1>${esc(cfg(v,'contact_page_title',l,'संपर्क'))}</h1><p>${esc(cfg(v,'contact_page_intro',l,'आमच्याशी खालील विविध माध्यमांद्वारे संपर्क साधू शकता'))}</p>
 <a class="sv-contact-form-link" href="?${new URLSearchParams(location.search||'').get('preview')==='1'?'preview=1&':''}contactTab=form" ${tab==='form'?'hidden':''}>${tr('नागरिक फॉर्म / तक्रार पाठवा','Open citizen form / Send a complaint')} →</a><div class="sv-contact-tabs" role="tablist" aria-label="संपर्क विभाग">${tabs.map(([key,title])=>`<button type="button" role="tab" id="contact-tab-${key}" aria-controls="contact-panel-${key}" data-action="contact-tab" data-tab="${key}" class="sv-contact-tab ${tab===key?'active':''}" aria-selected="${tab===key}" tabindex="${tab===key?'0':'-1'}">${key==='social'?esc(socialLabel):esc(cfg(v,`contact_tab_${key}`,l,title))}</button>`).join('')}</div></header>
 <main class="sv-contact-main">
 <section class="sv-contact-tabpanel" id="contact-panel-details" role="tabpanel" aria-labelledby="contact-tab-details" ${tab==='details'?'':'hidden'}>
 <div class="sv-contact-info-grid"><article class="sv-contact-panel"><h2>⌂ ${esc(cfg(v,'contact_address_heading',l,'कार्यालयीन पत्ता'))}</h2>
 <dl><div><dt>📍 पत्ता</dt><dd>${esc(address||'कार्यालयाचा पत्ता ॲडमिनमधून जोडल्यावर येथे दिसेल.')}</dd></div>
 ${v.phone?`<div><dt>☎ फोन क्रमांक</dt><dd><a href="tel:${esc(String(v.phone).replace(/[^\d+]/g,''))}">${esc(v.phone)}</a></dd></div>`:''}
 ${v.email?`<div><dt>✉ ईमेल पत्ता</dt><dd><a href="mailto:${esc(v.email)}">${esc(v.email)}</a></dd></div>`:''}
 <div><dt>◷ कार्यालयीन वेळ</dt><dd>${esc(value(v,'office_hours',l)||'कार्यालयीन वेळ लवकरच उपलब्ध होईल.')}</dd></div></dl></article>
 <article class="sv-contact-panel sv-contact-map-box"><h2>♧ ${esc(cfg(v,'contact_map_heading',l,'ग्रामपंचायत स्थान'))}</h2>${embed?`<iframe loading="lazy" title="ग्रामपंचायत नकाशा" src="${esc(embed)}" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`:`<div class="sv-contact-map-empty"><p>नकाशा अद्याप जोडलेला नाही.</p>${mapLink?`<a href="${esc(mapLink)}" target="_blank" rel="noopener noreferrer">गुगल नकाशावर पत्ता पाहा ↗</a>`:''}</div>`}</article></div>
 <article class="sv-contact-panel sv-contact-social-small"><h2>${esc(socialHeading)}</h2>${links.length?`<div class="sv-contact-social-list">${links.map(([k,title,symbol])=>`<a href="${esc(socialUrl(k,ss[k]))}" target="_blank" rel="noopener noreferrer"><span>${symbol}</span>${title} ↗</a>`).join('')}</div>`:'<p>सध्या अधिकृत समाजमाध्यमांच्या लिंक उपलब्ध नाहीत.</p>'}</article>
 </section>
 <section class="sv-contact-tabpanel" id="contact-panel-map" role="tabpanel" aria-labelledby="contact-tab-map" ${tab==='map'?'':'hidden'}><article class="sv-contact-panel sv-contact-map-standalone"><h2>गुगल नकाशा</h2>${embed?`<iframe src="${esc(embed)}" loading="lazy" title="ग्रामपंचायत कार्यालयाचा नकाशा" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`:`<p>नकाशा अद्याप जोडलेला नाही.</p>`}${mapLink?`<a href="${esc(mapLink)}" target="_blank" rel="noopener noreferrer" class="sv-contact-cta">गुगल नकाशावर उघडा ↗</a>`:''}</article></section>
 <section class="sv-contact-tabpanel" id="contact-panel-social" role="tabpanel" aria-labelledby="contact-tab-social" ${tab==='social'?'':'hidden'}><article class="sv-contact-panel"><h2>${esc(socialHeading)}</h2><div class="sv-contact-social-list">${links.map(([key,title,symbol])=>`<a href="${esc(socialUrl(key,ss[key]))}" target="_blank" rel="noopener noreferrer"><span>${symbol}</span>${title} ↗</a>`).join('')||'<p>सध्या कोणतीही समाजमाध्यम लिंक उपलब्ध नाही.</p>'}</div></article></section>
 <section class="sv-contact-tabpanel" id="contact-panel-form" role="tabpanel" aria-labelledby="contact-tab-form" ${tab==='form'?'':'hidden'}><article class="sv-contact-panel sv-contact-form-panel"><h2>${esc(cfg(v,'contact_form_heading',l,'सूचना / तक्रार फॉर्म'))}</h2>${v.id!=='demo'?`<form id="visitorForm" data-village="${esc(v.id)}" class="sv-contact-form"><label>नाव <input name="sender_name" required minlength="2" maxlength="100" autocomplete="name"></label><label>ईमेल पत्ता <input name="sender_email" type="email" required maxlength="254" autocomplete="email"></label><label>विषय <select name="subject"><option value="general">सर्वसाधारण चौकशी</option><option value="complaint">तक्रार</option><option value="suggestion">सूचना</option><option value="request">विनंती</option></select></label><label>संदेश <textarea name="message" required minlength="10" maxlength="2000" rows="6"></textarea></label><label>फोटो (पर्यायी, २ MB पर्यंत) <input name="attachment" type="file" accept="image/jpeg,image/png,image/webp"></label><div class="sv-honeypot" aria-hidden="true"><label>Leave blank <input name="website" tabindex="-1" autocomplete="off"></label></div><button class="sv-contact-cta" type="submit" ${canSubmit?'':'disabled'}>${tr('संदेश पाठवा','Send message')}</button>${canSubmit?'':`<p>${tr('फक्त पूर्वावलोकन — प्रकाशित वेबसाइटवरून फॉर्म पाठवा.','Preview only — send forms from the published website.')}</p>`}<p class="sv-contact-form-status" data-form-status role="status" aria-live="polite"></p><p class="sv-contact-privacy">आपली माहिती फक्त अधिकृत प्रशासनाच्या तपासणीसाठी वापरली जाईल. संवेदनशील कागदपत्रे येथे जोडू नका.</p></form>`:`<div class="sv-contact-unavailable"><p>गाव प्रकाशित झाल्यावर संदेश फॉर्म उपलब्ध होईल.</p>${v.email?`<a href="mailto:${esc(v.email)}" class="sv-contact-cta">ईमेल पाठवा ↗</a>`:''}</div>`}</article></section>
 </main></div>`;
}
