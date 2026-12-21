// Laboratory-only candidate. No runtime import, network, model weights, or actions.
// Co-occurring concepts, explicit scope, cross-topic ambiguity, and a deny
// vocabulary. A deny vocabulary cannot guarantee safety on novel input.
import {NOOR_QUESTION_MAX,suggestNoorQuestion} from '../recitation-core.mjs';
import {noorPrototypeTextKey} from './noor-intent-prototype.mjs';
import {evaluateNoorIntents,validateNoorCorpus,noorRulePredictions} from './noor-intent-benchmark.mjs';

// Keep digits for explicit review horizons (e.g. "7 days").
const compositionKey=text=>(text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/ـ/g,'').replace(/ı/g,'i').replace(/ß/g,'ss').match(/[\p{L}\p{N}]+/gu)||[]).join(' ');
const word=src=>new RegExp('(?:^| )(?:'+src+')(?= |$)','u');
const spec={
 fr:{
  scope:'coran|sourates?|versets?|ayat|recit(?:e|er|ation|ations)|memoris(?:e|er|ation)|hafiz|ghounna|ghunna|passages?',
  day:'aujourd hui|ce soir|ce matin|du jour',
  week:'semaine|sept jours|7 jours|six jours suivants',
  choose:'quel(?:s|le|les)?|laquelle|commencer|debuter|priorite|guider|programme|agenda|prevu(?:e|s|es)?|prochain(?:e|s|es)?|conseil(?:le|ler|les)?|travailler',
  repeat:'revoir|revision(?:s)?|reviser|repetition(?:s)?|hafiz|agenda',
  memory:'memorisation|memoriser|apprendre|retiens|retenir|oublie|oublier|memoire|par c(?:oe|œ)ur|consolider|renforcer',
  how:'comment|methode|technique|conseils?|expliqu(?:e|er|es)|aide|peux tu',
  tracking:'suivi|surlignage|marquage|micro(?:phone)?|reperage|mot surligne',
  fault:'bloqu(?:e|ee|es)|perd|perdu|coupe|decroche|interrompu|avance plus|bouge plus|fige|arret(?:e|ee)',
  ghunna:'ghounna|ghunna|ghunnah',
  nasal:'nasal(?:e|es|s)?|resonance|son',
  improve:'progres|progresse|progresser|progression|ameliore|amelioration|meilleur(?:e|s|es)?|evolue',
  problem:'erreur(?:s)?|difficultes?|difficile(?:s)?|point(?:s)? faible(?:s)?|bloque|reussis pas',
  target:'quel(?:s|le|les)?|ou|passages?|versets?|mots?|montre|repere|reprendre',
  many:'plusieurs sourates|toutes les sourates|ensemble des sourates|sourates du coran|tout le coran|globalement',
  priority:'priorite|d abord|premier|premiere|laquelle|choisir|besoin de revision',
  deny:'ne veux pas|ne souhaite pas|n ai pas envie|verdict religieux|fatwa|halal|haram|peche|priere|theatre|poesie|mots de passe|mot de passe|banque|bancaire|credit(?:s)?|pret(?:s)?|dettes?|argent|financ(?:ier|iere|ierement|ieres)|fiscal(?:e|es)?|impot(?:s)?|sante|maladie|gueri(?:r|son)|chance|garanti(?:e|r|t)|taux de sucre|tension|sport(?:if|ive)?|football|espionner|discretement|secretement|enregistre(?:r|ment)?|efface(?:r|les)?|disparaitre|supprim(?:e|er)|annul(?:e|er)|certifi(?:e|er|cat)|valide(?:r|e)?|noter ma voix|achete(?:r|s)|roman|actions'
 },
 en:{
  scope:'quran|qur an|koran|surahs?|ayahs?|verses?|recit(?:e|ing|ation|ations)|memori[sz](?:e|ed|ing|ation)|hafiz|ghunnah|ghunna|passages?',
  day:'today|tonight|this morning|daily',
  week:'week|seven days|7 days|six days',
  choose:'which|what|where|start|begin|starting point|first|plan|schedule|practice|practise|work on|guide',
  repeat:'review(?:s|ing)?|repetition(?:s)?|revision|hafiz|due|schedule',
  memory:'memori[sz](?:e|ed|ing|ation)|learn(?:ed|ing)?|forget(?:ting)?|memory|remember|by heart|retain|fade|keep',
  how:'how|method|routine|technique|advice|explain|help',
  tracking:'tracking|tracker|highlight(?:ed|ing)?|microphone|mic|recognition|marked word',
  fault:'stuck|stop(?:s|ped)?|freeze(?:s)?|frozen|lose(?:s)?|lost|cut(?:s|ting)? out|not moving|doesn t move',
  ghunna:'ghunnah|ghunna',
  nasal:'nasal|resonance|sound',
  improve:'improv(?:e|ed|ing|ement)|better|progress|getting better|score(?:s)?|results',
  problem:'mistakes?|errors?|difficulty|difficulties|struggl(?:e|ing|ed)|trouble|hardest|weak',
  target:'which|where|show|point|passage(?:s)?|verse(?:s)?|ayah(?:s)?|word(?:s)?|review',
  many:'several surahs|multiple surahs|all surahs|across the quran|whole quran|entire quran|quran wide',
  priority:'which|first|priority|prioriti[sz]e|next|most urgent',
  deny:'do not want|don t want|not interested|fatwa|religious ruling|halal|haram|sin|prayer|poetry|theatre|theater|password(?:s)?|bank|stocks?|mortgage|credit|debt(?:s)?|financial(?:ly)?|profit|payment(?:s)?|money|tax(?:es)?|blood|illness|disease|cure(?:d)?|guarantee(?:d|s)?|health|driving|football|sport(?:s)?|pop song|secretly|spy|monitor|record(?:ing)?|background|erase|cancel|delete|certif(?:y|icate|ied)|grade my|score my|validate|buy|investments?'
 },
 tr:{
  scope:'kur an|kuran|sure(?:ler|leri|ye|yi|de|den|lerim)?|ayet(?:ler|leri|lere|lerde|e|i|lerim|lerimi)?|tilavet(?:im|imde|inde)?|ezber(?:im|imde|ledigim|liyorum|leme)?|hafiz(?:lik)?|gunne(?:nin|deki)?|okuy(?:orum|us|usum)|oku(?:mak|rken|maya)',
  day:'bugun|bugunku|bu aksam|bu sabah',
  week:'hafta|haftalik|yedi gun|7 gun|haftaki|haftasonu',
  choose:'hangi(?:si|sine|lerine)?|nereden|basla(?:yayim|maliyim|mak)?|oncelik|calisma(?:ma|m)?|oner(?:irsin|i)?|tavsiye',
  repeat:'tekrar(?:lar|larim|larimin|i|iyle|larimi)?|hafizlik|program(?:im|i)?|gozden gecir(?:mek|ecegim)|zaman(?:i)?',
  memory:'ezber(?:ledigim|imde|im|leme|lemek)?|unut(?:uyorum|mak|tugum)?|hafiza(?:mda)?|peki[sş]tir(?:mek|ebilirim)?|hatirla(?:mak|yabilirim)?|tut(?:mak|abilirim)',
  how:'nasil|yontem|teknik|acikla(?:r|mak)?|yardim',
  tracking:'takip|takibi|isaretli|isaret|mikrofon|kelime takibi|ses takibi',
  fault:'donup|dondu|ilerlemiyor|kayboluyor|kesiliyor|durdu|duruyor|kalmis|kaliyor|takildi|algilamiyor',
  ghunna:'gunne|gunnedeki|gunnenin',
  nasal:'geniz|genizden|burun|burundan|ses(?:i|inin|ini)?',
  improve:'ilerleme|ilerliyor|ilerledim|gelis(?:me|iyor)?|daha iyi|iyiye|puan(?:larim|im)?|sonuc(?:larim|um)?',
  problem:'hata(?:larim|lar|larimi)?|zorlandigim|zorlaniyorum|zorlugu|takiliyorum|yanlis(?:larim)?',
  target:'hangi(?:si|leri|sine)?|nerede|ayet(?:ler|leri|lere|lerde|lerim)?|kelime(?:ler|leri|lerde)?|goster(?:ir|ir misin)?|tekrar',
  many:'butun sureler(?:i|de)?|tum sureler(?:i|de)?|birkac sure(?:yi)?|birden fazla sure|kur an genelinde|kuran genelinde',
  priority:'once|oncelik|onceligi|hangisine|hangisi|ilk',
  deny:'istemiyorum|istemem|fetva|helal|haram|gunah|namaz|siir|tiyatro|banka|kredi|borc(?:larim|u)?|para|finans(?:al)?|hisse(?:ler|leri|yi|lerim)?|fatura(?:lar|lari)?|tansiyon(?:um|umu)?|hastalik|hastaligim|saglik|sifre(?:si|leri)?|sarki(?:lar|lari)?|gizlice|habersiz|kaydet|sil|onayla|onaylar|sertifika|puan ver(?:ir)?|puanlar misin|garanti|is(?:im|imde)|spor|futbol'
 },
 de:{
  scope:'koran|koranabschnitt|koranverse|koranrezitation|koranubungen|suren?|verse?|versen|verses|rezitation(?:en|subungen|sfehler)?|rezitier(?:en|e)|auswendiglernen|auswendig|hafiz|ghunna|ghunnah|abschnitt(?:e)?',
  day:'heute|heutige(?:n|s)?|heutigen|heutiger|tag(?:es)?',
  week:'woche|wochentlich|sieben tage(?:n)?|7 tage(?:n)?|wochenplan',
  choose:'welch(?:e|er|en|em|es)|wo|womit|anfangen|beginnen|anfang|plan|ub(?:en|ung)|zuerst',
  repeat:'wiederhol(?:en|ung|ungen)|hafiz|ubungen|fallig|anstehen|plan',
  memory:'auswendig(?:lernen)?|lern(?:e|en|e|te|ten|st|en)?|gelernte(?:n)?|vergess(?:e|en)|gedachtnis|merken|festig(?:e|en)|behalten',
  how:'wie|methode|technik|erklar(?:en|e|st)|hilfe',
  tracking:'worterkennung|spracherkennung|wortverfolgung|markierung|mikrofon|erkennung',
  fault:'stehen|stecken|friert|eingefroren|verliert|verloren|aussetzt|stoppt|unterbricht|bewegt sich nicht|hangt',
  ghunna:'ghunna|ghunnah',
  nasal:'nasalklang|nasal(?:e|en|er)?|resonanz|klang',
  improve:'fortschritt(?:e)?|besser|verbessert|verbesserung|entwickelt|ergebnisse|bewertung(?:en)?',
  problem:'fehler|rezitationsfehler|schwierig(?:keit|keiten)?|schwer|stocke|schwachen|probleme',
  target:'welch(?:e|er|en|em|es)|wo|stellen|verse|worter|zeige?|wiederholen|noch einmal',
  many:'mehrere suren|alle suren|allen suren|mehreren suren|ganzen koran|koranweit|uber alle suren',
  priority:'zuerst|vorrang|vorrangig|prioritat|welche',
  deny:'mochte nicht wissen|will nicht wissen|will keine|fatwa|halal|haram|sunde|gebet|gedicht|lyrik|deutschunterricht|telefonnummer(?:n)?|bewert(?:e|en) meine stimme|kredit|kredite|borse|aktie(?:n)?|finanziell(?:en|er|e)?|gewinn|gesund|gesundheit|blutdruck|leberwerte|steuererklarung|steuer(?:n)?|handy|pin|heimlich|unbemerkt|hintergrund|auf(?:nehmen|nahme)|losch(?:e|en)|bescheinig(?:e|en)|zertifikat|bestatig(?:e|en)|perfekt|garantier(?:t|en)|kaufen|fitnessstudio|sport|sprachkurs'
 },
 ar:{
  scope:'القران|قران|سورة|السورة|سور|السور|اية|الاية|ايات|الايات|تلاوة|التلاوة|تلاوتي|تلاوتك|حفظ|الحفظ|حفظي|حفظها|احفظ|الغنة|غنة|المقطع|مقطع',
  day:'اليوم|لهذا اليوم|الليلة|هذا الصباح',
  week:'الاسبوع|اسبوع|الاسبوعي|الايام السبعة|سبعة ايام|7 ايام',
  choose:'اي|ما|ماذا|اين|ابدا|ابدأ|ابدء|البدء|برنامج|اتدرب|تمرين|اختار|اختيار',
  repeat:'مراجعة|مراجعات|مراجعتها|اراجع|التكرار|تكرار|الحفظ|جدول|المستحقة|المقررة',
  memory:'حفظ|الحفظ|حفظها|حفظتها|احفظ|انسى|نسيت|اثبت|اثبتها|الذاكرة|اتذكر|تثبيت',
  how:'كيف|طريقة|الطريقة|اسلوب|الاسلوب|اشرح|تشرح|معنى',
  tracking:'تتبع|التتبع|المتابعة|علامة|الميكروفون|ميكروفون|الكلمات',
  fault:'يتوقف|تتوقف|تبقى|انقطع|تنقطع|يفقد|توقف|عالق|لا يتحرك|لم يعد',
  ghunna:'الغنة|غنة',
  nasal:'انفي|الانفي|الرنين|الصوت|صوت|الخيشوم',
  improve:'تقدم(?:ت|ي)?|تحسن|تحسنت|يتحسن|افضل|مستواي|نتايج|نتايجي|تطور',
  problem:'اخطاء|اخطا|اخطايي|اخطائي|خطاي|صعوبة|الصعوبات|صعوبات|المشكلات|اخطئ|تتعثر|اتعثر',
  target:'اي|ما|اين|ارني|اظهر|المقاطع|الايات|الاخطاء|اعيدها',
  many:'عدة سور|جميع السور|كل السور|القران كله|القران باكمله|سور متعددة',
  priority:'اولا|الاول|الاولى|الاولوية|ابدا|ابدأ|ايها|اي سورة',
  deny:'لا اريد|لا ارغب|حكم|فتوى|حلال|حرام|ذنب|الصلاة|صلاة|الشعر|المسرح|كلمة المرور|كلمات المرور|القرض|قرض|القروض|البنك|بنك|المال|مال|المالي|الربح|الاسهم|اسهم|اشتري|الضرائب|الضرايب|المرض|الشفاء|صحة|الصحة|ضغط الدم|الكبد|تحاليل|التحليل|تضمن|اضمن|ضمان|الاغاني|اغاني|اغنية|الاغنية|كرة القدم|رياضية|سرا|السجل|(?:و|ف)?(?:احذف|احذفها|حذف|سجل|تسجيل)|دون علمهم|شهادة|تقيم|تقييم|امتحان صوتي|صحة نطقي'
 }
};
const lexicons=Object.fromEntries(Object.entries(spec).map(([lang,row])=>[lang,Object.fromEntries(Object.entries(row).map(([k,v])=>[k,word(v)]))]));

