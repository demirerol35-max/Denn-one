import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {NEWS} from '../discover-content.mjs';
import {NEWS_CACHE_KEY,NEWS_URL,MAX_BYTES,validateCatalogue,readCatalogue,refreshCatalogue} from '../discover-news.mjs';
const published=JSON.parse(await readFile(new URL('../data/discover-news.json',import.meta.url),'utf8'));
const seed={version:1,revision:1,updated:'2026-12-09',items:NEWS};
const today='2026-12-09';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const response=x=>new Response(JSON.stringify(x),{headers:{'content-type':'application/json'}});
test('published catalogue passes schema independently of the embedded fallback',()=>{
 assert.equal(validateCatalogue(published,published.updated).revision,published.revision);
});
test('embedded fixture rejects unreviewed dates',()=>{
 assert.equal(validateCatalogue(seed,today).items.length,3);
 assert.throws(()=>validateCatalogue(seed,'2026-12-08'));
 for(const item of [{...seed.items[0],url:'https://spa.gov.sa.evil.example/'},{...seed.items[0],title:{fr:'test'}},{...seed.items[0],summary:{...seed.items[0].summary,fr:'<script>'}},{...seed.items[0],checked:'2026-12-10'}])assert.throws(()=>validateCatalogue({...seed,items:[item]},today));
 assert.throws(()=>validateCatalogue({...seed,items:[seed.items[0],seed.items[0]]},today));
});
test('refresh accepts valid catalogue and retains last verified content offline',async()=>{
 const store=storage();
 const first=await refreshCatalogue({storage:store,current:readCatalogue(store,today),today,fetcher:async(url,options)=>{
  assert.equal(url,NEWS_URL);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');return response(seed);
 }});
 assert.equal(first.status,'updated');assert.equal(readCatalogue(store,today).revision,1);
 const fallback=await refreshCatalogue({storage:store,current:first.catalogue,today,fetcher:async()=>{throw Error('offline')}});
 assert.equal(fallback.status,'fallback');assert.deepEqual(fallback.catalogue,first.catalogue);
 const withdrawn={...seed,revision:2,items:[]};
 const second=await refreshCatalogue({storage:store,current:first.catalogue,today,fetcher:async()=>response(withdrawn)});
 assert.equal(second.status,'updated');assert.deepEqual(readCatalogue(store,today).items,[]);
 const stale=await refreshCatalogue({storage:store,current:second.catalogue,today,fetcher:async()=>response(seed)});
 assert.equal(stale.status,'fallback');assert.deepEqual(stale.catalogue.items,[]);
 const conflict=await refreshCatalogue({storage:store,current:second.catalogue,today,fetcher:async()=>response({...seed,revision:2})});
 assert.equal(conflict.status,'fallback');
});
test('malformed, oversized or non-JSON responses never replace cached catalogue',async()=>{
 const store=storage(),current=validateCatalogue(seed,today);store.setItem(NEWS_CACHE_KEY,JSON.stringify(current));
 for(const res of [new Response('not json'),new Response('x'.repeat(MAX_BYTES+1),{headers:{'content-type':'application/json'}}),response({...seed,revision:3,items:[null]})]){
  const result=await refreshCatalogue({storage:store,current,today,fetcher:async()=>res});
  assert.equal(result.status,'fallback');assert.deepEqual(readCatalogue(store,today),current);
 }
});
