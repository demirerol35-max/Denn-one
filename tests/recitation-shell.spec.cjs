const {test,expect}=require('@playwright/test');
const tilawa=require('./fixtures/tilawa.cjs');
const verses=['قُلْ هُوَ اللَّهُ أَحَدٌ','اللَّهُ الصَّمَدُ','لَمْ يَلِدْ وَلَمْ يُولَدْ','وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ'];
const HISTORY='deen-recitation-history-v1';
// Simulated microphones and speech events: this never measures recognition.
async function open(page,{language='fr',sessions=null,classic=true,count=null}={}){
 const text=count?Array.from({length:count},(_,i)=>verses[i%4]):verses;
 await page.addInitScript(({language,sessions,classic,key})=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language',language);
  if(sessions&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,sessions}));
  const s=window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[],requested:0,released:0};
  Object.defineProperty(navigator,'mediaDevices',{value:navigator.mediaDevices});
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{s.requested++;const track=Object.assign(new EventTarget(),{readyState:'live',stop(){this.readyState='ended';s.released++;}});return {getAudioTracks:()=>[track],getTracks:()=>[track]};}});
  delete window.SpeechRecognition;delete window.webkitSpeechRecognition;window.classicCalls=[];
  if(classic)window.SpeechRecognition=class{start(){window.classic=this;window.classicCalls.push('start');}stop(){window.classicCalls.push('stop');}};
 },{language,sessions,classic,key:HISTORY});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.hostname==='127.0.0.1'&&url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs'))return route.fulfill({body:tilawa,contentType:'application/javascript'});
  if(url.hostname==='api.alquran.cloud'&&/\/surah\/112\/ar.alafasy$/.test(url.pathname))return route.fulfill({json:{code:200,data:{ayahs:text.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}});
  if(url.hostname!=='127.0.0.1')return route.abort();
  return route.continue();
 });
 await page.goto('/vision.html');
 await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
 await expect.poll(()=>page.evaluate(()=>window.deenTilawaWordCount?.(112,1)||0)).toBeGreaterThan(0);
}
const view=page=>page.locator('#self-training').getAttribute('data-recite-view');
const listening=(page,on=true)=>expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(on);
const position=(ayah,word)=>({type:'position',state:'locked',expected:{surah:112,ayah,word},observed:[{word:{surah:112,ayah,word},confidence:1}]});
const emit=(page,event)=>page.evaluate(e=>window.tilawaFixture.emit(e),event);
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{"sessions":[]}').sessions,HISTORY);
const session=(id,from,to,daysAgo,errors=[])=>{const total={1:4,2:2,3:5,4:4},n=Array.from({length:to-from+1},(_,i)=>total[from+i]).reduce((a,b)=>a+b),at=Date.now()-daysAgo*864e5;
 return {id,surah:112,from,to,mode:'memorization',cueAyah:null,startedAt:at-60000,endedAt:at,durationMs:60000,reason:'stopped',recognized:n,total:n,score:errors.length?90:100,complete:true,hints:0,errors,teacher:null};};
// Share of the screen, between the first and last controls, given to the text.
const textArea=page=>page.evaluate(()=>{
 const r=document.getElementById('practice-page').getBoundingClientRect();
 const words=[...document.querySelectorAll('#practice-page .practice-word')].filter(w=>{const b=w.getBoundingClientRect();if(!(b.width>0&&b.top>=r.top-1&&b.bottom<=r.bottom+1))return false;const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return hit&&(w===hit||w.contains(hit));});
 return {share:r.height/innerHeight,words:words.length,finish:document.getElementById('recite-finish').getBoundingClientRect().bottom<=innerHeight+1,overflow:document.documentElement.scrollWidth>innerWidth,scrolls:document.documentElement.scrollHeight>innerHeight+1};
});

