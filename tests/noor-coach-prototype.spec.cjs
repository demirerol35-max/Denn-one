// Isolated laboratory page: npx playwright test --config experiments/noor-coach/playwright.config.cjs
const {test,expect}=require('@playwright/test');
const URL_='/experiments/noor-coach/index.html';
const ASK={fr:'Je fais quoi ce soir ?',en:'What should I practise tonight?',tr:'Bugün ne çalışayım?',de:'Was soll ich heute üben?',ar:'ماذا أراجع اليوم؟'};
async function ask(page,text){await page.fill('#question',text);await page.press('#question','Enter');}
for(const lang of Object.keys(ASK))test(`conversation in ${lang}: understood, personalised, local`,async({page})=>{
 const foreign=[],errors=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1'))foreign.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
 await page.addInitScript(()=>{window.mic=0;const media=navigator.mediaDevices;if(media)media.getUserMedia=async()=>{window.mic++;throw Error('no');};});
 await page.goto(`${URL_}?nolab&lang=${lang}`);
 await expect(page.locator('html')).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
 await ask(page,ASK[lang]);
 const last=page.locator('.coach').last();
 await expect(last).toHaveAttribute('data-topic','askPlan');
 await expect(last.locator('.exercise')).toHaveCount(3);
 await expect(page.locator('#question')).toHaveValue('');
 await last.locator('.gold').click();
 await expect(page.locator('.coach').last()).toHaveAttribute('data-topic','prepared');
 for(const chip of await page.locator('.chips button').all())expect((await chip.boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(await page.evaluate(()=>[window.mic,localStorage.length,sessionStorage.length])).toEqual([0,0,0]);
 expect(foreign).toEqual([]);expect(errors).toEqual([]);
});
test('doubt asks first, limits are stated, small screen with large text stays usable',async({page})=>{
 await page.setViewportSize({width:320,height:568});await page.goto(`${URL_}?nolab`);
 await page.evaluate(()=>{document.documentElement.style.fontSize='24px';});
 await ask(page,'Est-ce que mon tajwid est correct ?');
 await expect(page.locator('.coach').last()).toHaveAttribute('data-topic','limitTajwid');
 await expect(page.locator('.coach').last().locator('.exercise')).toHaveCount(0);
 await ask(page,'Quelle technique utiliser pour retenir une chanson par cœur ?');
 await expect(page.locator('.coach').last()).toHaveAttribute('data-topic',/choose|unknown/);
 await page.locator('.chips button').last().click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expect(page.locator('#question')).toBeInViewport();
});
test('still answers after the network is cut',async({page,context})=>{
 await page.goto(`${URL_}?nolab`);await ask(page,'Mes progrès');
 await expect(page.locator('.coach').last()).toHaveAttribute('data-topic','askProgress');
 await context.setOffline(true);await ask(page,'Que dois-je réviser cette semaine ?');
 await expect(page.locator('.coach').last()).toHaveAttribute('data-topic','askWeek');
});
