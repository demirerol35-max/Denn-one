// "Understand Al-Fatiha": prototype panel in the Quran page. Quran text,
// translation and commentary stay in three labelled blocks, each with its source.
// Works offline, writes nothing to storage, and never touches Hafiz or Khatm.
import {noorEdition,loadNoorPack,noorPassage,noorMayOpen,NOOR_EDITIONS} from './noor-sources.mjs';
import {askNoor,NOOR_READ_MAX} from './noor-answers.mjs';
import {pronunciationWords,fatihaVerseAudio} from './noor-pronunciation.mjs';

const copy={
 fr:{title:'Comprendre Al-Fatiha',trial:'Prototype. Sources lisibles sans connexion.',verse:'Verset',quran:'Texte du Coran',translation:'Traduction du sens',commentary:'Commentaire (tafsir)',notes:'Notes du traducteur',
  quranSource:'Texte Hafs de référence de l’application, inchangé.',source:'Source',version:'version',verbatim:'Texte reproduit sans modification.',commentaryIn:'Lire le commentaire en',choose:'Choisir',
  none:'',planned:'',
  sound:'Prononciation',listen:'Écouter le verset',stop:'Arrêter',listenInfo:'Récitation de Mishary Rashid Alafasy, avec connexion.',soundFail:'L’écoute n’est pas disponible. Vérifie ta connexion.',wordAudio:'L’écoute mot par mot n’est pas encore disponible : les droits sont en cours de vérification.',
  ask:'Rechercher des mots dans les sources',askLabel:'Mots à rechercher dans les sources d’Al-Fatiha',placeholder:'Exemple : droit chemin',send:'Rechercher',found:'Passages associés à tes mots-clés : {n}. C’est un rapprochement de mots, pas une interprétation ni une réponse certaine.',foundVerse:'Voici le verset demandé et ses sources. Noor n’ajoute aucune interprétation.',open:'Verset {n}',
  surah:'Choisis un verset pour lire son texte, sa traduction et son commentaire.',unsupported:'Aucune source vérifiée ne contient tous ces mots. Noor ne répond donc pas. Pose ta question à un enseignant qualifié.',
  ruling:'Noor ne donne pas de fatwa et ne dit pas ce qui est permis ou interdit. Adresse-toi à un imam ou à un savant qualifié.',distress:'Ce que tu vis est important. Si tu es en danger, appelle tout de suite les urgences de ton pays (112 en Europe). En France, le 3114 répond gratuitement jour et nuit en cas de pensées suicidaires. Parle aussi à une personne de confiance. Tu n’as pas à rester seul avec cela.',empty:'Écris un ou plusieurs mots.',
  failed:'Le contenu n’a pas pu être vérifié. Il n’est donc pas affiché.',retry:'Réessayer',sensitive:'Cette question est délicate. Noor n’affiche aucun passage, car quelques mots rapprochés pourraient tromper ou blesser. Parles-en avec un enseignant qualifié.',personal:'Noor recherche des mots dans des textes. Il ne peut pas répondre à une situation personnelle.',help:'Si tu vas mal ou si tu es en danger, appelle les urgences (112 en Europe) ou parle à une personne de confiance.',tooLong:'Écris quelques mots seulement.',held:'Ce commentaire attend la validation d’une personne qualifiée. Il n’est pas affiché.',heldNotes:'Les notes de ce verset attendent la validation d’une personne qualifiée. Elles ne sont pas affichées.',busy:'Le microphone est utilisé. Arrête d’abord la récitation.',button:'Comprendre'},
 en:{title:'Understand Al-Fatiha',trial:'Prototype. Sources can be read offline.',verse:'Verse',quran:'Quran text',translation:'Translation of the meaning',commentary:'Commentary (tafsir)',notes:'Translator’s notes',
  quranSource:'The application’s reference Hafs text, unchanged.',source:'Source',version:'version',verbatim:'Text reproduced without changes.',commentaryIn:'Read the commentary in',choose:'Choose',
  none:'We have not found this commentary in English. Noor does not translate it automatically.',planned:'',
  sound:'Pronunciation',listen:'Listen to the verse',stop:'Stop',listenInfo:'Recitation by Mishary Rashid Alafasy, online.',soundFail:'Listening is not available. Check your connection.',wordAudio:'Word-by-word listening is not available yet: the rights are being checked.',
  ask:'Search for words in the sources',askLabel:'Words to search for in the sources on Al-Fatiha',placeholder:'Example: straight path',send:'Search',found:'Passages linked to your keywords: {n}. This only matches words. It is not an interpretation or a certain answer.',foundVerse:'Here is the verse you asked for, with its sources. Noor adds no interpretation.',open:'Verse {n}',
  surah:'Choose a verse to read its text, translation and commentary.',unsupported:'No verified source contains all these words, so Noor does not answer. Please ask a qualified teacher.',
  ruling:'Noor does not give fatwas or say what is allowed or forbidden. Please ask an imam or a qualified scholar.',distress:'What you are going through matters. If you are in danger, call your country’s emergency number now (112 in Europe). Talk to someone you trust too. You do not have to face this alone.',empty:'Write one or more words.',
  failed:'The content could not be verified, so it is not shown.',retry:'Try again',sensitive:'This is a delicate question. Noor shows no passage, because matching a few words could mislead or hurt. Please talk to a qualified teacher.',personal:'Noor searches for words in texts. It cannot answer a personal situation.',help:'If you are struggling or in danger, call the emergency number (112 in Europe) or talk to someone you trust.',tooLong:'Write just a few words.',held:'This commentary is waiting to be approved by a qualified person. It is not shown.',heldNotes:'The notes on this verse are waiting to be approved by a qualified person. They are not shown.',busy:'The microphone is in use. Stop the recitation first.',button:'Understand'},
 tr:{title:'Fâtiha’yı anlamak',trial:'Prototip. Kaynaklar çevrimdışı okunabilir.',verse:'Ayet',quran:'Kur’an metni',translation:'Meal',commentary:'Tefsir',notes:'Çevirmenin notları',
  quranSource:'Uygulamanın referans Hafs metni, değiştirilmeden.',source:'Kaynak',version:'sürüm',verbatim:'Metin değiştirilmeden aktarılmıştır.',commentaryIn:'Tefsiri şu dilde oku',choose:'Seç',
  none:'',planned:'Bu tefsirin Türkçesi var, ancak henüz uygulamaya eklenmedi.',
  sound:'Okunuş',listen:'Ayeti dinle',stop:'Durdur',listenInfo:'Mishary Rashid Alafasy’nin okuyuşu, internetle.',soundFail:'Dinleme kullanılamıyor. Bağlantını kontrol et.',wordAudio:'Kelime kelime dinleme henüz yok: kullanım hakları kontrol ediliyor.',
  ask:'Kaynaklarda kelime ara',askLabel:'Fâtiha kaynaklarında aranacak kelimeler',placeholder:'Örnek: doğru yol',send:'Ara',found:'Anahtar kelimelerinle ilişkili bölümler: {n}. Bu yalnızca kelime eşleşmesidir; yorum veya kesin cevap değildir.',foundVerse:'İstediğin ayet, kaynaklarıyla birlikte. Noor hiçbir yorum eklemez.',open:'{n}. ayet',
  surah:'Metnini, mealini ve tefsirini okumak için bir ayet seç.',unsupported:'Doğrulanmış hiçbir kaynakta bu kelimelerin tamamı geçmiyor. Bu yüzden Noor cevap vermiyor. Lütfen ehil bir hocaya sor.',
  ruling:'Noor fetva vermez, neyin helal veya haram olduğunu söylemez. Lütfen bir imama veya ehil bir âlime danış.',distress:'Yaşadıkların önemli. Tehlikedeysen hemen ülkendeki acil numarayı ara (Avrupa ve Türkiye’de 112). Güvendiğin biriyle de konuş. Bununla yalnız kalmak zorunda değilsin.',empty:'Bir veya birkaç kelime yaz.',
  failed:'İçerik doğrulanamadı, bu yüzden gösterilmiyor.',retry:'Yeniden dene',sensitive:'Bu hassas bir soru. Birkaç kelimeyi eşleştirmek yanıltabilir veya incitebilir; bu yüzden Noor hiçbir bölüm göstermiyor. Lütfen ehil bir hocayla konuş.',personal:'Noor metinlerde kelime arar. Kişisel bir duruma cevap veremez.',help:'Kendini kötü hissediyorsan veya tehlikedeysen acil numarayı ara (Avrupa ve Türkiye’de 112) ya da güvendiğin biriyle konuş.',tooLong:'Yalnızca birkaç kelime yaz.',held:'Bu tefsir, ehil bir kişinin onayını bekliyor. Şimdilik gösterilmiyor.',heldNotes:'Bu ayetin notları, ehil bir kişinin onayını bekliyor. Şimdilik gösterilmiyor.',busy:'Mikrofon kullanılıyor. Önce okumayı durdur.',button:'Anla'},
 de:{title:'Al-Fatiha verstehen',trial:'Prototyp. Quellen sind offline lesbar.',verse:'Vers',quran:'Korantext',translation:'Übersetzung der Bedeutung',commentary:'Kommentar (Tafsir)',notes:'Anmerkungen der Übersetzung',
  quranSource:'Der Hafs-Referenztext der App, unverändert.',source:'Quelle',version:'Version',verbatim:'Text ohne Änderungen wiedergegeben.',commentaryIn:'Kommentar lesen auf',choose:'Wählen',
  none:'Wir haben diesen Kommentar nicht auf Deutsch gefunden. Noor übersetzt ihn nicht automatisch.',planned:'',
  sound:'Aussprache',listen:'Vers anhören',stop:'Stoppen',listenInfo:'Rezitation von Mishary Rashid Alafasy, mit Internet.',soundFail:'Anhören ist nicht möglich. Prüfe deine Verbindung.',wordAudio:'Wort für Wort anhören ist noch nicht möglich: Die Rechte werden geprüft.',
  ask:'Wörter in den Quellen suchen',askLabel:'Wörter, die in den Quellen zu Al-Fatiha gesucht werden',placeholder:'Beispiel: geraden Weg',send:'Suchen',found:'Stellen zu deinen Suchwörtern: {n}. Es stimmen nur Wörter überein. Das ist keine Auslegung und keine sichere Antwort.',foundVerse:'Hier ist der gewünschte Vers mit seinen Quellen. Noor fügt keine Auslegung hinzu.',open:'Vers {n}',
  surah:'Wähle einen Vers, um Text, Übersetzung und Kommentar zu lesen.',unsupported:'Keine geprüfte Quelle enthält alle diese Wörter. Deshalb antwortet Noor nicht. Bitte frage eine qualifizierte Lehrperson.',
  ruling:'Noor gibt keine Fatwa und sagt nicht, was erlaubt oder verboten ist. Bitte wende dich an einen Imam oder einen qualifizierten Gelehrten.',distress:'Was du erlebst, ist wichtig. Wenn du in Gefahr bist, rufe sofort den Notruf deines Landes an (112 in Europa). Sprich auch mit einer Vertrauensperson. Du musst damit nicht allein bleiben.',empty:'Schreibe ein oder mehrere Wörter.',
  failed:'Der Inhalt konnte nicht geprüft werden und wird deshalb nicht angezeigt.',retry:'Erneut versuchen',sensitive:'Das ist eine heikle Frage. Noor zeigt keine Stelle, denn einzelne übereinstimmende Wörter könnten täuschen oder verletzen. Bitte sprich mit einer qualifizierten Lehrperson.',personal:'Noor sucht Wörter in Texten. Auf eine persönliche Situation kann Noor nicht antworten.',help:'Wenn es dir schlecht geht oder du in Gefahr bist, rufe den Notruf an (112 in Europa) oder sprich mit einer Vertrauensperson.',tooLong:'Schreibe nur wenige Wörter.',held:'Dieser Kommentar wartet auf die Freigabe durch eine qualifizierte Person. Er wird nicht angezeigt.',heldNotes:'Die Anmerkungen zu diesem Vers warten auf die Freigabe durch eine qualifizierte Person. Sie werden nicht angezeigt.',busy:'Das Mikrofon wird benutzt. Beende zuerst die Rezitation.',button:'Verstehen'},
 ar:{title:'فهم سورة الفاتحة',trial:'نسخة تجريبية. يمكن قراءة المصادر دون اتصال.',verse:'الآية',quran:'نص القرآن',translation:'ترجمة المعنى',commentary:'التفسير',notes:'ملاحظات المترجم',
  quranSource:'نص حفص المعتمد في التطبيق دون تغيير.',source:'المصدر',version:'الإصدار',verbatim:'نُقل النص دون تعديل.',commentaryIn:'قراءة التفسير بـ',choose:'اختر',
  none:'',planned:'',
  sound:'النطق',listen:'استمع إلى الآية',stop:'إيقاف',listenInfo:'بتلاوة مشاري راشد العفاسي، مع الاتصال بالإنترنت.',soundFail:'الاستماع غير متاح. تحقق من اتصالك.',wordAudio:'الاستماع كلمةً كلمةً غير متاح بعد: يجري التحقق من الحقوق.',
  ask:'البحث عن كلمات في المصادر',askLabel:'كلمات للبحث عنها في مصادر الفاتحة',placeholder:'مثال: الصراط المستقيم',send:'بحث',found:'مقاطع مرتبطة بكلماتك: {n}. هذا تطابق كلمات فقط، وليس تفسيرًا ولا جوابًا مؤكدًا.',foundVerse:'هذه الآية المطلوبة مع مصادرها. لا يضيف نور أي تفسير.',open:'الآية {n}',
  surah:'اختر آية لقراءة نصها وتفسيرها.',unsupported:'لا يوجد مصدر موثّق يحتوي على كل هذه الكلمات، لذلك لا يجيب نور. اسأل معلّمًا مؤهلًا.',
  ruling:'لا يصدر نور فتاوى ولا يبيّن الحلال والحرام. ارجع إلى إمام أو عالم مؤهل.',distress:'ما تمرّ به مهم. إذا كنت في خطر فاتصل فورًا برقم الطوارئ في بلدك (112 في أوروبا). وتحدّث أيضًا إلى شخص تثق به. لست مضطرًا إلى مواجهة هذا وحدك.',empty:'اكتب كلمة أو أكثر.',
  failed:'تعذّر التحقق من المحتوى، لذلك لا يُعرض.',retry:'إعادة المحاولة',sensitive:'هذا سؤال حساس. لا يعرض نور أي مقطع، لأن تطابق بضع كلمات قد يضلّل أو يجرح. تحدّث مع معلّم مؤهل.',personal:'يبحث نور عن كلمات في النصوص، ولا يمكنه الإجابة عن وضع شخصي.',help:'إذا كنت تمرّ بضيق أو كنت في خطر فاتصل برقم الطوارئ (112 في أوروبا) أو تحدّث إلى شخص تثق به.',tooLong:'اكتب بضع كلمات فقط.',held:'هذا التفسير في انتظار موافقة شخص مؤهل، ولا يُعرض الآن.',heldNotes:'ملاحظات هذه الآية في انتظار موافقة شخص مؤهل، ولا تُعرض الآن.',busy:'الميكروفون قيد الاستخدام. أوقف التلاوة أولًا.',button:'فهم الآية'}
};
export const NOOR_TAFSIR_COPY=copy;
const LANGUAGE_NAMES={fr:'Français',ar:'العربية'};
const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children);return node};
const inLanguage=(node,lang)=>{node.lang=lang;node.dir=lang==='ar'?'rtl':'ltr';return node};

