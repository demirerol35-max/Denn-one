import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Exercise the actual inline classic controller rather than a duplicate
// implementation. The browser test covers the same paths with real DOM.
const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
const engine=html.slice(html.indexOf('<script id="deen-practice-engine"'),html.indexOf('</script>',html.indexOf('<script id="deen-practice-engine"')));
function section(from,to){
 const start=engine.indexOf(from),end=engine.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start,'classic controller section exists');
 return engine.slice(start,end);
}
const saved={start:2,text:'الله الصمد'};
function fixture({verses=[],loadedPracticeSurah='',selected='112',confirmedText='',practiceStartVerse=1}={}){
 const entries=new Map([['deen-practice-draft-112',JSON.stringify(saved)],['deen-practice-draft-113',JSON.stringify({start:2,text:'من شر ما خلق'})],['deen-practice-page-113','3']]);
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:'stale',disabled:false,hidden:false,max:'4',style:{width:'80%'},setAttribute(key,value){this[key]=value},replaceChildren(){}});return elements.get(id)};
 const ctx={localStorage:{getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)},
  verses,loadedPracticeSurah,surah:{value:selected},confirmedText,practiceStartVerse,lastSavedFinal:'',
  pages:verses.length?[{},{}]:[],pageLabels:verses.length?['Page 1','Page 2']:[],currentPage:1,selectedVerse:2,lastFollowed:1,
  versePageNumbers:[],items:[],byVerse:[],transcript:{value:confirmedText,disabled:false},finalText:confirmedText,sessionFinal:'',
  page:get('practice-page'),results:get('practice-results'),progress:get('practice-progress'),status:get('practice-status'),
  start:get('practice-start'),stop:get('practice-stop'),reset:get('practice-reset'),retryReference:get('practice-retry-reference'),
  root:{hidden:false},document:{getElementById:get,hidden:false},navigator:{onLine:true},noorCopy:k=>k,Recognition:true,
  token:0,practiceLoadController:null,AbortController,voiceGeneration:0,paintFrame:0,requestedStop:false,active:false,recognition:null,
  paint(){},readPracticeCache:()=>null,savePracticeCache(){},render(){},restoreDraft(){},
  fetchQuranJSON:()=>new Promise(()=>{})};
 return {ctx,entries,get};
}
const draftCode=section('function saveDraft()','function restoreDraft()');
const pageCode=section('function showPage(n)','function render()');
const haltCode=section('function halt()','function readPracticeCache(');
const loadCode=section('function clearClassicReference()','function populatePracticeCatalogue(');

test('opening or retrying without a loaded reference must not erase a saved classic draft',()=>{
 for(const loadedPracticeSurah of ['', '112']){
  const {ctx,entries}=fixture({loadedPracticeSurah});
  runInNewContext(draftCode+haltCode+'halt()',ctx);
  assert.deepEqual(JSON.parse(entries.get('deen-practice-draft-112')),saved);
 }
});
test('a loaded classic draft is saved and explicitly cleared only for its own surah',()=>{
 const {ctx,entries}=fixture({verses:['a','b','c','d'],loadedPracticeSurah:'112',selected:'113',confirmedText:'  الله الصمد  ',practiceStartVerse:2});
 runInNewContext(draftCode+'saveDraft()',ctx);
 assert.deepEqual(JSON.parse(entries.get('deen-practice-draft-112')),saved);
 ctx.confirmedText='';
 runInNewContext('saveDraft()',ctx);
 assert.equal(entries.has('deen-practice-draft-112'),false);
 assert.equal(JSON.parse(entries.get('deen-practice-draft-113')).text,'من شر ما خلق');
 ctx.localStorage.setItem=()=>{throw Error('quota')};ctx.confirmedText='الله';
 assert.doesNotThrow(()=>runInNewContext('saveDraft()',ctx));
});
test('switching references clears stale navigation before the network response and preserves both drafts',()=>{
 const {ctx,entries,get}=fixture({verses:['a','b','c','d'],loadedPracticeSurah:'112',selected:'113',confirmedText:saved.text,practiceStartVerse:2});
 runInNewContext(draftCode+pageCode+haltCode+loadCode+'load()',ctx);
 assert.deepEqual(JSON.parse(entries.get('deen-practice-draft-112')),saved);
 assert.equal(JSON.parse(entries.get('deen-practice-draft-113')).text,'من شر ما خلق');
 assert.equal(ctx.pages.length,0);assert.equal(ctx.pageLabels.length,0);
 assert.equal(get('practice-jump-verse').max,'0');
 assert.equal(get('practice-page-count').textContent,'—');
 assert.equal(get('practice-current-verse').textContent,'—');
 assert.equal(get('practice-meter')['aria-valuenow'],'0');
 assert.equal(get('practice-meter-fill').style.width,'0%');
 for(const id of ['practice-prev-page','practice-next-page','practice-prev-page-bottom','practice-next-page-bottom','practice-jump-button','practice-reset','practice-transcript'])assert.equal((id==='practice-transcript'?ctx.transcript:get(id)).disabled,true,id);
 runInNewContext('showPage(1)',ctx);
 assert.equal(entries.get('deen-practice-page-113'),'3');
 assert.equal(get('practice-page-count').textContent,'—');
});

test('failed reference retains the draft; one explicit retry restores it without requesting a microphone',async()=>{
 const {ctx,entries,get}=fixture({selected:'113'});
 const restoreCode=section('function restoreDraft()','function halt()');
 ctx.navigator.onLine=false;
 await runInNewContext(draftCode+pageCode+restoreCode+haltCode+loadCode+'load()',ctx);
 const retry=get('practice-retry-reference');
 assert.equal(retry.hidden,false);assert.equal(retry.disabled,false);
 assert.equal(JSON.parse(entries.get('deen-practice-draft-113')).text,'من شر ما خلق');
 assert.equal(get('practice-jump-verse').max,'0');
 let resolve,requests=0;
 ctx.navigator.onLine=true;
 ctx.fetchQuranJSON=()=>{requests++;return new Promise(r=>{resolve=r})};
 ctx.root.hidden=true;runInNewContext('retryReference.onclick()',ctx);
 assert.equal(requests,0);
 ctx.root.hidden=false;runInNewContext('retryReference.onclick()',ctx);
 runInNewContext('retryReference.onclick()',ctx);
 assert.equal(requests,1);assert.equal(retry.hidden,true);assert.equal(retry.disabled,true);
 resolve({ayahs:[{text:'قل أعوذ برب الفلق',page:604},{text:'من شر ما خلق',page:604}]});
 await new Promise(setImmediate);
 assert.equal(ctx.loadedPracticeSurah,'113');
 assert.equal(ctx.practiceStartVerse,2);
 assert.equal(ctx.transcript.value,'من شر ما خلق');
 assert.equal(get('practice-jump-verse').max,'2');
 assert.equal(retry.hidden,true);
 assert.equal(ctx.active,false);
 assert.equal(JSON.parse(entries.get('deen-practice-draft-113')).text,'من شر ما خلق');
});
