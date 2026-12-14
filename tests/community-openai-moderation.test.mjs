import test from 'node:test';
import assert from 'node:assert/strict';
import {screenCommunityText, MODERATION_MODEL} from '../community/server/openai-moderation.mjs';
const all = Object.fromEntries(['harassment','harassment/threatening','hate','hate/threatening','illicit','illicit/violent','self-harm','self-harm/intent','self-harm/instructions','sexual','sexual/minors','violence','violence/graphic'].map(k=>[k,false]));
const response = (item) => ({ok:true,json:async()=>({results:[item]})});
const base={enabled:true,apiKey:'mock-only',text:'Un rappel'};
test('moderation disabled by default, invalid input and missing key never contact provider',async()=>{
  const fetchImpl=()=>{assert.fail('unexpected request');};
  for(const input of [{...base,enabled:false},{...base,apiKey:''},{...base,text:' '},{...base,text:'a'.repeat(1501)}]){
    const r=await screenCommunityText({...input,fetchImpl});
    assert.equal(r.queue,'manual');assert.equal(r.humanReviewRequired,true);
  }
});
test('moderation sends only text and model, to the fixed endpoint, no member identity',async()=>{
  const fetchImpl=async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/moderations');
    assert.equal(options.method,'POST');
    assert.equal(options.headers.Authorization,'Bearer mock-only');
    assert.equal(options.redirect,'error');
    assert.deepEqual(JSON.parse(options.body),{model:MODERATION_MODEL,input:'دعاء'});
    return response({flagged:false,categories:all});
  };
  const r=await screenCommunityText({...base,text:'دعاء',userId:'never-send',fetchImpl});
  assert.deepEqual(r,{queue:'standard',reason:'no-flag',categories:[],humanReviewRequired:true});
});
test('moderation prioritizes flags but never approves or sanctions',async()=>{
  for(const item of [{flagged:true,categories:{...all,hate:true}},{flagged:false,categories:{...all,harassment:true}},{flagged:true,categories:{...all}}]){
    const r=await screenCommunityText({...base,fetchImpl:async()=>response(item)});
    assert.equal(r.queue,'priority');assert.equal(r.humanReviewRequired,true);
    assert.equal('approved' in r,false);
  }
});
test('moderation failures and malformed responses stay in manual queue',async()=>{
  for(const fetchImpl of [async()=>({ok:false,status:429}),async()=>{throw new Error('network');},async()=>({ok:true,json:async()=>({results:[]})}),async()=>response({flagged:false,categories:{hate:false}}),async()=>response({flagged:'false',categories:all}),async()=>response({flagged:false,categories:{...all,hate:0}})]){
    const r=await screenCommunityText({...base,fetchImpl});
    assert.deepEqual(r,{queue:'manual',reason:'service-unavailable',categories:[],humanReviewRequired:true});
  }
});