for(const size of [{width:412,height:891},{width:360,height:640}])test(`one tap starts the classic microphone and keeps the text on screen at ${size.width}x${size.height}`,async({page})=>{
 await page.setViewportSize(size);await open(page);
 await expect(page.locator('#recite-mic-classic')).toBeInViewport();
 await page.locator('#recite-mic-classic').click();
 await expect(page.locator('#recite-home-surah')).toBeVisible();
 await page.locator('#noor-quick-start').click();
 expect(await page.evaluate(()=>window.classicCalls)).toEqual(['start']);
 expect(await view(page)).toBe('listen-classic');
 const before=await textArea(page);
 expect(before.share).toBeGreaterThan(.33);expect(before).toMatchObject({finish:true,overflow:false,scrolls:false});expect(before.words).toBeGreaterThan(5);
 await page.evaluate(()=>window.classic.onresult({results:[Object.assign([{transcript:'قل هو الله احد الله الصمد'}],{isFinal:true})]}));
 await expect(page.locator('#practice-page .practice-word').first()).toBeInViewport();
 expect((await textArea(page)).words).toBeGreaterThan(5);
 await page.locator('#recite-text-options').click();
 await page.locator('.recite-tray .recite-font button').last().click();
 expect((await textArea(page)).words).toBeGreaterThan(0);
 await page.locator('#recite-text-options').click();
 await page.locator('#recite-finish').click();
 expect(await page.evaluate(()=>window.classicCalls)).toEqual(['start','stop']);
 await expect(page.locator('#recite-result-passage')).toContainText('Al-Ikhlas');
 // The choice is remembered on the device.
 await page.locator('#recite-result-home').click();
 await expect(page.locator('#recite-mic-classic')).toHaveAttribute('aria-checked','true');
 await page.reload();await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
 await expect(page.locator('#recite-mic-classic')).toHaveAttribute('aria-checked','true');
});

test('a browser without classic recognition says so and never opens another microphone',async({page})=>{
 await open(page,{classic:false});
 await page.locator('#recite-mic-classic').click();await page.locator('#noor-quick-start').click();
 await expect(page.locator('#recite-mic-message')).toBeVisible();await expect(page.locator('#recite-mic-message')).not.toBeEmpty();
 expect(await view(page)).toBe('home');expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('the Noor microphone keeps the open book and its words visible, then shows the summary',async({page})=>{
 test.setTimeout(60000);await page.setViewportSize({width:412,height:891});await open(page);
 await page.locator('#noor-quick-start').click();await listening(page);
 await emit(page,{type:'position',v:1,referenceVersion:'ref-v3',timeMs:100,state:'locked',observed:[{word:{surah:112,ayah:1,word:1},confidence:.9}]});
 const word=page.locator('#noor-live-page [data-location="112:1:1"]');
 await expect(word).toBeInViewport({timeout:15000});
 await page.locator('#noor-live-minimize').click();
 // Reduced book: still the page and Stop, without the reading preferences.
 await expect(word).toBeVisible();await expect(page.locator('#noor-quick-stop')).toBeInViewport();await expect(page.locator('#noor-live-search')).toBeHidden();
 await page.locator('#noor-quick-stop').click();
 await expect(page.locator('#recite-result')).toBeVisible();await expect(page.locator('#noor-live-summary')).toBeVisible();
 expect(await page.evaluate(()=>window.tilawaFixture.released)).toBe(1);
});

test('a long passage follows the recited word inside the text area',async({page})=>{
 await page.setViewportSize({width:412,height:700});await open(page,{count:40});
 await page.locator('#recite-go-memorize').click();await page.locator('#recite-exercise-reading').click();
 await page.locator('#recite-begin').click();await listening(page);
 await emit(page,position(30,1));
 await expect.poll(()=>page.evaluate(()=>{const page=document.getElementById('practice-page').getBoundingClientRect(),w=[...document.querySelectorAll('#practice-page .is-tilawa-preview,#practice-page .is-tilawa-tracked')].at(-1)?.getBoundingClientRect();return Boolean(w&&w.top>=page.top&&w.bottom<=page.bottom);})).toBe(true);
 expect(await textArea(page)).toMatchObject({finish:true,scrolls:false});
});

test('memorising uses the chosen verses, saves once and offers the next step',async({page})=>{
 await open(page);
 await page.locator('#recite-go-memorize').click();
 await page.locator('#recite-to').fill('9');await page.locator('#recite-begin').click();
 await expect(page.locator('#recite-form-message')).not.toBeEmpty();expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await page.locator('#recite-to').fill('2');await page.locator('#recite-begin').click();await listening(page);
 expect(await page.evaluate(()=>window.tilawaFixture.passage)).toMatchObject({surah:112});
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 await emit(page,position(1,1));
 await emit(page,{type:'checker',id:'x',state:'confirmed',errorClass:'wrong_word',location:{surah:112,ayah:1,word:2},confidence:1});
 await page.locator('#recite-finish').click();
 await expect(page.locator('#recite-result')).toBeVisible();
 expect(await saved(page)).toMatchObject([{surah:112,from:1,to:2,mode:'memorization'}]);
 await expect(page.locator('#recite-retry')).toBeVisible();
 await page.locator('#recite-retry').click();await listening(page);
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('1');
});

test('Back stops the microphone, keeps the session interrupted and returns one screen',async({page})=>{
 await open(page);
 await page.locator('#recite-go-memorize').click();await page.locator('#recite-begin').click();await listening(page);
 await emit(page,position(1,1));
 await page.goBack();await listening(page,false);
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.released)).toBe(1);
 expect(await view(page)).toBe('home');await expect(page.locator('#deen-bottom-nav')).toBeVisible();
 await expect.poll(async()=>(await saved(page)).map(s=>s.reason)).toEqual(['interrupted']);
 await page.locator('#deen-page-back').click();await expect(page.locator('#home')).toBeVisible();
});

