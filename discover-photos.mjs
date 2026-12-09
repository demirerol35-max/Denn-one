import {makeDiscoverArt,newsArtKey} from './discover-art.mjs';
import {localized} from './discover-content.mjs';
const labels={photo:{fr:'Photo d’illustration',en:'Illustrative photograph',tr:'Temsili fotoğraf',de:'Symbolfoto',ar:'صورة توضيحية'},example:{fr:'Manuscrit illustratif, collection de Cleveland (pas une pièce du musée de Hira)',en:'Illustrative manuscript, Cleveland collection (not an exhibit at Hira)',tr:'Cleveland koleksiyonundan örnek yazma (Hira müzesine ait değildir)',de:'Beispielhandschrift aus Cleveland (kein Exponat aus Hira)',ar:'مخطوط توضيحي من مجموعة كليفلاند (ليس من معروضات متحف حراء)'},source:{fr:'Photo et licence',en:'Photo and license',tr:'Fotoğraf ve lisans',de:'Foto und Lizenz',ar:'الصورة والترخيص'}};
const photos={
 quba:{url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Quba_Masjid.jpg/960px-Quba_Masjid.jpg',source:'https://commons.wikimedia.org/wiki/File:Quba_Masjid.jpg',author:'MrSalmon2',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',date:'2023-03-10'},
 makkah:{url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Kaaba,_Masjid_Al_Haram,_Mecca.jpg/500px-Kaaba,_Masjid_Al_Haram,_Mecca.jpg',source:'https://commons.wikimedia.org/wiki/File:Kaaba,_Masjid_Al_Haram,_Mecca.jpg',author:'Shahin Olakara',license:'CC BY 2.0',licenseUrl:'https://creativecommons.org/licenses/by/2.0/',date:'2012-07-14'},
 heritage:{url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/CisternsofTawila.jpg/960px-CisternsofTawila.jpg',source:'https://commons.wikimedia.org/wiki/File:CisternsofTawila.jpg',author:'Ahmedxalkatheri',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',date:'2023-05-22'},
 manuscripts:{url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Iran_or_Iraq,_Abbasid_Period,_9th-10th_century_-_Qur%27an_Manuscript_Folio_%28verso%29_-_1933.494.b_-_Cleveland_Museum_of_Art.jpg/960px-Iran_or_Iraq,_Abbasid_Period,_9th-10th_century_-_Qur%27an_Manuscript_Folio_%28verso%29_-_1933.494.b_-_Cleveland_Museum_of_Art.jpg',source:'https://clevelandart.org/art/1933.494.b',author:'Cleveland Museum of Art · Edward L. Whittemore Fund',license:'CC0 1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',date:'9th–10th century'}
};
export function photoForArticle(id){const key=newsArtKey(id);return Object.hasOwn(photos,key)?{...photos[key],key}:null}
export function makeNewsVisual(doc,entry,lang){
 const key=newsArtKey(entry.id),fallback=makeDiscoverArt(doc,key),photo=photoForArticle(entry.id);
 if(!photo)return fallback;
 const figure=doc.createElement('figure');figure.className='discover-photo';figure.dataset.photo=key;figure.append(fallback);
 const img=doc.createElement('img');img.className='discover-photo-image';img.alt=localized(labels[key==='manuscripts'?'example':'photo'],lang);img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.hidden=true;
 const caption=doc.createElement('figcaption');caption.className='discover-photo-credit';caption.hidden=true;
 const note=doc.createElement('span');note.textContent=localized(labels[key==='manuscripts'?'example':'photo'],lang)+' · '+photo.date+' · '+photo.author+' · ';
 const link=(href,text)=>{const a=doc.createElement('a');a.href=href;a.textContent=text;a.target='_blank';a.rel='noopener noreferrer';return a};
 caption.append(note,link(photo.licenseUrl,photo.license),doc.createTextNode(' · '),link(photo.source,localized(labels.source,lang)));
 img.addEventListener('load',()=>{if(!img.naturalWidth)return;img.hidden=false;fallback.style.display='none';caption.hidden=false});
 img.addEventListener('error',()=>{img.hidden=true;fallback.style.display='';caption.hidden=true});
 figure.append(img,caption);img.src=photo.url;return figure;
}