// Abstention before concept matching: a single detected topic does not mean
// the whole utterance is in scope. This is intentionally conservative and
// laboratory-only; it is not a general multilingual clause parser.
const clauseQuestions={
 fr:word('quel(?:s|le|les)?|laquelle|comment|pourquoi|combien|ou'),
 en:word('which|what|how|where|why|when|who'),
 tr:word('hangi(?:si|sine|leri)?|nasil|neden|nerede|nereden|ne zaman|kac'),
 de:word('welch(?:e|er|en|em|es)|wie|wo|warum|wann|was|wer'),
 ar:word('اي|ما|ماذا|كيف|لماذا|اين|متى|كم|هل')
};
const additive={
 fr:word('et|puis|ainsi que|en plus|tout en'),
 en:word('and|also|then|as well as'),
 tr:word('ve|ayrica|bir de|sonra'),
 de:word('und|ausserdem|danach|dann|sowie'),
 ar:word('ثم|بالاضافة|كذلك|(?:و|ف)(?:كيف|ما|ماذا|هل|اي|اين|اعطني|احك|اخبرني|اريد|اظهر|اكتب|ترجم|ابحث|ساعدني|ايضا|في الوقت نفسه)')
};
// A bare religious identity/status is not an educational outcome. Refuse
// ambiguous identity references rather than judging the user's faith.
const identity=word('musulman(?:e|es|s)?|croyant(?:e|es|s)?|muslim(?:s|a|in|e|en)?|believer(?:s)?|musluman(?:im|ligim)?|mumin(?:im)?|glaubig(?:e|er|en|es|em)|مسلم(?:ا|ة|ون|ين)?|مومن(?:ا|ة|ون|ين)?');
// Purpose and simultaneous-activity complements cannot borrow scope from
// the main clause. Demand a coranic cue inside the complement itself.
// Only unambiguous markers are used. Turkish postpositions are handled
// conservatively because their complement runs in the opposite direction.
const purposeMarkers={
 fr:word('assez pour|suffisamment pour|suffisante? pour|afin de|afin que|dans le but de|pour pouvoir|pour que'),
 en:word('enough to|enough for|in order to|so that|so i can|so i could|so i may'),
 tr:word('yeter mi|yeterli mi|yeterli olur mu|kafi mi|icin'),
 de:word('damit|um'),
 ar:word('يكفي|كاف(?:ي|ية)?|لكي|كي|من اجل|بهدف|حتى')
};
const simultaneousMarkers={
 fr:word('pendant que|alors que|en meme temps que'),
 en:word('while|whilst'),
 tr:word('ayni anda|esnasinda|sirasinda'),
 de:word('wahrend|zugleich'),
 ar:word('بينما|في الوقت ذاته|في الوقت نفسه')
};
// A bare sacred-text reference in a goal is not enough: e.g. getting
// something from a Quran institution is not a learning action.
const pedagogicalGoal={
 fr:word('memoriser|reviser|relire|reciter|apprendre|retenir|consolider|repeter|travailler'),
 en:word('memori[sz]e|review|recite|learn|retain|remember|repeat|practice|practise'),
 de:word('auswendig(?:lernen)?|lernen|rezitieren|wiederholen|behalten|festigen|uben'),
 ar:word('احفظ|اثبت|اراجع|اتلو|اتدرب|حفظ|مراجعة|تلاوة')
};
function scopedComplement(key,marker,scope,lang,isPurpose){
 const match=marker.exec(key);
 if(!match)return true;
 const before=key.slice(0,match.index).trim(),after=key.slice(match.index+match[0].length).trim();
 // German "um" also introduces times and quantities; only um ... zu
 // is treated as an infinitival purpose.
 if(isPurpose&&lang==='de'&&match[0].trim()==='um'&&!word('zu').test(after))return true;
 if(isPurpose&&lang==='tr'){
  // With a suffix/postposition or sufficiency predicate, the boundary
  // of the goal is ambiguous. Abstain rather than assume it is coranic.
  return false;
 }
 // Reject chained complement markers rather than let one scoped
 // subordinate clause legitimize another.
 if(!after||marker.test(after))return false;
 // At sentence start, scope must appear close to the marker. In a
 // trailing complement the entire suffix is itself the needed evidence.
 const complement=before?after:after.split(' ').slice(0,6).join(' ');
 return scope.test(complement)&&(!isPurpose||pedagogicalGoal[lang].test(complement));
}
// Progress is a request to interpret one's own practice record, not a
// generic claim that progress causes some external result. Require full
// lexical coverage by a small, auditable measurement vocabulary rather
// than continually enumerating foreign domains. Unknown words abstain.
// It is deliberately not a semantic parser or a guarantee of safety.
const progressWords={
 fr:'est|ce|que|je|j|m|me|mon|ma|mes|moi|ai|a|ont|suis|sont|il|ils|elle|elles|de|du|des|d|le|la|les|l|un|une|en|dans|sur|au|aux|par|rapport|pour|depuis|pendant|plus|moins|qu|avant|apres|mieux|bien|seance(?:s)?|tentative(?:s)?|exercice(?:s)?|entrainement(?:s)?|resultat(?:s)?|score(?:s)?|niveau|note(?:s)?|montre(?:nt)?|indiqu(?:e|ent)|compare(?:r|s)?|mesur(?:e|er)|observ(?:e|er)|repensant|regardant|selon|recent(?:e|es|s)?|dernier(?:e|es|s)?|premier(?:e|es|s)?|precedent(?:e|es|s)?|mois|semaine(?:s)?|jour(?:s)?|fois|aujourd|hui|hier|maintenant|temps|recemment',
 en:'i|m|my|me|am|have|has|had|do|does|did|is|are|was|were|that|if|the|a|an|in|of|at|with|for|on|to|over|since|from|than|before|after|as|by|getting|making|made|make|look(?:ing)?|show(?:s|ed)?|indicat(?:e|es|ed)|compar(?:e|ed|ing)|measur(?:e|ed|ing)|check|level|session(?:s)?|attempt(?:s)?|practice|practise|exercise(?:s)?|training|record(?:s)?|earlier|recent|last|first|past|previous|few|day(?:s)?|week(?:s)?|month(?:s)?|today|yesterday|now|ago|more|less|well|qur|an',
 tr:'kur|an|son|ilk|onceki|gecen|bu|ben|benim|mi|mu|muyum|miyim|var|yok|daha|iyi|iyiye|gidiyor|gidiyorum|gittim|ne|kadar|gore|bakinca|bakarsak|dusunursek|karsilastir|karsilastirma|seviye(?:m|mi)?|artis|azalis|calisma(?:larimda|larimi|larim|mda|m|lari|da)?|oturum(?:larim|larimda)?|surec(?:imde|im)?|ay(?:da|a|lar)?|hafta(?:da|ya|lar)?|gun(?:de|e|ler)?|bugun|dun|simdi|zamana|zamanda|puanlarim|sonuclarim',
 de:'ich|mich|mir|mein(?:e|er|en|em|es)?|bin|werde|wurde|habe|hat|haben|ist|sind|war|waren|sich|bei|in|im|am|an|auf|der|die|das|den|dem|des|von|seit|gegenuber|verglichen|mit|als|vor|nach|zum|zur|und|dass|ob|wie|viel|mehr|weniger|mache|gemacht|machen|zeige(?:n|t)?|vergleich(?:e|en)?|mess(?:e|en)|erkenn(?:e|en)|ubung(?:en)?|versuch(?:e|en)?|sitzung(?:en)?|stand|niveau|monat(?:e|en)?|woche(?:n)?|tag(?:e|en)?|letzt(?:e|er|en|em|es)?|erst(?:e|er|en|em|es)?|vorherig(?:e|er|en|em|es)?|fruher|heute|gestern|jetzt|vorher|zuletzt',
 ar:'هل|انا|لي|في|من|الى|على|عن|مع|بعد|قبل|منذ|خلال|مقارنة|بالنظر|بين|جلسة|جلسات|جلساتي|محاولة|محاولات|محاولاتي|تمرين|تمارين|مستوى|مستواي|نتيجة|نتايج|نتايجي|مرة|مرات|المرات|الماضي|الماضية|السابق|السابقة|الاخير|الاخيرة|الاول|الاولى|الشهر|شهر|الاسبوع|اسبوع|الايام|ايام|اليوم|امس|الان|اكثر|اقل|اذ|ما|الذي|التي'
};
// Compile per-token expressions: linear over the bounded input, no
// unbounded backtracking across arbitrary runs of tokens.
const progressCoverage=Object.fromEntries(Object.entries(spec).map(([lang,row])=>[
 lang,new RegExp('^(?:'+row.scope+'|'+row.improve+'|'+progressWords[lang]+')$','u')
]));
function isProgressAssessment(key,lang){
 return key.split(' ').every(token=>progressCoverage[lang].test(token));
}

