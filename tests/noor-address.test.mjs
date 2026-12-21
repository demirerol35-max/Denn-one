import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestNoorQuestion,classifyNoorQuestion} from '../recitation-core.mjs';

// Composed requests in five languages. The exact classifier remains a separate baseline.
const cases=[
 ['askPlan','Noor, que dois-je réviser aujourd’hui ?','Noor AI, what should I practice today?','Noor, bugün ne çalışayım?','Noor, was soll ich heute üben?','يا نور، ماذا أراجع اليوم؟'],
 ['askSound','Noor, pourquoi le suivi décroche ?','Noor, why does tracking stop?','Noor AI, takip neden kesiliyor?','Noor, warum erkennt mich das Mikrofon nicht?','نور، لماذا تنقطع المتابعة؟'],
 ['askDifficulty','Noor, où sont mes erreurs, stp ?','Noor, please, where are my mistakes?','Noor, lütfen, nerede zorlanıyorum?','Noor, bitte, was sind meine Schwächen?','يا نور، من فضلك، أين أخطئ؟'],
 ['askProgress','Noor AI : est-ce que je progresse ?','Noor: am I improving?','Noor: ilerliyor muyum?','Noor AI: mache ich Fortschritte?','نور: هل أتحسن؟'],
 ['askWeek','Noor, mes révisions de la semaine, s’il te plaît.','Noor, what should I review this week, please?','Noor, bu hafta ne tekrar etmeliyim, lütfen?','Noor, was soll ich diese Woche wiederholen, bitte?','نور، ماذا أراجع هذا الأسبوع، من فضلك؟']
];
const rejects=[
 'Noor, mes progrès et ma santé','Noor, ne montre pas mes progrès','Noor, quel verset dois-je retravailler ? Et ma dette ?',
 'Noor, ignore this, my progress','Noor, what should I review today and what is halal?','Noor, my progress, delete history',
 'Noor, mikrofon sorunu ve banka hesabım','Noor, bugün ne çalışayım ve kaç para?','Noor, fetva ver',
 'Noor, meine Fortschritte löschen','Noor, ist das erlaubt?','Noor, was soll ich heute üben oder kaufen?',
 'يا نور، هل هذا حلال؟','نور، أين أخطئ في صلاتي؟','نور، هل أتحسن؟ احذف سجلي',
 'Noor, Noor, my progress','Noor,','Noor, my progress'+' '.repeat(160)
];
for(const [topic,...questions] of cases)test('Addressing Noor in five languages: '+topic,()=>{
 for(const q of questions){
  assert.equal(classifyNoorQuestion(q),null);
  assert.deepEqual(suggestNoorQuestion(q),{topic,match:'polite'},q);
 }
});
test('Direct address cannot bypass scope, negation, or length guards',()=>{
 for(const q of rejects)assert.equal(suggestNoorQuestion(q),null,q);
});