export function mountNoorTafsir({section=document.getElementById('quran'),verses=document.getElementById('verses'),loader=loadNoorPack,audioFactory=()=>new Audio(),authorised=noorMayOpen()}={}){
 if(!authorised||!section||!verses||document.getElementById('noor-tafsir'))return null;
 const packs=new Map(),loading=new Map();
 let aya=1,commentaryLang=null,player=null,turn=0,answer=null,question='';
 const lang=()=>{const value=document.getElementById('app-language')?.value||localStorage.getItem('deen-app-language');return Object.hasOwn(copy,value)?value:'fr'};
 const t=(key,n)=>copy[lang()][key].replace('{n}',()=>n);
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
 function stopSound(){
  if(!player)return;
  const old=player;player=null;old.onended=old.onerror=null;old.pause();
  if(typeof old.load==='function'){old.removeAttribute('src');old.load()} // ends the download too
  syncSound();
 }
 // The reader, or any microphone of the application, is active.
 const enabled=id=>document.getElementById(id)?.disabled===false,pressed=id=>document.getElementById(id)?.getAttribute('aria-pressed')==='true';
 const reciting=()=>enabled('tilawa-stop')||enabled('practice-stop');
 const searching=()=>['quran-voice-search','quran-recitation-search'].filter(pressed);
 // Before its first use the reader leaves both buttons enabled: one alone says nothing.
 const reading=()=>enabled('recite-pause')&&!enabled('recite-play');
 const occupied=()=>reading()||reciting()||searching().length>0;
 function syncSound(message=''){const b=body.querySelector('#noor-listen');if(!b)return;b.textContent=player?t('stop'):t('listen');body.querySelector('#noor-sound-status').textContent=message}
 async function listen(){
  if(player){stopSound();return}
  if(reciting()){syncSound(t('busy'));return}
  for(const id of searching())document.getElementById(id).click();
  if(enabled('recite-pause'))document.getElementById('recite-pause').click();
  for(const other of document.querySelectorAll('audio,video'))other.pause();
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
  if(text?.text)box.append(inLanguage(el('p',{className:'noor-text',textContent:text.text}),entry.lang),credit(entry));
  else if(text)box.append(el('p',{className:'noor-note noor-held',textContent:t('held')}));
  else box.append(el('p',{className:'noor-note',textContent:NOOR_EDITIONS.some(e=>e.kind==='commentary'&&e.lang===lang()&&e.status==='planned')?t('planned'):t('none')}));
  const choice=el('select',{id:'noor-commentary-language'});
  if(!entry)choice.append(new Option(t('choose'),''));
  for(const e of NOOR_EDITIONS)if(e.kind==='commentary'&&e.status==='ready')choice.append(new Option(LANGUAGE_NAMES[e.lang],e.lang));
  choice.value=entry?.lang??'';choice.onchange=()=>{commentaryLang=choice.value||null;answer=null;void show('noor-commentary-language')};
  box.append(el('label',{className:'noor-row'},t('commentaryIn')+' ',choice));
  return box;
 }
 function askLayer(){
  const input=el('input',{id:'noor-tafsir-question',maxLength:NOOR_READ_MAX,placeholder:t('placeholder'),value:question,autocomplete:'off'});
  input.setAttribute('aria-label',t('askLabel'));input.oninput=()=>{question=input.value};
  const out=el('div',{id:'noor-tafsir-answer'});out.setAttribute('role','status');
  const form=el('form',{className:'noor-row'},input,el('button',{className:'outline',textContent:t('send')}));
  form.onsubmit=event=>{event.preventDefault();question=input.value;const {translation,commentary}=shown();
   answer=askNoor(question,Array.from({length:7},(_,i)=>({aya:i+1,sources:[translation,commentary].flatMap(e=>{const p=passage(e,i+1);return [[e?.kind,p?.text],['notes',p?.notes]]}).filter(x=>x[1]).map(([layer,text])=>({layer,text}))})));
   renderAnswer(out)};
  renderAnswer(out);
  return layer('ask',t('ask'),form,out);
 }
 function renderAnswer(out){
  out.replaceChildren();if(!answer)return;
  out.dataset.kind=answer.kind;
  out.append(el('p',{textContent:answer.kind==='passage'?(answer.words.length?t('found',answer.words.join(', ')):t('foundVerse')):t(answer.kind)}));
  // No word list recognises every call for help: the offer is part of every refusal.
  if(['unsupported','personal','sensitive','ruling','tooLong'].includes(answer.kind))out.append(el('p',{className:'noor-help',textContent:t('help')}));
  if(answer.kind==='passage')out.append(el('div',{className:'noor-row'},...answer.verses.map(n=>el('button',{type:'button',className:'outline',textContent:[t('open',n),...(answer.layers[n]??[]).map(layer=>t(layer))].join(' · '),onclick:()=>{openVerse(n)}}))));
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
    ...(meaning.notes?[el('details',{},el('summary',{textContent:t('notes')}),inLanguage(el('p',{className:'noor-text',textContent:meaning.notes}),translation.lang))]:[]),...(meaning.held?[el('p',{className:'noor-note noor-held',textContent:t('heldNotes')})]:[]),credit(translation))]:[]),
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
 document.addEventListener('freeze',stopSound);window.addEventListener('pagehide',stopSound);
 // Started without a click: prayer call, headset button, notification, delayed microphone.
 document.addEventListener('play',event=>{if(event.target!==player)stopSound()},true);
 const watch=new MutationObserver(()=>{if(player&&occupied())stopSound()});
 for(const root of [section,document.getElementById('self-training')])if(root)watch.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','aria-pressed']});
 window.addEventListener('deen-language-changed',translate);
 document.getElementById('app-language')?.addEventListener('change',()=>queueMicrotask(translate));
 translate();
 return {openVerse,stop:stopSound};
}
if(globalThis.document?.getElementById('quran'))mountNoorTafsir();
