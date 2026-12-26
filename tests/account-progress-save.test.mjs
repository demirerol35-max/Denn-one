import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../account.js',import.meta.url),'utf8');
const method=source.match(/async saveProgress\(key,value\)\{[^\n]*\}(?=,)/)?.[0];
assert.ok(method);
function fixture(){
 const writes=[];
 const client={from:()=>({upsert:async row=>{writes.push(row);return {error:null};}})};
 const helpers=source.slice(source.indexOf(' function cloudContext()'),source.indexOf(' function switchProfile('));
 const result=new Function('client',`let user={id:'a'},cloudEpoch=0,recovering=false;
  ${helpers}
  return {api:{${method}},switchUser(){user={id:'b'};cloudEpoch++;}};
 `)(client);
 return {...result,writes};
}
test('valid progress preserves owner and false values',async()=>{const f=fixture();assert.equal(await f.api.saveProgress('reading',false),true);assert.equal(f.writes[0].user_id,'a');assert.equal(f.writes[0].progress_value,false);});
test('invalid keys and oversized or unserializable values never reach cloud',async()=>{const f=fixture();for(const [k,v] of [['',1],['é'.repeat(129),1],['ok','x'.repeat(262144)],['ok',undefined],['ok',1n]])assert.equal(await f.api.saveProgress(k,v),false);assert.equal(f.writes.length,0);});
test('account switch invalidates pending save acknowledgement',async()=>{const f=fixture();const pending=f.api.saveProgress('reading',1);f.switchUser();assert.equal(await pending,false);});
