import test from 'node:test';
import assert from 'node:assert/strict';
import {firstOverpassResult} from '../mosque-network.mjs';
const endpoints=['https://first.example','https://second.example','https://third.example'];
test('first valid provider cancels the other requests',async()=>{
 const aborted=[];
 const fetcher=(url,{signal})=>url.startsWith(endpoints[1])?Promise.resolve({ok:true,json:async()=>({elements:[{id:7}]})}):new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted.push(url);reject(new DOMException('Aborted','AbortError'))},{once:true}));
 assert.deepEqual(await firstOverpassResult(endpoints,'query',{fetcher}),{elements:[{id:7}]});
 assert.equal(aborted.length,2);
});
test('parent cancellation stops every provider, including a pre-aborted search',async()=>{
 const parent=new AbortController(),signals=[];
 const fetcher=(url,{signal})=>new Promise((resolve,reject)=>{signals.push(signal);signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true})});
 const pending=firstOverpassResult(endpoints,'query',{signal:parent.signal,fetcher});
 parent.abort();await assert.rejects(pending);
 assert.equal(signals.length,3);assert.ok(signals.every(s=>s.aborted));
 await assert.rejects(firstOverpassResult(endpoints,'query',{signal:parent.signal,fetcher}),{name:'AbortError'});
 assert.equal(signals.length,3);
});
test('invalid providers do not beat a valid response',async()=>{
 const fetcher=async url=>({ok:!url.startsWith(endpoints[0]),json:async()=>url.startsWith(endpoints[1])?{wrong:[]}:({elements:[]})});
 assert.deepEqual(await firstOverpassResult(endpoints,'query',{fetcher}),{elements:[]});
});
