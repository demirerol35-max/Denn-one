const {test,expect}=require('@playwright/test');
test('isolated Mushaf uses actual pinned Hafs data, manual pages and five languages',async({page})=>{
 const errors=[],foreign=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8766/')&&!r.url().startsWith('blob:'))foreign.push(r.url());});
 await page.goto('/experiments/noor-live-mushaf/');await expect(page.locator('#start')).toBeEnabled({timeout:20000});
 await expect(page.locator('#pageLabel')).toContainText('1 / 604');await expect(page.locator('#page .word').first()).toBeVisible();
 for(const [query,n] of [['Ayat al-Kursi',42],['Al-Falaq',604],['Al-Fatiha',1],['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',604]]){
  await page.locator('#search').fill(query);await page.locator('#results button').first().click();await expect(page.locator('#pageLabel')).toContainText(`${n} / 604`);
 }
 await expect(page.locator('#next')).toBeDisabled();await page.locator('#prev').click();await expect(page.locator('#pageLabel')).toContainText('603 / 604');await page.locator('#next').click();await expect(page.locator('#pageLabel')).toContainText('604 / 604');
 for(const lang of ['ar','tr','en','de','fr']){await page.locator('#language').selectOption(lang);await expect(page.locator('html')).toHaveAttribute('lang',lang);}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(foreign).toEqual([]);
});
