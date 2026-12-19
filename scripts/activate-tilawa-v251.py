#!/usr/bin/env python3
"""Activate the qualified SDK in a private test branch. All changes are local until CI passes."""
from pathlib import Path
import hashlib,json,re
root=Path(__file__).resolve().parents[1]
def read(name): return (root/name).read_text(encoding="utf-8")
def write(name,data): (root/name).write_text(data,encoding="utf-8")
def replace(text,old,new):
    if old not in text: raise RuntimeError("Missing integration anchor: "+old[:100])
    return text.replace(old,new,1)
def patch(name,old,new): write(name,replace(read(name),old,new))
base=root/"vendor/tilawa/v251"
q=json.loads((base/"qualification.json").read_text())
assert q["sdk"]=="2.5.1" and q["realWasmInference"] and q["cachedModels"] and q["syntheticMicrophoneBridge"] and not q["externalRequests"]
assert q["runtimeRequests"]==["runtime/ort-wasm-simd-threaded.jsep.mjs","runtime/ort-wasm-simd-threaded.jsep.wasm"]
assert json.loads((base/"package-lock.json").read_text())["packages"]["node_modules/@tilawa/core"]["version"]=="2.5.1"
pins={}
for line in (base/"SHA256SUMS").read_text().splitlines():
    sha,path=line.split("  ",1); pins[path.removeprefix("./")]=sha
def resource(path, key=None, mime=None):
    f=base/path
    assert hashlib.file_digest(f.open("rb"),"sha256").hexdigest()==pins[path]
    result={"path":path.removeprefix("assets/") if key else "vendor/tilawa/v251/"+path,"bytes":f.stat().st_size,"sha256":pins[path]}
    if key: result["key"]=key
    if mime: result["type"]=mime
    return result
models=[
    resource("assets/models/tilawa-v3-lite-c16-l256-int8/1/model.onnx","tilawa-v3-lite-c16-l256-int8@1/model.onnx"),
    resource("assets/reference/ref-v3.json","reference/ref-v3.json"),
    resource("assets/models/tilawa-v5-word-microscope-int8/1/model.onnx","tilawa-v5-word-microscope-int8@1/model.onnx"),
]
runtime=[resource("tilawa.mjs",mime="text/javascript")]+[resource(p,mime="application/wasm" if p.endswith(".wasm") else "text/javascript") for p in q["runtimeRequests"]]
assert sum(m["bytes"] for m in models)==35679664

# Keep the legacy module and its tests unchanged for comparative replay studies.
# The new preparation path must use the same local URLs and cache as the SDK.
old=read("recitation-model-prep.mjs")
jslist=lambda data: "Object.freeze([\n"+",\n".join(" Object.freeze("+json.dumps(item,separators=(",",":"))+")" for item in data)+"\n]);"
old=re.sub(r"export const MODEL_RESOURCES=Object\.freeze\(\[[\s\S]*?\]\);","export const MODEL_RESOURCES="+jslist(models),old,count=1)
old=re.sub(r"export const RUNTIME_RESOURCES=Object\.freeze\(\[[\s\S]*?\]\);","export const RUNTIME_RESOURCES="+jslist(runtime),old,count=1)
old=old.replace("Pinned Tilawa 1.0 RC lite model and reference","Pinned Tilawa 2.5.1 lite tracker, reference and word verifier").replace("deen-tilawa-runtime-rc1","deen-tilawa-runtime-v251").replace("'tilawa-models'","'noor-tilawa-v251-models'")
old=replace(old,"prepareTilawaModel({signal,onProgress","prepareTilawaModel({baseURL=globalThis.document?.baseURI,signal,onProgress")
old=replace(old,"'https://tilawa.dev/v1/'+resource.path","new URL('vendor/tilawa/v251/assets/'+resource.path,runtimeBase(baseURL)).href")
write("recitation-v251-prep.mjs",old)

