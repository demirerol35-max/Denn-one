// Restore the alphabet and localize the reorganized sections without network or storage.
export const ARABIC_LETTERS=Object.freeze([["ا","Alif","ألف"],["ب","Bāʾ","باء"],["ت","Tāʾ","تاء"],["ث","Thāʾ","ثاء"],["ج","Jīm","جيم"],["ح","Ḥāʾ","حاء"],["خ","Khāʾ","خاء"],["د","Dāl","دال"],["ذ","Dhāl","ذال"],["ر","Rāʾ","راء"],["ز","Zāy","زاي"],["س","Sīn","سين"],["ش","Shīn","شين"],["ص","Ṣād","صاد"],["ض","Ḍād","ضاد"],["ط","Ṭāʾ","طاء"],["ظ","Ẓāʾ","ظاء"],["ع","ʿAyn","عين"],["غ","Ghayn","غين"],["ف","Fāʾ","فاء"],["ق","Qāf","قاف"],["ك","Kāf","كاف"],["ل","Lām","لام"],["م","Mīm","ميم"],["ن","Nūn","نون"],["ه","Hāʾ","هاء"],["و","Wāw","واو"],["ي","Yāʾ","ياء"]].map(Object.freeze));
export const LEARNING_LABELS=Object.freeze({"fr":["Apprendre l’arabe","Réglages des prières et notifications","Touchez une lettre pour afficher son nom. La transcription est une aide et ne remplace pas un enseignant.","Choisissez une lettre."],"en":["Learn Arabic","Prayer and notification settings","Tap a letter to see its name. Transliteration is a reading aid, not a substitute for a teacher.","Choose a letter."],"tr":["Arapça öğren","Namaz ve bildirim ayarları","Adını görmek için bir harfe dokunun. Çeviri yazı, öğretmenin yerini tutmaz.","Bir harf seçin."],"de":["Arabisch lernen","Gebets- und Benachrichtigungseinstellungen","Tippen Sie auf einen Buchstaben, um seinen Namen zu sehen. Umschrift ist eine Lesehilfe und ersetzt keine Lehrkraft.","Wählen Sie einen Buchstaben."],"ar":["تعلم العربية","إعدادات الصلاة والإشعارات","اضغط على حرف لعرض اسمه. الكتابة الصوتية وسيلة مساعدة ولا تغني عن المعلم.","اختر حرفًا."]});
export function mountLearningLayout(doc){
 const grid=doc.getElementById('alphabet-grid'),result=doc.getElementById('letter-result');
 if(!grid||!result||grid.dataset.learningReady==='true')return;
 grid.dataset.learningReady='true';let selected=-1;
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const buttons=ARABIC_LETTERS.map(([letter],index)=>{
  const button=doc.createElement('button');button.type='button';button.className='outline';button.lang='ar';button.dir='rtl';button.textContent=letter;
  button.addEventListener('click',()=>{selected=index;render()});return button;
 });
 grid.replaceChildren(...buttons);
 function render(){
  const language=lang(),w=LEARNING_LABELS[language]||LEARNING_LABELS.fr;
  for(const [id,value] of [['deen-learning-title',w[0]],['deen-prayer-settings-title',w[1]],['deen-alphabet-intro',w[2]]]){const n=doc.getElementById(id);if(n)n.textContent=value}
  buttons.forEach((b,i)=>{const [letter,latin,arabic]=ARABIC_LETTERS[i];b.setAttribute('aria-label',language==='ar'?arabic:letter+' — '+latin);b.setAttribute('aria-pressed',String(i===selected))});
  if(selected<0){result.textContent=w[3];return}
  const [letter,latin,arabic]=ARABIC_LETTERS[selected],label=doc.createElement('span');label.lang='ar';label.dir='rtl';label.textContent=letter+' — '+arabic;result.replaceChildren(label);
  if(language!=='ar'){const reading=doc.createElement('span');reading.dir='ltr';reading.textContent=' · '+latin;result.append(reading)}
 }
 new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});render();
}
