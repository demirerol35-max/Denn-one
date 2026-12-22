// Laboratory-only successor. The frozen candidate and app stay unchanged.
import {NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {composeNoorMicCandidate} from './noor-mic-candidate.mjs';
import {noorPrototypeTextKey} from './noor-intent-prototype.mjs';

// Whole-utterance grammars for first-person practice history. Phrases need
// explicit Quran context; extra goals, people or commands cannot inherit it.
// These patterns select a pedagogical topic, not a judgment of proficiency.
const progress=[
 /^(?:est ce que )?je (?:m ameliore en recitant le coran|recite le coran de mieux en mieux)$/u,
 /^(?:am i getting the hang of reciting the quran|is my quran recitation coming along)$/u,
 /^(?:kur an|kuran) (?:okumam gelisiyor mu|okuma konusunda daha iyiye gidiyor muyum)$/u,
 /^(?:werde ich beim koranrezitieren (?:langsam )?besser|hat sich mein koranlesen verbessert)$/u,
 /^(?:هل اصبحت اتلو القران بشكل افضل|هل تحسنت قراءتي للقران(?: موخرا)?)$/u
];
const difficulty=[
 /^(?:quels (?:passages|versets) du coran me donnent (?:encore )?du fil a retordre|sur quels versets du coran est ce que je bute(?: le plus)?)$/u,
 /^(?:which quran (?:passages|verses) keep tripping me up|where do i keep stumbling in my quran recitation)$/u,
 /^(?:kur an|kuran)(?: da en cok hangi ayetlerde takilip kaliyorum| okurken hangi ayetlerde tokezliyorum)$/u,
 /^(?:bei welchen koranversen komme ich (?:immer wieder )?ins stocken|welche koranverse bereiten mir (?:immer noch )?muhe)$/u,
 /^(?:اي ايات القران يصعب علي تثبيتها|ما ايات القران التي اعلق عندها(?: دايما)?)$/u
];

export function experimentalPracticeIntent(value){
 if(typeof value!=='string'||value.length>NOOR_QUESTION_MAX)return null;
 // Only the French interrogative hyphen is a known intra-clause marker.
 // Preserve other punctuation as a reason to abstain.
 const raw=value.trim().replace(/[.?!؟。！？]+$/u,'').trim().replace(/\best-ce\b/giu,'est ce');
 if(!raw||!/^[\p{L}\p{M} '\u2019\u02bc]+$/u.test(raw))return null;
 const key=raw.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
  .replace(/ـ/g,'').replace(/ı/g,'i').replace(/[’ʼ']/gu,' ').replace(/ +/gu,' ').trim();
 const topics=[];
 if(progress.some(pattern=>pattern.test(key)))topics.push('askProgress');
 if(difficulty.some(pattern=>pattern.test(key)))topics.push('askDifficulty');
 return topics.length===1?topics[0]:null;
}

// Explicit references to a relative make the subject of a personal
// assessment uncertain. Never silently substitute the local user's history.
// This is a conservative family-reference guard, not a general coreference
// or multi-user access-control system. Other relations may remain ambiguous.
const relativeReferences=[
 /(?:^| )(?:mon|ma|mes) (?:freres?|s(?:oe|œ)urs?|fils|filles?|enfants?|pere|mere|parents?|mari|femme)(?= |$)/u,
 /(?:^| )my (?:brothers?|sisters?|sons?|daughters?|children|child|father|mother|parents?|husband|wife)(?= |$)/u,
 /(?:^| )(?:kardesim|kardesimin|oglum|oglumun|kizim|kizimin|cocugum|cocugumun|annem|annemin|babam|babamin|esim|esimin)(?= |$)/u,
 /(?:^| )mein(?:e|en|em|er|es)? (?:bruder|bruders|schwester|sohn|sohnes|tochter|kind|kindes|kinder|vater|mutter|eltern|mann|frau)(?= |$)/u,
 /(?:^| )(?:اخي|اختي|ابني|ابنتي|ولدي|بنتي|اولادي|اطفالي|ابي|امي|زوجي|زوجتي)(?= |$)/u
];

export function composeNoorPracticeCandidate(value){
 const topic=composeNoorMicCandidate(value)??experimentalPracticeIntent(value);
 if((topic==='askDifficulty'||topic==='askProgress')&&relativeReferences.some(pattern=>pattern.test(noorPrototypeTextKey(value))))return null;
 return topic;
}
