// Laboratory-only successor extension. Do not import from the app.
// Keep the independently frozen composition candidate byte-for-byte intact.
import {NOOR_QUESTION_MAX,suggestNoorQuestion} from '../recitation-core.mjs';
import {composeNoorIntent} from './noor-intent-compose.mjs';

// Whole-utterance symptom grammar: explicit recitation context, a microphone
// subject and an absence-of-input predicate. No trailing purpose or command
// can inherit scope. This cannot tell whether the microphone actually works.
const symptomPatterns=[
 /^(?:mon|le) micro(?:phone)? ne (?:capte|detecte|reconnait) (?:plus|pas) (?:ma recitation du coran|(?:mes|les) mots (?:quand|lorsque) je recite le coran)$/u,
 /^(?:my|the) mic(?:rophone)? (?:(?:no longer|does not|doesn t) (?:picks? up|detects?|hears?) (?:my quran recitation|my recitation of the quran)|(?:cannot|can t) hear me (?:when|while) i recite the quran)$/u,
 /^(?:kur an|kuran) okurken (?:mikrofon|mikrofonum) (?:sesimi|beni) (?:almiyor|duymuyor|algilamiyor)$/u,
 /^(?:das|mein) mikro(?:fon)? (?:erkennt|erfasst) meine koranrezitation nicht(?: mehr)?$/u,
 /^(?:الميكروفون|ميكروفوني) لا (?:يلتقط صوتي|يسمعني|يتعرف على صوتي) (?:اثناء|عند) تلاوة القران$/u
];

export function experimentalMicIntent(value){
 if(typeof value!=='string'||value.length>NOOR_QUESTION_MAX)return null;
 // Strip one terminal punctuation sequence, but do not erase internal
 // punctuation, line breaks, digits, or other possible clause boundaries.
 const raw=value.trim().replace(/[.?!؟。！？]+$/u,'').trim();
 if(!raw||!/^[\p{L}\p{M} '\u2019\u02bc]+$/u.test(raw))return null;
 const key=raw.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
  .replace(/ـ/g,'').replace(/ı/g,'i').replace(/[’ʼ']/gu,' ').replace(/ +/gu,' ').trim();
 return symptomPatterns.some(pattern=>pattern.test(key))?'askSound':null;
}

// Evaluation entry only. Preserve existing decisions; new coverage applies
// to previously unrecognized requests. Never executes any action.
export function composeNoorMicCandidate(value){
 return suggestNoorQuestion(value)?.topic??composeNoorIntent(value)??experimentalMicIntent(value);
}
