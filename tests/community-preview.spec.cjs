const {test,expect}=require('@playwright/test');
test('private community preview: localized navigation, local drafts and inert content',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/community/preview.html');
 await expect(page.getByRole('heading',{name:'Communauté',exact:true})).toBeVisible();
 await expect(page.getByText('Démonstration : aucun contenu réel, aucun envoi au serveur.')).toBeVisible();
 await expect(page.locator('article[data-demo=true]')).toHaveCount(2);
 await page.getByRole('button',{name:'J’aime · 0'}).first().click();
 await expect(page.getByRole('button',{name:'J’aime · 1'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Entraide',exact:true}).click();
 await expect(page.locator('article[data-demo=true]')).toHaveCount(0);
 await page.getByRole('button',{name:'Écrire une publication'}).click();
 await expect(page.locator('textarea')).toHaveCount(0);
 await page.getByRole('button',{name:'Règles',exact:true}).first().click();
 await page.getByRole('button',{name:'Simuler l’acceptation'}).click();
 await page.getByRole('button',{name:'Écrire une publication'}).click();
 await page.locator('textarea').fill('https://example.org');
 await page.getByRole('button',{name:'Simuler l’envoi'}).click();
 await expect(page.getByRole('status')).toContainText('Texte invalide');
 const text='<img src=x onerror=alert(1)>';
 await page.locator('textarea').fill(text);
 await page.getByRole('button',{name:'Simuler l’envoi'}).click();
 await expect(page.getByText(text,{exact:true})).toBeVisible();
 await expect(page.locator('img')).toHaveCount(0);
 await expect(page.getByText('En attente (simulation)')).toBeVisible();
 await page.getByRole('button',{name:'Fil communautaire',exact:true}).click();
 await page.getByRole('button',{name:'Tout',exact:true}).click();
 await expect(page.locator('article[data-demo=true]')).toHaveCount(2);
 await expect(page.getByText(text,{exact:true})).toHaveCount(0);
 expect(requests.every(url=>url.startsWith('http://127.0.0.1:8778/'))).toBeTruthy();
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
 await page.reload();
 await page.getByRole('button',{name:'Mes brouillons'}).click();
 await expect(page.locator('article')).toHaveCount(0);
});
test('all five languages, RTL, dark mode and compact mobile layout',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.emulateMedia({colorScheme:'dark'});
 await page.goto('/community/preview.html');
 for(const [language,title] of [['fr','Communauté'],['en','Community'],['tr','Topluluk'],['de','Gemeinschaft'],['ar','المجتمع']]){
   await page.locator('header select').selectOption(language);
   await expect(page.locator('html')).toHaveAttribute('lang',language);
   await expect(page.locator('html')).toHaveAttribute('dir',language==='ar'?'rtl':'ltr');
   await expect(page.getByRole('heading',{level:1,name:title})).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
   expect(await page.locator('main').innerText()).not.toContain('undefined');
 }
});
