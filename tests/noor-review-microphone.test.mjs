import {test} from 'node:test';
import assert from 'node:assert/strict';
import {suggestNoorQuestion,NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {LANGUAGES} from '../recitation-i18n.mjs';
import * as review from '../recitation-review-ui.mjs';

// Authored regression examples, not an independent evaluation of a candidate.
const cases=[
 ['fr','Mon micro ne détecte plus les mots quand je récite le Coran','Mon micro ne capte plus ma récitation du Coran','active-le'],
 ['en','My mic no longer picks up my Quran recitation','My mic cannot hear me when I recite the Quran','record my voice'],
 ['tr','Kur’an okurken mikrofon sesimi almıyor','Kur’an okurken mikrofon beni duymuyor','mikrofonu aç'],
 ['de','Das Mikro erkennt meine Koranrezitation nicht mehr','Das Mikro erfasst meine Koranrezitation nicht','schalte es ein'],
 ['ar','الميكروفون لا يلتقط صوتي أثناء تلاوة القرآن','الميكروفون لا يسمعني أثناء تلاوة القرآن','سجل صوتي']
];
test('curated complete microphone reports in all five languages suggest only the existing help topic',()=>{
 for(const [lang,...questions] of cases){
  for(const q of questions.slice(0,2)){
   assert.equal(suggestNoorQuestion(q),null,lang+' baseline remains frozen');
   assert.deepEqual(review.suggestNoorReviewQuestion(q+'?'),{topic:'askSound',match:'phrase'},lang);
  }
 }
});
test('whole-phrase routing rejects compound commands, other contexts and oversized inputs',()=>{
 for(const [lang,q,,command] of cases){
  for(const value of [q+'. '+command,q+' '+command,command,q+'\n'+command,q+'; '+command,q+' 123'])
   assert.equal(review.suggestNoorReviewQuestion(value),null,lang);
 }
 for(const q of ['Mon micro ne capte plus ma voix pendant une réunion','My mic cannot hear me in a video call','Mikrofon beni toplantıda duymuyor','Das Mikro erfasst meine Stimme bei der Konferenz nicht','الميكروفون لا يسمعني أثناء الاجتماع',null,7,'', 'x'.repeat(NOOR_QUESTION_MAX+1)])
  assert.equal(review.suggestNoorReviewQuestion(q),null,q);
});
test('existing local questions and typo confirmation keep their original result',()=>{
 for(const q of ['Comment mémoriser ?','Comment mémorsier ?','What is ghunnah?','Que dois-je réviser cette semaine ?','مشكلة الميكروفون','unrelated question'])
  assert.deepEqual(review.suggestNoorReviewQuestion(q),suggestNoorQuestion(q),q);
});
test('the guided microphone example and non-diagnostic instructions exist in all five languages',()=>{
 for(const lang of LANGUAGES){
  const help=review.noorMicHelp(lang);
  assert.ok(help.example.trim());assert.ok(help.limit.trim());assert.equal(help.steps.length,3);
  for(const step of help.steps)assert.ok(step.trim());
  assert.equal(review.suggestNoorReviewQuestion(help.example)?.topic,'askSound',lang);
  if(lang==='ar')for(const text of [help.example,help.limit,...help.steps])assert.match(text,/\p{Script=Arabic}/u);
 }
 assert.deepEqual(review.noorMicHelp('unknown'),review.noorMicHelp('fr'));
});
