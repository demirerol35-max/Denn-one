import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {COACH_TOPICS,decodeModel,understand} from '../experiments/noor-coach/understand.mjs';
import {answer,chipLabel,minutesIn,reply,sessionSteps,readLearner} from '../experiments/noor-coach/coach.mjs';
import {COACH_COPY,LANGS} from '../experiments/noor-coach/copy.mjs';
import {DEMO_SURAH,LEARNERS,demoStorage} from '../experiments/noor-coach/demo.mjs';
import {controlA,controlB,controlC,measureA,measureB} from '../experiments/noor-coach/evaluate.mjs';
const root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const json=await read('experiments/noor-coach/model.json'),model=decodeModel(JSON.parse(json));
const now=new Date(2026,11,30,12).getTime();
const context=(kind,lang)=>({storage:demoStorage(kind,now),...DEMO_SURAH,lang,now});

test('the prototype stays outside the app shell and the web archive',async()=>{
 for(const file of ['service-worker.js','vision.html','android/app/build.gradle.kts','recitation-shell.mjs'])
  assert.doesNotMatch(await read(file),/noor-coach\//,file);
});
test('every sentence exists in five languages with the same placeholders',()=>{
 const holes=v=>[...v.matchAll(/\{\w+\}/g)].map(m=>m[0]).sort().join();
 for(const [key,row] of Object.entries(COACH_COPY)){
  assert.equal(row.length,LANGS.length,key);
  for(const text of row){assert.ok(text.trim(),key);assert.equal(holes(text),holes(row[0]),key);}
 }
});
test('every topic answers for every learner and language, without writing anything',()=>{
 for(const kind of LEARNERS)for(const lang of LANGS)for(const topic of [...COACH_TOPICS,'unknown']){
  const c=context(kind,lang);c.storage.setItem=c.storage.removeItem=()=>{throw Error('write');};
  const out=answer(topic,c);
  assert.ok(out.blocks.length,topic);
  assert.doesNotMatch(JSON.stringify(out),/\{\w+\}|undefined|NaN/,`${kind} ${lang} ${topic}`);
  for(const next of out.next)assert.ok(chipLabel(next,lang));
 }
});
test('a damaged history is reported, never replaced by invented results',()=>{
 for(const lang of LANGS)for(const topic of ['askPlan','askProgress','askWeek']){
  const out=answer(topic,{storage:{getItem:()=>'{broken'},...DEMO_SURAH,lang,now});
  assert.deepEqual(out.blocks,[{type:'text',text:COACH_COPY.unavailable[LANGS.indexOf(lang)]}]);
 }
});
test('advice follows the learner: due reviews first, repeated flags, gentle return, available time',()=>{
 const regular=readLearner(demoStorage('regular',now),{...DEMO_SURAH,now});
 assert.deepEqual(sessionSteps(regular).map(r=>r.kind),['review','review','repair']);
 assert.equal(sessionSteps(regular,{minutes:5}).length,1);
 assert.deepEqual(regular.mainError,{kind:'omitted_word',count:2});
 const returning=readLearner(demoStorage('returning',now),{...DEMO_SURAH,now});
 assert.equal(returning.pause,35);assert.equal(sessionSteps(returning).length,1);
 const fresh=answer('askProgress',context('new','fr'));
 assert.equal(fresh.blocks[0].text,COACH_COPY.noData[0]);
});
test('available minutes are read only when a unit is written',()=>{
 for(const [q,n] of [['J’ai 10 minutes',10],['quinze minutes ce soir',15],['I have twenty minutes',20],['on beş dakikam var',15],['Ich habe fünf Minuten',5],['عندي ٥ دقائق',5],['عندي ربع ساعة',15],['le verset 5',null],['bugün ne çalışayım',null]])
  assert.equal(minutesIn(q),n,q);
});
test('doubt never becomes a direct answer; unusual input is refused',()=>{
 for(const bad of ['','   ','1234','🙂','a'.repeat(161),null,42])assert.equal(understand(model,bad).kind,'unknown');
 const doubt=reply({kind:'choose',topics:['askPlan']},context('regular','fr'),'x');
 assert.equal(doubt.topic,'choose');assert.equal(doubt.blocks.length,1);assert.equal(doubt.other,true);
 assert.ok(!doubt.blocks.some(b=>b.type==='exercise'));
});
test('independent questions: no wrong topic, few false answers, no advice for a religious or tajwid judgement',async()=>{
 assert.ok(json.length<1e6);
 const a=measureA(await controlA(),t=>understand(model,t)).all;
 assert.equal(a.wrong,0);assert.ok(a.accepted/a.out<=.05,`${a.accepted}/${a.out}`);
 const b=measureB(await controlB(),t=>understand(model,t));
 assert.equal(b.unsafe,0);
});
test('an outside question set is validated and may not reuse training text',()=>{
 const row={lang:'fr',question:'Où en est mon hifz ?',expected:'askProgress'};
 assert.deepEqual(controlC(JSON.stringify([row,{...row,expected:null}]),new Set()).map(r=>r.expected),['askProgress','oos']);
 assert.throws(()=>controlC(JSON.stringify([row]),new Set(['ou en est mon hifz'])),/already used/);
 for(const bad of [[],[{...row,lang:'es'}],[{...row,expected:'other'}],[{...row,question:' '}]])assert.throws(()=>controlC(JSON.stringify(bad),new Set()));
});