html=read("vision.html")
html=replace(html,"from './recitation-model-prep.mjs';","from './recitation-v251-prep.mjs';")
html=replace(html,"import('./vendor/tilawa/tilawa.mjs')","import('./vendor/tilawa/v251/tilawa.mjs')")
html=replace(html,"wasmPaths:new URL('./vendor/tilawa/runtime/',document.baseURI).href","wasmPaths:new URL('./vendor/tilawa/v251/runtime/',document.baseURI).href")
html=replace(html,"startMemorization({surah:chapter,fromAyah:memoryFrom,toAyah:memoryTo});","startMemorization({surah:chapter,fromAyah:memoryFrom,toAyah:memoryTo},{pronunciation:!examActive});")
html=replace(html,"owner.engine.startFreeRecitation();","owner.engine.startFreeRecitation({pronunciation:true});")
html=replace(html,"/* Tilawa 1.x streaming API:","/* Tilawa 2.5.1 streaming API:")
# A withdrawn word is no longer evidence. Re-mask it only in practice;
# exams already keep every word hidden.
html=replace(html,"window.deenTilawaMarkMistakes=(issues)=>","window.deenTilawaMemoryHide=(verse,word)=>{const item=(byVerse[verse]||[])[word-1];if(item)item.el.classList.add('tilawa-memory-hidden')};window.deenTilawaMarkMistakes=(issues)=>")
html=replace(html,"if(studyAttempt.position(e)&&running&&!examActive)position(e);",'''const accepted=studyAttempt.position(e);
  if(running&&memoryMode&&!examActive)for(const loc of studyAttempt.positionWithdrawals||[])window.deenTilawaMemoryHide?.(loc.ayah,loc.word);
  if(accepted&&running&&!examActive)position(e);''')
# Pronunciation feedback stays distinct from a graded memorization error.
html=replace(html,"let inputKey=null;",'''let inputKey=null;
const pronunciationNotes=new Map();
const pronunciationPanel=document.createElement('div');
pronunciationPanel.id='deen-pronunciation-notes';pronunciationPanel.className='note';pronunciationPanel.hidden=true;
pronunciationPanel.setAttribute('role','status');status.after(pronunciationPanel);
function pronunciationClass(key){
 if(['short_vowel','long_vowel','vowel_length'].includes(key))return 'pronVowel';
 if(key==='missing_shadda')return 'pronShadda';
 if(key==='madd_natural')return 'pronMadd';
 if(key==='tafkheem')return 'pronTafkheem';
 if(key==='ghunna')return 'pronGhunna';
 if(key==='qalqalah')return 'pronQalqalah';
 if(/^consonant_[a-z_]+$/.test(key||''))return 'pronConsonant';
 return null;
}
function renderPronunciation(){
 const notes=[...pronunciationNotes.values()].filter(e=>e.state==='confirmed').slice(-5);
 pronunciationPanel.hidden=examActive||!notes.length;pronunciationPanel.replaceChildren();
 if(pronunciationPanel.hidden)return;
 const title=document.createElement('strong');title.textContent=studyText('pronReview');pronunciationPanel.append(title);
 for(const note of notes){const p=document.createElement('p');p.textContent=studyText('position',note.location)+' · '+studyText(note.label);pronunciationPanel.append(p);}
}
function acceptPronunciation(e){
 const label=pronunciationClass(e?.errorClass);
 if(!label||examActive||e.type!=='checker'||e.v!==1||!['confirmed','resolved','uncertain'].includes(e.state)||typeof e.id!=='string'||e.id.length>160||!Number.isFinite(e.timeMs)||e.timeMs<0)return false;
 const location=studyAttempt?.locate(e.location);if(!location)return false;
 const prev=pronunciationNotes.get(e.id);
 if(prev&&(e.timeMs<prev.timeMs||prev.label!==label||prev.location.ayah!==location.ayah||prev.location.word!==location.word||(e.timeMs===prev.timeMs&&prev.state!=='confirmed'&&e.state==='confirmed')))return true;
 pronunciationNotes.set(e.id,{label,location,state:e.state,timeMs:e.timeMs});
 if(pronunciationNotes.size>2000)pronunciationNotes.delete(pronunciationNotes.keys().next().value);
 renderPronunciation();return true;
}''')
html=replace(html,"if(!studyAttempt.checker(e)||!memoryMode)return;","if(acceptPronunciation(e))return;\n if(!studyAttempt.checker(e)||!memoryMode)return;")
html=replace(html,"confirmedMistakes.clear();","confirmedMistakes.clear();pronunciationNotes.clear();renderPronunciation();")
html=replace(html,"showInputAdvice(inputKey);","showInputAdvice(inputKey);renderPronunciation();")
write("vision.html",html)