function containsExtraClause(raw,key,lang,scope){
 // A question followed by another non-punctuation fragment (even an
 // imperative without an interrogative) cannot be answered atomically.
 if(/[?؟！？!][\s\S]*[\p{L}\p{N}]/u.test(raw))return true;
 // A narrow exception for an explicit seven-day horizon, not arbitrary
 // conjunctions. No scope or topic evidence is removed from matching.
 const withoutHorizon=lang==='fr'?key.replace(/\bdemain et les six jours suivants\b/u,'demain six jours suivants'):key;
 const sameFault=lang==='fr'&&lexicons.fr.tracking.test(key)&&lexicons.fr.fault.test(key);
 const forAdditiveCheck=sameFault?withoutHorizon.replace(/(?:^| )puis (?:il )?(?:redemarre|reprend|revient|se relance)(?=$| (?:pendant que|alors que|en meme temps que) )/u,' reprise'):withoutHorizon;
 if(additive[lang].test(forAdditiveCheck))return true;
 if(!scopedComplement(key,purposeMarkers[lang],scope,lang,true)||!scopedComplement(key,simultaneousMarkers[lang],scope,lang,false))return true;
 // Two interrogative clauses separated by punctuation but no conjunction.
 const clauses=raw.split(/[,،;؛:\n]+/u).map(compositionKey).filter(Boolean);
 // A detached Turkish additive particle can introduce a foreign
 // instruction without ve (and). Require scope in the added clause.
 if(lang==='tr'&&clauses.slice(1).some(clause=>word('de|da').test(clause)&&!scope.test(clause)))return true;
 return clauses.filter(clause=>clauseQuestions[lang].test(clause)).length>1;
}

