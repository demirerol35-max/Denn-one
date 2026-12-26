const {test}=require('node:test');
const assert=require('node:assert/strict');
const policy=require('../scripts/csp-network-policy.cjs');
const app='http://127.0.0.1:8765';
test('candidate has no broad remote schemes, wildcard or synthetic model-cache host',()=>{
 const sources=policy.CANDIDATE_CONNECT_SOURCES;
 assert.ok(sources.includes("'self'"));
 assert.ok(sources.includes('https://api.aladhan.com'));
 assert.ok(sources.includes('https://api.alquran.cloud'));
 assert.ok(sources.includes('https://kyvgbbmngslofnkzkzru.supabase.co'));
 assert.ok(sources.includes('wss://kyvgbbmngslofnkzkzru.supabase.co'));
 for(const source of sources)assert.ok(["'self'",'blob:','data:'].includes(source)||/^https:\/\/[a-z0-9.-]+$|^wss:\/\/[a-z0-9.-]+$/.test(source),source);
 assert.ok(!sources.some(s=>s.includes('tilawa.models')||s.includes('local.invalid')));
 assert.equal(policy.candidateHeader(),`connect-src ${sources.join(' ')}`);
});
test('origin collector removes paths, query strings, credentials, fragments and non-network data',()=>{
 assert.equal(policy.networkOrigin('https://name:secret@api.aladhan.com/v1/secret?token=private#hidden'),'https://api.aladhan.com');
 assert.equal(policy.networkOrigin('wss://example.test/socket?token=private'),'wss://example.test');
 for(const uri of ['data:text/plain,secret','blob:https://example.test/secret','inline','eval','javascript:secret','not a URL'])assert.equal(policy.networkOrigin(uri),null);
});
test('candidate classifies exact origins, not malicious lookalike domains or arbitrary ports',()=>{
 for(const url of [app+'/vision.html','https://api.aladhan.com/v1/timings','wss://kyvgbbmngslofnkzkzru.supabase.co/socket','blob:null/id','data:text/plain,ok'])assert.equal(policy.candidateAllows(url,app),true,url);
 for(const url of ['https://api.aladhan.com.evil.invalid','https://evil.invalid','https://api.aladhan.com:444/','wss://evil.invalid','http://api.aladhan.com','https://tilawa.models/ref','https://local.invalid'])assert.equal(policy.candidateAllows(url,app),false,url);
});
test('inventory separates connect-src requests from pictures, media and navigation and redacts all payloads',()=>{
 const inventory=policy.createInventory(app);
 inventory.record('prayer','fetch','https://api.aladhan.com/v1/secret?token=private');
 inventory.record('quran','media','https://cdn.islamic.network/file?token=private');
 inventory.record('quran','image','https://thumb.wikimedia.org/file');
 inventory.record('account','document','https://accounts.google.com/private');
 inventory.record('community','websocket','wss://unknown.invalid/socket?token=private');
 inventory.record('self-training','fetch','https://unknown.invalid/private');
 inventory.record('self-training','fetch','https://unknown.invalid/private','failed');
 inventory.record('startup','fetch','blob:https://example.test/private');
 inventory.violation('startup','connect-src','https://unknown.invalid/private?token=private');
 inventory.violation('startup','script-src','inline');
 const result=inventory.report();
 assert.deepEqual(result.candidateMisses.map(r=>[r.origin,r.type]),[['wss://unknown.invalid','websocket'],['https://unknown.invalid','fetch']]);
 assert.equal(result.requests.find(r=>r.phase==='self-training').failed,1);
 assert.equal(result.violations.length,2);
 const serialized=JSON.stringify(result);
 for(const word of ['secret','private','token=','/socket','/file','/v1/'])assert.ok(!serialized.includes(word),word);
});