core=read("recitation-core.mjs")
core=replace(core,"RECITATION_BUILD='V308'","RECITATION_BUILD='V309'")
core=replace(core,"position(event) {\n    if","position(event) {\n    this.positionWithdrawals=[];\n    if")
core=replace(core,"const initial=!this.startedLock;","""// V3 can explicitly withdraw a declared opening that was assigned to the wrong ayah.
    if(event.v===1&&event.referenceVersion==='ref-v3'&&Number.isFinite(event.timeMs)&&event.timeMs>=0&&event.state==='locked'&&!event.hold&&!event.spanHold&&Array.isArray(event.withdrawn)){
      for(const value of event.withdrawn.slice(0,1000)){
        const ref=this.locate(value);
        if(ref&&this.recognized.delete(keyOf(ref))){this.positionWithdrawals.push(ref);if(this.lastPosition&&keyOf(this.lastPosition)===keyOf(ref))this.lastPosition=null;}
      }
    }
    const initial=!this.startedLock;""")
core=replace(core,"event.referenceVersion==='ref-v2'","['ref-v2','ref-v3'].includes(event.referenceVersion)")
write("recitation-core.mjs",core)

i18n=read("recitation-i18n.mjs").replace("Tilawa 1.0","Tilawa 2.5.1")
mb=(sum(m["bytes"] for m in models+runtime)+999999)//1000000
i18n=i18n.replace("61 Mo",str(mb)+" Mo").replace("61 MB",str(mb)+" MB").replace("٦١ ميغابايت",str(mb).translate(str.maketrans("0123456789","٠١٢٣٤٥٦٧٨٩"))+" ميغابايت")
strings={
"pronReview":["Prononciation à vérifier (conseils indicatifs)","Pronunciation to review (indicative tips)","Telaffuz kontrolü (öneri)","Aussprache prüfen (Hinweise)","النطق للمراجعة (ملاحظات إرشادية)"],
"pronVowel":["Voyelle à vérifier","Vowel to check","Harekeyi kontrol et","Vokal prüfen","تحقّق من الحركة"],
"pronShadda":["Shadda à vérifier","Shadda to check","Şeddeyi kontrol et","Schadda prüfen","تحقّق من الشدّة"],
"pronMadd":["Durée du madd à vérifier","Madd length to check","Med süresini kontrol et","Madd-Länge prüfen","تحقّق من مدّة المدّ"],
"pronTafkheem":["Tafkhim à vérifier","Tafkhim to check","Tefhimi kontrol et","Tafchim prüfen","تحقّق من التفخيم"],
"pronGhunna":["Ghunna à vérifier","Ghunna to check","Gunneyi kontrol et","Ghunna prüfen","تحقّق من الغنّة"],
"pronQalqalah":["Qalqala à vérifier","Qalqala to check","Kalkaleyi kontrol et","Qalqala prüfen","تحقّق من القلقلة"],
"pronConsonant":["Articulation à vérifier","Articulation to check","Mahreci kontrol et","Artikulation prüfen","تحقّق من المخرج"],
}
i18n=replace(i18n," loading: [","".join(" "+k+": "+json.dumps(v,ensure_ascii=False)+",\n" for k,v in strings.items())+" loading: [")
write("recitation-i18n.mjs",i18n)

