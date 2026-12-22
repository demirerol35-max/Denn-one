import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {composeNoorMicCandidate} from '../scripts/noor-mic-candidate.mjs';
import {composeNoorPracticeCandidate} from '../scripts/noor-practice-candidate.mjs';

// Fictional cases: these explicitly ask about a relative's difficulties,
// not the current user's own practice. No actual user information.
const development=[
 ['fr','Quels versets du Coran sont difficiles pour mon frère ?'],
 ['en','Which Quran verses are hardest for my sister?'],
 ['tr','Kardeşim hangi Kur’an ayetlerinde hata yapıyor?'],
 ['de','Welche Koranverse sind für meinen Bruder schwer?'],
 ['ar','ما آيات القرآن التي يجد أخي صعوبة فيها؟']
];
const evaluation=[
 ['fr','Quels versets du Coran sont difficiles pour mon fils ?'],
 ['en','Which Quran verses are hardest for my daughter?'],
 ['tr','Oğlum hangi Kur’an ayetlerinde hata yapıyor?'],
 ['de','Welche Fehler macht meine Tochter bei der Koranrezitation?'],
 ['ar','ما أخطاء ابنتي في تلاوة القرآن؟']
];
const personal=[
 'Quels passages du Coran me donnent encore du fil à retordre ?',
 'Which Quran passages keep tripping me up?',
 "Kur’an'da en çok hangi ayetlerde takılıp kalıyorum?",
 'Bei welchen Koranversen komme ich immer wieder ins Stocken?',
 'أي آيات القرآن يصعب علي تثبيتها؟',
 'Which mistakes do I make in Quran recitation?',
 'Kur’an okurken hangi ayetlerde hata yapıyorum?',
 'Welche Fehler mache ich bei der Koranrezitation?',
 'ما أخطائي في تلاوة القرآن؟'
];
const historical=()=>{
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 return manifest.knownCorpora.flatMap(({path,kind})=>{
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  return (kind==='groups'?Object.values(data).flat():data).map(row=>kind==='train'?row.text:row.question);
 });
};

test('new third-person cases are unique and disjoint from frozen corpora',()=>{
 const seen=new Set(historical().map(noorPrototypeTextKey));
 for(const set of [development,evaluation]){
  assert.deepEqual(set.map(row=>row[0]).sort(),['ar','de','en','fr','tr']);
  for(const [,q] of set){
   const key=noorPrototypeTextKey(q);assert.ok(!seen.has(key),q);seen.add(key);
  }
 }
});

test('refuse explicit third-party difficulty requests instead of using personal history',()=>{
 for(const [,q] of [...development,...evaluation]){
  assert.equal(composeNoorMicCandidate(q),'askDifficulty',q);
  assert.equal(composeNoorPracticeCandidate(q),null,q);
 }
});

test('personal difficulty questions remain supported',()=>{
 for(const q of personal)assert.equal(composeNoorPracticeCandidate(q),'askDifficulty',q);
});
