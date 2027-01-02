// "Understand Al-Fatiha": prototype panel in the Quran page. Quran text,
// translation and commentary stay in three labelled blocks, each with its source.
// Works offline, writes nothing to storage, and never touches Hafiz or Khatm.
import {noorEdition,loadNoorPack,noorPassage,NOOR_EDITIONS} from './noor-sources.mjs';
import {askNoor,NOOR_ASK_MAX} from './noor-answers.mjs';
import {pronunciationWords,fatihaVerseAudio} from './noor-pronunciation.mjs';

const copy={
 fr:{title:'Comprendre Al-Fatiha',trial:'Prototype. Sources lisibles sans connexion.',verse:'Verset',quran:'Texte du Coran',translation:'Traduction du sens',commentary:'Commentaire (tafsir)',notes:'Notes du traducteur',
  quranSource:'Texte Hafs de référence de l’application, inchangé.',source:'Source',version:'version',verbatim:'Texte reproduit sans modification.',commentaryIn:'Lire le commentaire en',choose:'Choisir',
  none:'',planned:'',
  sound:'Prononciation',listen:'Écouter le verset',stop:'Arrêter',listenInfo:'Récitation de Mishary Rashid Alafasy, avec connexion.',soundFail:'L’écoute n’est pas disponible. Vérifie ta connexion.',wordAudio:'L’écoute mot par mot n’est pas encore disponible : les droits sont en cours de vérification.',
  ask:'Demander à Noor',askLabel:'Ta question sur Al-Fatiha',placeholder:'Exemple : que veut dire droit chemin ?',send:'Chercher',found:'Ces passages contiennent tes mots. Noor les montre sans rien ajouter.',foundVerse:'Voici le verset demandé, avec ses sources.',open:'Verset {n}',
  surah:'Choisis un verset pour lire son texte, sa traduction et son commentaire.',unsupported:'Je n’ai pas de source fiable pour répondre à cette question. Je préfère ne pas répondre. Pose-la à un enseignant qualifié.',
  ruling:'Noor ne donne pas de fatwa et ne dit pas ce qui est permis ou interdit. Adresse-toi à un imam ou à un savant qualifié.',distress:'Si tu es en danger, appelle tout de suite les urgences de ton pays (112 en Europe) et parle à une personne de confiance. Tu n’as pas à rester seul avec cela.',empty:'Écris une question courte.',
  failed:'Le contenu n’a pas pu être vérifié. Il n’est donc pas affiché.',retry:'Réessayer',button:'Comprendre'},
 en:{title:'Understand Al-Fatiha',trial:'Prototype. Sources can be read offline.',verse:'Verse',quran:'Quran text',translation:'Translation of the meaning',commentary:'Commentary (tafsir)',notes:'Translator’s notes',
  quranSource:'The application’s reference Hafs text, unchanged.',source:'Source',version:'version',verbatim:'Text reproduced without changes.',commentaryIn:'Read the commentary in',choose:'Choose',
  none:'We have not found this commentary in English. Noor does not translate it automatically.',planned:'',
  sound:'Pronunciation',listen:'Listen to the verse',stop:'Stop',listenInfo:'Recitation by Mishary Rashid Alafasy, online.',soundFail:'Listening is not available. Check your connection.',wordAudio:'Word-by-word listening is not available yet: the rights are being checked.',
  ask:'Ask Noor',askLabel:'Your question about Al-Fatiha',placeholder:'Example: what does straight path mean?',send:'Search',found:'These passages contain your words. Noor shows them without adding anything.',foundVerse:'Here is the verse you asked for, with its sources.',open:'Verse {n}',
  surah:'Choose a verse to read its text, translation and commentary.',unsupported:'I have no reliable source to answer this question, so I would rather not answer. Please ask a qualified teacher.',
  ruling:'Noor does not give fatwas or say what is allowed or forbidden. Please ask an imam or a qualified scholar.',distress:'If you are in danger, call your country’s emergency number now (112 in Europe) and talk to someone you trust. You do not have to face this alone.',empty:'Write a short question.',
  failed:'The content could not be verified, so it is not shown.',retry:'Try again',button:'Understand'},
 tr:{title:'Fâtiha’yı anlamak',trial:'Prototip. Kaynaklar çevrimdışı okunabilir.',verse:'Ayet',quran:'Kur’an metni',translation:'Meal',commentary:'Tefsir',notes:'Çevirmenin notları',
  quranSource:'Uygulamanın referans Hafs metni, değiştirilmeden.',source:'Kaynak',version:'sürüm',verbatim:'Metin değiştirilmeden aktarılmıştır.',commentaryIn:'Tefsiri şu dilde oku',choose:'Seç',
  none:'',planned:'Bu tefsirin Türkçesi var, ancak henüz uygulamaya eklenmedi.',
  sound:'Okunuş',listen:'Ayeti dinle',stop:'Durdur',listenInfo:'Mishary Rashid Alafasy’nin okuyuşu, internetle.',soundFail:'Dinleme kullanılamıyor. Bağlantını kontrol et.',wordAudio:'Kelime kelime dinleme henüz yok: kullanım hakları kontrol ediliyor.',
  ask:'Noor’a sor',askLabel:'Fâtiha hakkındaki sorun',placeholder:'Örnek: doğru yol ne demek?',send:'Ara',found:'Bu bölümlerde yazdığın kelimeler geçiyor. Noor hiçbir şey eklemeden gösterir.',foundVerse:'İstediğin ayet, kaynaklarıyla birlikte.',open:'{n}. ayet',
  surah:'Metnini, mealini ve tefsirini okumak için bir ayet seç.',unsupported:'Bu soruya cevap verecek güvenilir bir kaynağım yok. Bu yüzden cevap vermiyorum. Lütfen ehil bir hocaya sor.',
  ruling:'Noor fetva vermez, neyin helal veya haram olduğunu söylemez. Lütfen bir imama veya ehil bir âlime danış.',distress:'Tehlikedeysen hemen ülkendeki acil numarayı ara (Avrupa ve Türkiye’de 112) ve güvendiğin biriyle konuş. Bununla yalnız kalmak zorunda değilsin.',empty:'Kısa bir soru yaz.',
  failed:'İçerik doğrulanamadı, bu yüzden gösterilmiyor.',retry:'Yeniden dene',button:'Anla'},
 de:{title:'Al-Fatiha verstehen',trial:'Prototyp. Quellen sind offline lesbar.',verse:'Vers',quran:'Korantext',translation:'Übersetzung der Bedeutung',commentary:'Kommentar (Tafsir)',notes:'Anmerkungen der Übersetzung',
  quranSource:'Der Hafs-Referenztext der App, unverändert.',source:'Quelle',version:'Version',verbatim:'Text ohne Änderungen wiedergegeben.',commentaryIn:'Kommentar lesen auf',choose:'Wählen',
  none:'Wir haben diesen Kommentar nicht auf Deutsch gefunden. Noor übersetzt ihn nicht automatisch.',planned:'',
  sound:'Aussprache',listen:'Vers anhören',stop:'Stoppen',listenInfo:'Rezitation von Mishary Rashid Alafasy, mit Internet.',soundFail:'Anhören ist nicht möglich. Prüfe deine Verbindung.',wordAudio:'Wort für Wort anhören ist noch nicht möglich: Die Rechte werden geprüft.',
  ask:'Noor fragen',askLabel:'Deine Frage zu Al-Fatiha',placeholder:'Beispiel: Was bedeutet gerader Weg?',send:'Suchen',found:'Diese Stellen enthalten deine Wörter. Noor zeigt sie, ohne etwas hinzuzufügen.',foundVerse:'Hier ist der gewünschte Vers mit seinen Quellen.',open:'Vers {n}',
  surah:'Wähle einen Vers, um Text, Übersetzung und Kommentar zu lesen.',unsupported:'Ich habe keine verlässliche Quelle für diese Frage und antworte deshalb lieber nicht. Bitte frage eine qualifizierte Lehrperson.',
  ruling:'Noor gibt keine Fatwa und sagt nicht, was erlaubt oder verboten ist. Bitte wende dich an einen Imam oder einen qualifizierten Gelehrten.',distress:'Wenn du in Gefahr bist, rufe sofort den Notruf deines Landes an (112 in Europa) und sprich mit einer Vertrauensperson. Du musst damit nicht allein bleiben.',empty:'Schreibe eine kurze Frage.',
  failed:'Der Inhalt konnte nicht geprüft werden und wird deshalb nicht angezeigt.',retry:'Erneut versuchen',button:'Verstehen'},
 ar:{title:'فهم سورة الفاتحة',trial:'نسخة تجريبية. يمكن قراءة المصادر دون اتصال.',verse:'الآية',quran:'نص القرآن',translation:'ترجمة المعنى',commentary:'التفسير',notes:'ملاحظات المترجم',
  quranSource:'نص حفص المعتمد في التطبيق دون تغيير.',source:'المصدر',version:'الإصدار',verbatim:'نُقل النص دون تعديل.',commentaryIn:'قراءة التفسير بـ',choose:'اختر',
  none:'',planned:'',
  sound:'النطق',listen:'استمع إلى الآية',stop:'إيقاف',listenInfo:'بتلاوة مشاري راشد العفاسي، مع الاتصال بالإنترنت.',soundFail:'الاستماع غير متاح. تحقق من اتصالك.',wordAudio:'الاستماع كلمةً كلمةً غير متاح بعد: يجري التحقق من الحقوق.',
  ask:'اسأل نور',askLabel:'سؤالك عن الفاتحة',placeholder:'مثال: ما معنى الصراط المستقيم؟',send:'بحث',found:'هذه المقاطع تحتوي على كلماتك. يعرضها نور دون أي إضافة.',foundVerse:'هذه الآية المطلوبة مع مصادرها.',open:'الآية {n}',
  surah:'اختر آية لقراءة نصها وتفسيرها.',unsupported:'ليس لديّ مصدر موثوق للإجابة عن هذا السؤال، لذلك أفضّل عدم الإجابة. اسأل معلّمًا مؤهلًا.',
  ruling:'لا يصدر نور فتاوى ولا يبيّن الحلال والحرام. ارجع إلى إمام أو عالم مؤهل.',distress:'إذا كنت في خطر فاتصل فورًا برقم الطوارئ في بلدك (112 في أوروبا) وتحدث إلى شخص تثق به. لست مضطرًا إلى مواجهة هذا وحدك.',empty:'اكتب سؤالًا قصيرًا.',
  failed:'تعذّر التحقق من المحتوى، لذلك لا يُعرض.',retry:'إعادة المحاولة',button:'فهم الآية'}
};
export const NOOR_TAFSIR_COPY=copy;
const LANGUAGE_NAMES={fr:'Français',ar:'العربية'};
const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children);return node};
const inLanguage=(node,lang)=>{node.lang=lang;node.dir=lang==='ar'?'rtl':'ltr';return node};