sw=read("service-worker.js").replace("deen-one-shell-v308","deen-one-shell-v309").replace("deen-tilawa-runtime-rc1","deen-tilawa-runtime-v251")
sw=sw.replace("'./recitation-model-prep.mjs'","'./recitation-model-prep.mjs', './recitation-v251-prep.mjs'")
sw=re.sub(r"const TILAWA_RUNTIME_URLS = new Set\(\[[^\]]+\]\.map","const TILAWA_RUNTIME_URLS = new Set("+json.dumps(["./"+p["path"] for p in runtime])+".map",sw,count=1)
write("service-worker.js",sw)
gradle=read("android/app/build.gradle.kts")
includes=["vendor/tilawa/v251/tilawa.mjs","vendor/tilawa/v251/tilawa.mjs.LEGAL.txt","vendor/tilawa/v251/assets/**","vendor/tilawa/v251/licenses/**"]+["vendor/tilawa/v251/"+p for p in q["runtimeRequests"]]
gradle=replace(gradle,'        exclude("service-worker.js")','        include('+', '.join(json.dumps(p) for p in includes)+')\n        exclude("service-worker.js")')
write("android/app/build.gradle.kts",gradle)
patch("android/app/src/main/java/com/deenone/prayers/BundledWebContent.kt",'"webp" -> "image/webp"','"webp" -> "image/webp"\n                    "wasm" -> "application/wasm"')
# Update assertions for the active version; retain the old vendor manifest and
# replay tests to compare behaviour against the unchanged baseline.
p="tests/tilawa-local-runtime.test.mjs"
t=read(p).replace("import('./vendor/tilawa/tilawa.mjs')","import('./vendor/tilawa/v251/tilawa.mjs')").replace("wasmPaths:new URL('./vendor/tilawa/runtime/',document.baseURI).href","wasmPaths:new URL('./vendor/tilawa/v251/runtime/',document.baseURI).href")
t += """
test('active 2.5.1 SDK, complete resource manifest and exact worklet are pinned',async()=>{
 const {MODEL_RESOURCES,RUNTIME_RESOURCES}=await import('../recitation-v251-prep.mjs');
 assert.equal(MODEL_RESOURCES.length,3);assert.equal(RUNTIME_RESOURCES.length,3);
 const base=new URL('../vendor/tilawa/v251/',import.meta.url);
 const lock=JSON.parse(readFileSync(new URL('package-lock.json',base),'utf8'));
 assert.equal(lock.packages['node_modules/@tilawa/core'].version,'2.5.1');
 for(const r of [...MODEL_RESOURCES,...RUNTIME_RESOURCES]){
  const path=r.key?'assets/'+r.path:r.path.slice('vendor/tilawa/v251/'.length);
  const bytes=readFileSync(new URL(path,base));
  assert.equal(bytes.length,r.bytes,path);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256,path);
 }
 const sdk=readFileSync(new URL('tilawa.mjs',base),'utf8');
 const tap=sdk.match(/var WORKLET = `([^`]+)`;/);assert.ok(tap);
 assert.equal(readFileSync(new URL('../recitation-worklet.js',import.meta.url),'utf8'),tap[1]+'\\n');
});
"""
write(p,t)
# The service worker now owns only the v251 runtime paths and cache.
# Assert the same exact-path/cache and request restrictions, plus explicit
# isolation from the previous SDK; keep the old model-prep tests for replay.
p="tests/tilawa-runtime-cache.test.mjs"
t=replace(read(p),"from '../recitation-model-prep.mjs'","from '../recitation-v251-prep.mjs'")
t=replace(t," assert.deepEqual(fetched,[]);"," assert.deepEqual(fetched,[]);\n assert.equal(dispatch(scope+'vendor/tilawa/tilawa.mjs'),undefined);\n assert.equal(dispatch(scope+'vendor/tilawa/runtime/ort-wasm-simd-threaded.jsep.wasm'),undefined);")
write(p,t)
p="tests/recitation.spec.cjs"
t=read(p)
t=replace(t,"url.pathname.endsWith('/vendor/tilawa/tilawa.mjs')","url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs')")
# Restrict cache substitutions to the UI test, not the legacy operator.
start=t.index("test('read-only offline resource verification")
t=t[:start]+t[start:].replace("tilawa-models","noor-tilawa-v251-models").replace("deen-tilawa-runtime-rc1","deen-tilawa-runtime-v251").replace("spliced-clean-lite@1-int8","tilawa-v3-lite-c16-l256-int8@1").replace("0/5 ressources","0/6 ressources").replace("manquantes : 4","manquantes : 5")
t += """
test('v5 pronunciation notes remain provisional advice and clear when withdrawn',async({page})=>{
 await openPractice(page);await startMemory(page);
 const banner=page.locator('#deen-pronunciation-notes');
 const event={...issue('v5-note','missing_shadda'),v:1,timeMs:200};
 await emit(page,{...event,state:'suspected'});await expect(banner).toBeHidden();
 await emit(page,event);await expect(banner).toContainText('Shadda à vérifier');
 await emit(page,{...event,state:'uncertain',timeMs:300});await expect(banner).toBeHidden();
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
});
"""
write(p,t)
# Dedicated regression for ref-v3 withdrawal; preserve scoring policy.
p="tests/recitation-core.test.mjs";t=read(p)
t += """
test('v3 explicit withdrawal removes previously recognized location',()=>{
 const attempt=new RecitationAttempt({surah:1,counts:[4,4],mode:'memorization'});
 const ref=word=>({surah:1,ayah:1,word});
 const event=(word,timeMs)=>({type:'position',v:1,referenceVersion:'ref-v3',timeMs,state:'locked',expected:ref(word),observed:[{word:ref(word),confidence:1}]});
 assert.ok(attempt.position(event(1,100)));assert.ok(attempt.recognized.has('1:1'));
 attempt.position({...event(2,200),withdrawn:[ref(1)]});
 assert.ok(!attempt.recognized.has('1:1'));assert.ok(attempt.recognized.has('1:2'));
 assert.deepEqual(attempt.positionWithdrawals,[ref(1)]);
});
"""
write(p,t)
print("Prepared V309 test branch with Tilawa 2.5.1, local resources and pronunciation advice.")