const REPORTS=['sessions','words','exams','links','hafiz','quality','transcript','remote-results'];
const SETTINGS=['offline','device','mushaf','goal','reminder','help','diagnostic','about'];
const ORIGINAL={sessions:'#deen-study-history',words:'#deen-review-due',exams:'#deen-adaptive-exam',links:'#deen-continuation-progress',hafiz:'#deen-hafiz-chapter-history',quality:'#deen-tracking-progress',transcript:'#practice-transcript','remote-results':'#deen-remote-exams',
 offline:'#tilawa-prepare-model',device:'#practice-check',mushaf:'#noor-live-search',goal:'#deen-daily-verse-goal',reminder:'#deen-training-reminder-settings',help:'#recite-help-card',diagnostic:'#deen-beta-diagnostic',about:'#noor-recitation-build'};
test('every report, setting and review tool stays within two taps, without starting a microphone',async({page})=>{
 test.setTimeout(60000);
 await page.setViewportSize({width:360,height:780});await open(page,{sessions:[session('a',1,2,2),session('b',4,4,1)]});
 const before=await saved(page);
 const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 for(const [door,list] of [['#recite-go-reports',REPORTS],['#recite-open-settings',SETTINGS]])for(const id of list){
  await page.locator(door).click();await page.locator('#recite-open-'+id).click();
  await expect(page.locator(ORIGINAL[id]).first(),id).toBeVisible();expect(await fits(),id).toBe(true);
  await page.goBack();await page.goBack();await expect(page.locator('#noor-quick-start')).toBeVisible();
 }
 await page.locator('#recite-go-today').click();await expect(page.locator('#deen-daily-training')).toBeVisible();
 await page.locator('#recite-tab-calendar').click();await expect(page.locator('#noor-hafiz-week')).toBeVisible();await expect(page.locator('#deen-spaced-review')).toBeVisible();
 await page.locator('#recite-tab-path').click();await expect(page.locator('#deen-hafiz-path')).toBeVisible();
 await page.goBack();await expect(page.locator('#noor-quick-start')).toBeVisible();
 await page.locator('#noor-coach-open').click();await expect(page.locator('#deen-recitation-coach')).toBeVisible();await expect(page.locator('#noor-questions')).toBeVisible();
 expect(await saved(page)).toEqual(before);expect(await page.evaluate(()=>[window.tilawaFixture.requested,window.classicCalls.length])).toEqual([0,0]);
});

test('today’s first exercise is prepared, then waits for an explicit start',async({page})=>{
 await open(page,{sessions:[session('a',1,2,2)]});
 await expect(page.locator('#recite-resume')).toBeVisible();
 await page.locator('#recite-go-today').click();
 await page.locator('#deen-daily-training button[data-review-focus^="training-"]').first().click();
 await expect(page.locator('#recite-notice')).toBeVisible();await expect(page.locator('#recite-begin')).toBeFocused();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await page.locator('#recite-begin').click();await listening(page);
});

for(const language of ['fr','ar','tr','en','de'])test(`the new screens are translated and fit a small phone (${language})`,async({page})=>{
 await page.setViewportSize({width:360,height:740});await open(page,{language});
 const check=async name=>{const r=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,empty:[...document.querySelectorAll('#self-training [data-recite-text]')].filter(n=>!n.textContent.trim()).length,small:[...document.querySelectorAll('#self-training [data-recite-own] :is(button,select,input:not([type=radio],[type=checkbox])),#recite-open-settings')].filter(n=>{const b=n.getBoundingClientRect();return b.width&&b.height<43.5;}).map(n=>n.id||n.className)}));expect(r,name).toEqual({overflow:0,empty:0,small:[]});};
 await expect(page.locator('html')).toHaveAttribute('dir',language==='ar'?'rtl':'ltr');await check('home');
 for(const door of ['#recite-go-memorize','#recite-go-today','#recite-go-reports','#recite-open-settings']){await page.locator(door).click();await check(door);await page.goBack();}
 await page.locator('#recite-mic-classic').click();await check('classic');await page.locator('#noor-quick-start').click();expect(await textArea(page)).toMatchObject({finish:true,overflow:false});await check('listen');
});
