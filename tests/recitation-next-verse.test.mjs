import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {practiceVerse} from '../recitation-core.mjs';
import {classicWords} from '../recitation-classic-match.mjs';

const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
const rows=JSON.parse(readFileSync(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
const source=surah=>rows.filter(r=>r.surah===surah).map(r=>Object.freeze({text:r.text_uthmani}));
const start=html.indexOf('function trainingVerseText(');
const code=html.slice(start<0?html.indexOf('function chooseQuestion()'):start,html.indexOf("document.querySelector('#training-start').onclick"));
function quiz(number,verses,random=.5){
 const container=()=>({children:[],replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)},querySelectorAll(){return this.children}});
 const prompt={},status={},feedback=container(),options=container();
 const context={number,verses:Object.freeze(verses),prompt,status,feedback,options,practiceVerse,classicWords,
  Math:{random:()=>random,floor:Math.floor},locked:true,correct:0,total:0,
  localStorage:{setItem(){}},update(){},t:()=>Array.from({length:10},(_,i)=>'message '+i),
  document:{createElement:()=>({})}};
 runInNewContext(code+'\nchooseQuestion()',context);
 return context;
}
const withoutOpening=text=>text.trim().replace(/^(?:\S+\s+){4}/u,'');
test('verse-one distractor shows only its verse, not the optional basmala, while correct scoring is unchanged',()=>{
 const verses=source(112),original=verses.map(v=>v.text),q=quiz(112,verses);
 assert.equal(q.prompt.textContent,original[1]);
 assert.equal(q.options.children.length,3);
 assert.ok(q.options.children.some(b=>b.textContent===withoutOpening(original[0])));
 assert.ok(!q.options.children.some(b=>b.textContent===original[0]));
 q.options.children.find(b=>b.textContent===original[2]).onclick();
 assert.equal(q.correct,1);assert.equal(q.total,1);
 assert.equal(q.feedback.children[1].textContent,original[2]);
 assert.ok(q.options.children.every(b=>b.disabled));
 assert.deepEqual(verses.map(v=>v.text),original);
});
test('question prompt preserves the verse and removes only an optional prefixed basmala, including pinned spellings in surahs 95 and 97',()=>{
 for(const surah of [112,95,97,1,9]){
  const verses=source(surah).slice(0,4),q=quiz(surah,verses,0);
  assert.equal(q.prompt.textContent,surah===1||surah===9?verses[0].text:withoutOpening(verses[0].text),'surah '+surah);
 }
 const marked=[{text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۞ قُلْ'},...source(112).slice(1)];
 assert.equal(quiz(112,marked,0).prompt.textContent,'۞ قُلْ');
 const bare=source(112).map((v,i)=>({text:i===0?withoutOpening(v.text):v.text}));
 assert.equal(quiz(112,bare,0).prompt.textContent,bare[0].text);
});
test('deduplication uses the displayed text so choices cannot become identical after stripping the opening',()=>{
 const raw=source(112);
 const duplicated=[raw[0],raw[1],raw[2],{text:withoutOpening(raw[0].text)}];
 const q=quiz(112,duplicated);
 const options=q.options.children.map(b=>b.textContent);
 assert.equal(options.length,2);
 assert.equal(new Set(options).size,options.length);
});