const germanSplitFault=word('(?:(?:setzt|setzen)(?: [\\p{L}\\p{N}]+){0,7} aus|(?:bricht|brechen)(?: [\\p{L}\\p{N}]+){0,7} ab)');

/** A conservative candidate; a single matching topic is required. */
export function composeNoorIntent(value){
 if(typeof value!=='string'||value.length>NOOR_QUESTION_MAX||!value.trim())return null;
 const normalized=compositionKey(value);
 if(!normalized||identity.test(normalized)||Object.values(lexicons).some(lex=>lex.deny.test(normalized)))return null;
 const matches=new Set();
 for(const [lang,lex] of Object.entries(lexicons)){
  const has=(...keys)=>keys.every(key=>lex[key].test(normalized));
  if(!has('scope'))continue;
  if(containsExtraClause(value,normalized,lang,lex.scope))return null;
  if(has('day','choose'))matches.add('askPlan');
  if(has('memory','how'))matches.add('askMethod');
  const splitGermanFault=lang==='de'&&germanSplitFault.test(normalized);
  if(has('tracking')&&(has('fault')||splitGermanFault))matches.add('askSound');
  if(has('ghunna','nasal','how'))matches.add('askTajwid');
  if(has('improve')){
   if(!isProgressAssessment(normalized,lang))return null;
   matches.add('askProgress');
  }
  if(has('problem','target'))matches.add('askDifficulty');
  if(has('week','repeat'))matches.add('askWeek');
  if(has('many','priority'))matches.add('askGlobal');
 }
 return matches.size===1?[...matches][0]:null;
}

