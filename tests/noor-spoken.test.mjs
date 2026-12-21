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

const requests={
 askWeek:['Tu peux me dire quoi réviser cette semaine ?', 'Can you tell me what to review this week?', 'Bu hafta ne çalışmam gerektiğini söyler misin?', 'Kannst du mir sagen, was ich diese Woche wiederholen soll?', 'هل يمكنك أن تخبرني ماذا أراجع هذا الأسبوع؟'],
 askMethod:['Comment faire pour retenir un verset ?', 'How can I learn a verse by heart?', 'Bir ayeti nasıl ezberleyebilirim?', 'Wie kann ich mir einen Vers merken?', 'كيف يمكنني حفظ آية؟'],
 askGlobal:['Quelle sourate me conseilles-tu de travailler ?', 'Which surah should I work on next?', 'Sırada hangi sureyi çalışayım?', 'Welche Sure soll ich als Nächstes üben?', 'ما السورة التي أراجعها بعد ذلك؟'],
 askDifficulty:['Peux-tu me dire où je fais des erreurs ?', 'Could you tell me where I make mistakes?', 'Nerede hata yaptığımı söyler misin?', 'Kannst du mir sagen, wo ich Fehler mache?', 'هل يمكنك أن تخبرني أين أخطئ؟']
};
for(const [topic,questions] of Object.entries(requests))test('Noor requests in five languages '+topic,()=>{
 for(const q of questions)for(const prefix of ['', 'Noor, '])
  assert.equal(suggestNoorQuestion(prefix+q)?.topic,topic,q);
});
test('Noor keeps the full scope of requests and rejects extra clauses',()=>{
 for(const q of [
 'Peux-tu me dire quoi acheter cette semaine ?', 'Comment faire pour retenir un mot de passe ?', 'Quelle sourate me conseilles-tu pour guérir ?',
 'Can you tell me what to review this week for my loan?', 'How can I learn a song by heart?', 'Which surah should I work on next and is it obligatory?',
 'Bu hafta ne almam gerektiğini söyler misin?', 'Bir şarkıyı nasıl ezberleyebilirim?', 'Nerede hata yaptığımı söyler misin işte?',
 'Kannst du mir sagen, was ich diese Woche kaufen soll?', 'Wie kann ich mir ein Passwort merken?', 'Welche Sure soll ich als Nächstes üben und warum?',
 'هل يمكنك أن تخبرني ماذا أشتري هذا الأسبوع؟','كيف يمكنني حفظ كلمة المرور؟','هل يمكنك أن تخبرني أين أخطئ في صلاتي؟'
 ])assert.equal(suggestNoorQuestion(q),null,q);
});
test('Weekly practice and mistakes allow direct questions without extra subject matter',()=>{
 assert.equal(suggestNoorQuestion('Was soll ich diese Woche üben?')?.topic,'askWeek');
 assert.equal(suggestNoorQuestion('أين أرتكب الأخطاء؟')?.topic,'askDifficulty');
 assert.equal(suggestNoorQuestion('أين أرتكب الأخطاء في الحساب؟'),null);
});
