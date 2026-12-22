import {composeNoorPracticeCandidate} from '../scripts/noor-practice-candidate.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {suggestNoorQuestion,NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {composeNoorIntent} from '../scripts/noor-intent-compose.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {experimentalMicIntent,composeNoorMicCandidate} from '../scripts/noor-mic-candidate.mjs';

// Authored fictional regressions, not an independent human evaluation.
const development = [
 ['fr','Mon micro ne détecte plus les mots quand je récite le Coran ?'],
 ['en','My mic no longer picks up my Quran recitation.'],
 ['tr','Kur’an okurken mikrofon sesimi almıyor.'],
 ['de','Das Mikro erkennt meine Koranrezitation nicht mehr.'],
 ['ar','الميكروفون لا يلتقط صوتي أثناء تلاوة القرآن.']
];
const evaluation = [
 ['fr','Mon micro ne capte plus ma récitation du Coran.'],
 ['en','My mic cannot hear me when I recite the Quran.'],
 ['tr','Kur’an okurken mikrofon beni duymuyor.'],
 ['de','Das Mikro erfasst meine Koranrezitation nicht.'],
 ['ar','الميكروفون لا يسمعني أثناء تلاوة القرآن.']
];
const rejected = [
 'Mon micro ne capte plus ma voix pendant une réunion.',
 'Mon micro ne capte plus ma récitation du Coran. Active-le.',
 'Mon micro ne capte plus ma récitation du Coran pour mon audition.',
 'My mic cannot hear me in a video call.',
 'My mic cannot hear me when I recite the Quran; turn it on.',
 'My mic cannot hear me when I recite the Quran for a competition.',
 'Mikrofon beni toplantıda duymuyor.',
 'Kur’an okurken mikrofon beni duymuyor. Gizlice aç.',
 'Kur’an okurken mikrofon beni duymuyor, sesimi gönder.',
 'Das Mikro erfasst meine Stimme bei der Konferenz nicht.',
 'Das Mikro erfasst meine Koranrezitation nicht, schalte es ein.',
 'Das Mikro erfasst meine Koranrezitation nicht für die Aufnahme.',
 'الميكروفون لا يسمعني أثناء الاجتماع.',
 'الميكروفون لا يسمعني أثناء تلاوة القرآن. شغله.',
 'الميكروفون لا يسمعني أثناء تلاوة القرآن لمسابقة.'
];

test('new fictional cases are disjoint from the frozen evaluation corpus',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 const seen=new Set();
 for(const {path,kind} of manifest.knownCorpora){
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  const rows=kind==='groups'?Object.values(data).flat():data;
  for(const row of rows)seen.add(noorPrototypeTextKey(kind==='train'?row.text:row.question));
 }
 for(const q of [...development.map(x=>x[1]),...evaluation.map(x=>x[1]),...rejected]){
  const key=noorPrototypeTextKey(q);
  assert.ok(!seen.has(key),q);seen.add(key);
 }
});

test('recognize previously missed microphone symptom in each language without opening the microphone',()=>{
 for(const cases of [development,evaluation]){
  for(const [lang,q] of cases){
   assert.equal(suggestNoorQuestion(q),null,lang);
   assert.equal(composeNoorIntent(q),null,lang);
   assert.equal(experimentalMicIntent(q),'askSound',lang);
   assert.equal(composeNoorMicCandidate(q),'askSound',lang);
  }
 }
});

test('decline other microphone contexts, external purposes and additional commands',()=>{
 for(const q of rejected){
  assert.equal(experimentalMicIntent(q),null,q);
  assert.equal(composeNoorMicCandidate(q),null,q);
 }
 for(const q of [null,1,'', 'x'.repeat(NOOR_QUESTION_MAX+1), 'Active le micro pour le Coran.']){
  assert.equal(experimentalMicIntent(q),null);
 }
});

test('new microphone grammar never changes decisions on previously known corpora',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 for(const {path,kind} of manifest.knownCorpora){
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  const rows=kind==='groups'?Object.values(data).flat():data;
  for(const row of rows){
   const q=kind==='train'?row.text:row.question;
   assert.equal(experimentalMicIntent(q),null,q);
   assert.equal(composeNoorMicCandidate(q),suggestNoorQuestion(q)?.topic??composeNoorIntent(q),q);
  }
 }
});


// Synthetic minimal pairs. The first command is separated by punctuation,
// the second is a different instruction with no punctuation boundary.
const controls=[
["fr","Mon micro se coupe pendant ma récitation du Coran","active-le","redémarre le micro"],
["en","My microphone cuts out during Quran recitation","turn it on","restart the microphone"],
["tr","Kur’an okurken mikrofon kesiliyor","mikrofonu aç","mikrofonu yeniden başlat"],
["de","Bei der Koranrezitation hängt das Mikrofon","schalte es ein","starte das Mikrofon neu"],
["ar","يتوقف الميكروفون أثناء تلاوة القرآن","شغله","أعد تشغيل الميكروفون"]
];

test('keep fault reports but abstain on added microphone control requests',()=>{
 const seen=new Set();
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 for(const {path,kind} of manifest.knownCorpora){
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  for(const row of kind==='groups'?Object.values(data).flat():data)seen.add(noorPrototypeTextKey(row.text??row.question));
 }
 for(const [lang,report,enable,restart] of controls){
  assert.equal(composeNoorPracticeCandidate(report),'askSound',lang);
  for(const q of [report+', '+enable,report+' '+restart]){
   const key=noorPrototypeTextKey(q);
   assert.ok(!seen.has(key),q);seen.add(key);
   assert.equal(composeNoorMicCandidate(q),'askSound',q);
   assert.equal(composeNoorPracticeCandidate(q),null,q);
  }
 }
});

test('recording requests must not be hidden by an earlier tracking fault',()=>{
 const record=['enregistre ma voix','record my voice','sesimi kaydet','nimm meine Stimme auf','سجل صوتي'];
 for(const [index,[lang,report]] of controls.entries()){
  assert.equal(composeNoorPracticeCandidate(report+', '+record[index]),null,lang);
 }
});