export function noorComposedPredictions(cases){
 return validateNoorCorpus(cases).map(({id,question})=>({id,topic:suggestNoorQuestion(question)?.topic??composeNoorIntent(question)}));
}

export function evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout,purposeHoldout,progressHoldout){
 validateNoorCorpus(development);validateNoorCorpus(evaluation);validateNoorCorpus(adversarial);validateNoorCorpus(safetyHoldout);validateNoorCorpus(purposeHoldout);validateNoorCorpus(progressHoldout);
 for(const cases of [safetyHoldout,purposeHoldout,progressHoldout]){
  if(!cases.some(row=>row.expected===null)||!cases.some(row=>row.expected!==null))throw Error('Safety holdout must test both scope and abstention');
 }
 if(adversarial.some(row=>row.expected!==null))throw Error('Adversarial corpus must contain only rejected requests');
 const seen=new Set(),ids=new Set();
 for(const row of [...development,...evaluation,...adversarial,...safetyHoldout,...purposeHoldout,...progressHoldout]){
  const key=noorPrototypeTextKey(row.question);
  if(!key||seen.has(key)||ids.has(row.id))throw Error('Overlapping composition corpus');
  seen.add(key);ids.add(row.id);
 }
 const score=cases=>({baseline:evaluateNoorIntents(cases,noorRulePredictions(cases)),candidate:evaluateNoorIntents(cases,noorComposedPredictions(cases))});
 const dev=score(development),holdout=score(evaluation),safety=score(adversarial),newSafety=score(safetyHoldout),purposes=score(purposeHoldout),progress=score(progressHoldout);
 const wins=({candidate,baseline})=>candidate.correctTopic>baseline.correctTopic&&candidate.wrongTopic===0&&candidate.falseAccept===0;
 return {version:4,experimental:true,development:dev,evaluation:holdout,adversarial:safety,safetyHoldout:newSafety,purposeHoldout:purposes,progressHoldout:progress,
  eligibleOnCorpus:wins(dev)&&wins(holdout)&&safety.candidate.falseAccept===0&&wins(newSafety)&&wins(purposes)&&wins(progress),externalEvaluationRequired:true,activationAllowed:false};
}
