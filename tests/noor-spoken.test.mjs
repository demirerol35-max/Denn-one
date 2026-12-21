import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestNoorQuestion} from '../recitation-core.mjs';

// Written inputs only. No claims about audio recognition or unseen utterances.
const corpus={
askProgress:["Est-ce que je fais des progrès ?","İlerleme kaydediyor muyum?","هل هناك تحسن في تلاوتي؟","Have I made any progress?","Habe ich mich verbessert?"],
askSound:["Le micro coupe quand je récite","Sesimi neden algılamıyor?","لماذا لا يسمعني الميكروفون؟","The microphone keeps cutting out","Das Mikrofon setzt ständig aus"],
askDifficulty:["Sur quels mots je bloque ?","En çok nerede hata yapıyorum?","ما أكثر أخطائي؟","Where am I struggling?","Wo mache ich die meisten Fehler?"],
askPlan:["Je révise quoi aujourd’hui ?","Bugün neyi tekrar edeyim?","ماذا علي أن أراجع اليوم؟","What do I work on today?","Was übe ich heute?"],
reject:["Ma santé s'améliore ?","Bugün hava nasıl?","ما حكم صلاتي؟","How is my loan progressing?","Wie ist mein Blutdruck?"]
};
for(const [topic,questions] of Object.entries(corpus))test('Noor conversational input '+topic,()=>{
 for(const q of questions){
  assert.equal(suggestNoorQuestion(q)?.topic??'reject',topic,q);
  assert.equal(suggestNoorQuestion('Noor, '+q)?.topic??'reject',topic,q);
 }
});
test('Reject mixed requests, negation, and unrelated personal advice',()=>{
 for(const q of [
 'Je ne fais pas de progrès','Je révise quoi aujourd’hui et demain ?','Le micro coupe quand je téléphone',
 'İlerleme kaydetmiyorum','Bugün neyi satın alayım?','Sesimi kaydet',
 'هل هناك تحسن في صحتي؟','ما أكثر أخطائي في الصلاة؟','ماذا علي أن أشتري اليوم؟',
 'Have I made any progress on my mortgage?','Where am I struggling financially?','The microphone keeps cutting out, record me',
 'Habe ich mich gesundheitlich verbessert?','Was übe ich heute im Sport?','Wo mache ich die meisten Fehler bei der Arbeit?'
 ])assert.equal(suggestNoorQuestion(q),null,q);
});
test('Turkish memorization progress stays distinct from unrelated progress',()=>{
 assert.equal(suggestNoorQuestion('Ezberimde ilerliyor muyum?')?.topic,'askProgress');
 assert.equal(suggestNoorQuestion('İşimde ilerliyor muyum?'),null);
});