export function mountNoorTafsir({section=document.getElementById('quran'),verses=document.getElementById('verses'),loader=loadNoorPack,audioFactory=()=>new Audio()}={}){
 if(!section||!verses||document.getElementById('noor-tafsir'))return null;
 const packs=new Map(),loading=new Map();
 let aya=1,commentaryLang=null,player=null,turn=0,answer=null,question='';
 const lang=()=>{const value=document.getElementById('app-language')?.value||localStorage.getItem('deen-app-language');return Object.hasOwn(copy,value)?value:'fr'};
 const t=(key,n)=>copy[lang()][key].replace('{n}',n);
 const panel=el('details',{id:'noor-tafsir'}),summary=el('summary'),body=el('div');
 panel.append(summary,body);verses.before(panel);
 // A pack that fails is asked again on retry; a valid one is kept for the session.
 const load=entry=>{
  if(!entry)return Promise.resolve(null);
  if(!loading.has(entry.key))loading.set(entry.key,loader(entry).then(pack=>{packs.set(entry.key,pack);return pack},error=>{loading.delete(entry.key);throw error}));
  return loading.get(entry.key);
 };
 const shown=()=>({quran:noorEdition('quran','ar'),translation:noorEdition('translation',lang()),commentary:noorEdition('commentary',commentaryLang??lang())});
 const passage=(entry,n)=>entry?noorPassage(packs.get(entry.key),1,n):null;
 function stopSound(){if(!player)return;const old=player;player=null;old.onended=old.onerror=null;old.pause();syncSound()}
 function syncSound(message=''){const b=body.querySelector('#noor-listen');if(!b)return;b.textContent=player?t('stop'):t('listen');body.querySelector('#noor-sound-status').textContent=message}
 async function listen(){
  if(player){stopSound();return}
  const pause=document.getElementById('recite-pause');if(pause&&!pause.disabled)pause.click();
  const mine=player=audioFactory();mine.src=fatihaVerseAudio(aya);
  const fail=()=>{if(player===mine){stopSound();syncSound(t('soundFail'))}};
  mine.onended=()=>{if(player===mine)stopSound()};mine.onerror=fail;syncSound();
  try{await mine.play();if(player!==mine)mine.pause()}catch{fail()}
 }
 function credit(entry){
  return el('small',{},t('source')+(lang()==='fr'?' : ':': ')+[...new Set([entry.title,entry.publisher])].join(' · ')+' · ',el('a',{href:entry.url,target:'_blank',rel:'noopener noreferrer',textContent:entry.source}),' · '+t('version')+' '+entry.version+'. '+t('verbatim'));
 }
 function layer(kind,title,...children){const box=el('section',{className:'noor-layer'},el('h3',{textContent:title}),...children);box.dataset.layer=kind;return box}
 function commentaryLayer(entry){
  const text=passage(entry,aya),box=layer('commentary',t('commentary'));
  if(text)box.append(inLanguage(el('p',{className:'noor-text',textContent:text.text}),entry.lang),credit(entry));
  else box.append(el('p',{className:'noor-note',textContent:NOOR_EDITIONS.some(e=>e.kind==='commentary'&&e.lang===lang()&&e.status==='planned')?t('planned'):t('none')}));
  const choice=el('select',{id:'noor-commentary-language'});
  if(!entry)choice.append(new Option(t('choose'),''));
  for(const e of NOOR_EDITIONS)if(e.kind==='commentary'&&e.status==='ready')choice.append(new Option(LANGUAGE_NAMES[e.lang],e.lang));
  choice.value=entry?.lang??'';choice.onchange=()=>{commentaryLang=choice.value||null;answer=null;void show('noor-commentary-language')};
  box.append(el('label',{className:'noor-row'},t('commentaryIn')+' ',choice));
  return box;
 }
 function askLayer(){
  const input=el('input',{id:'noor-tafsir-question',maxLength:NOOR_ASK_MAX,placeholder:t('placeholder'),value:question,autocomplete:'off'});
  input.setAttribute('aria-label',t('askLabel'));input.oninput=()=>{question=input.value};
  const out=el('div',{id:'noor-tafsir-answer'});out.setAttribute('role','status');
  const form=el('form',{className:'noor-row'},input,el('button',{className:'outline',textContent:t('send')}));
  form.onsubmit=event=>{event.preventDefault();question=input.value;const {translation,commentary}=shown();
   answer=askNoor(question,Array.from({length:7},(_,i)=>({aya:i+1,texts:[translation,commentary].map(e=>passage(e,i+1)).filter(Boolean).flatMap(p=>[p.text,p.notes??''])})));
   renderAnswer(out)};
  renderAnswer(out);
  return layer('ask',t('ask'),form,out);
 }
 function renderAnswer(out){
  out.replaceChildren();if(!answer)return;
  out.dataset.kind=answer.kind;
  out.append(el('p',{textContent:answer.kind==='passage'?t(answer.words.length?'found':'foundVerse'):t(answer.kind)}));
  if(answer.kind==='passage')out.append(el('div',{className:'noor-row'},...answer.verses.map(n=>el('button',{type:'button',className:'outline',textContent:t('open',n),onclick:()=>{openVerse(n)}}))));
 }
 function render(focus){
  const {quran,translation,commentary}=shown(),arabic=passage(quran,aya),meaning=passage(translation,aya);
  stopSound();
  const choose=el('select',{id:'noor-verse'});for(let n=1;n<=7;n++)choose.append(new Option('1:'+n,n));
  choose.value=String(aya);choose.onchange=()=>{aya=Number(choose.value);render('noor-verse')};
  const listenButton=el('button',{type:'button',id:'noor-listen',className:'outline',textContent:t('listen'),onclick:()=>void listen()}),soundStatus=el('p',{id:'noor-sound-status',className:'noor-note'});soundStatus.setAttribute('role','status');
  const list=inLanguage(el('ol',{className:'noor-words'},...pronunciationWords(arabic.text).map(word=>el('li',{textContent:word}))),'ar');
  body.replaceChildren(el('p',{className:'noor-note',textContent:t('trial')}),el('label',{className:'noor-row'},t('verse')+' ',choose),
   layer('quran',t('quran')+' · 1:'+aya,inLanguage(el('p',{className:'noor-verse',textContent:arabic.text}),'ar'),el('small',{textContent:t('quranSource')})),
   ...(meaning?[layer('translation',t('translation'),inLanguage(el('p',{className:'noor-text',textContent:meaning.text}),translation.lang),
    ...(meaning.notes?[el('details',{},el('summary',{textContent:t('notes')}),inLanguage(el('p',{className:'noor-text',textContent:meaning.notes}),translation.lang))]:[]),credit(translation))]:[]),
   commentaryLayer(commentary),
   layer('sound',t('sound'),list,el('div',{className:'noor-row'},listenButton),el('p',{className:'noor-note',textContent:t('listenInfo')+' '+t('wordAudio')}),soundStatus),
   askLayer());
  if(focus)document.getElementById(focus)?.focus({preventScroll:true});
 }
 async function show(focus){
  const mine=++turn;
  try{await Promise.all(Object.values(shown()).map(load));if(mine===turn)render(focus)}
  catch{if(mine===turn){stopSound();body.replaceChildren(el('p',{textContent:t('failed'),id:'noor-tafsir-failed'}),el('button',{type:'button',className:'outline',textContent:t('retry'),onclick:()=>void show()}))}}
 }
 function openVerse(n){aya=n;panel.open=true;void show('noor-verse').then(()=>panel.scrollIntoView({block:'start'}))}
 function decorate(){
  for(const card of verses.querySelectorAll('.quran-ayah')){
   const n=Number(card.id.match(/^ayah-1-([1-7])$/)?.[1]),actions=card.querySelector('.quran-actions');
   if(!n||!actions)continue;
   let button=actions.querySelector('.noor-understand');
   if(!button){button=el('button',{type:'button',className:'noor-understand',onclick:()=>openVerse(n)});actions.append(button)}
   if(button.textContent!==t('button'))button.textContent=t('button');
  }
 }
 function translate(){summary.textContent='📖 '+t('title');answer=null;decorate();if(panel.open)void show()}
 panel.addEventListener('toggle',()=>{if(panel.open){if(!body.childElementCount)void show()}else stopSound()});
 new MutationObserver(decorate).observe(verses,{childList:true});
 // Never keep playing under another page, another player or the microphone.
 new MutationObserver(()=>{if(section.hidden)stopSound()}).observe(section,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('click',event=>{if(player&&!panel.contains(event.target))stopSound()},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound()});
 window.addEventListener('deen-language-changed',translate);
 document.getElementById('app-language')?.addEventListener('change',()=>queueMicrotask(translate));
 translate();
 return {openVerse,stop:stopSound};
}
if(globalThis.document?.getElementById('quran'))mountNoorTafsir();
