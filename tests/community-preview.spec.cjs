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
 await expect(page.getByRole('status',{name:'',exact:true})).toContainText('Texte invalide');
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

test('simulated comments, reports and blocking stay local and require rules',async({page})=>{
 await page.goto('/community/preview.html');
 await page.getByRole('button',{name:'Commentaires',exact:true}).first().click();
 await expect(page.locator('textarea')).toHaveCount(0);
 await page.getByRole('button',{name:'Règles',exact:true}).first().click();
 await page.getByRole('button',{name:'Simuler l’acceptation'}).click();
 await page.getByRole('button',{name:'Fil communautaire',exact:true}).click();
 await page.getByRole('button',{name:'Commentaires',exact:true}).first().click();
 await page.locator('textarea').fill('Commentaire de test');
 await page.getByRole('button',{name:'Simuler l’envoi'}).click();
 await expect(page.getByText('Commentaire de test',{exact:true})).toBeVisible();
 await expect(page.getByText('Mes commentaires en attente')).toBeVisible();
 await page.getByRole('button',{name:'Fil communautaire',exact:true}).click();
 await page.getByRole('button',{name:'Commentaires',exact:true}).first().click();
 await expect(page.getByText('Commentaire de test',{exact:true})).toHaveCount(0);
 await expect(page.getByText('Aucun commentaire publié.')).toBeVisible();
 await page.getByRole('button',{name:'Annuler',exact:true}).click();
 await page.getByRole('button',{name:'Signaler',exact:true}).first().click();
 await page.locator('select[name=reason]').selectOption('spam');
 await page.locator('textarea').fill('Simulation');
 await page.getByRole('button',{name:'Simuler le signalement'}).click();
 await expect(page.getByText('Signalement enregistré localement.')).toBeVisible();
 await page.getByRole('button',{name:'Retour',exact:true}).click();
 await page.getByRole('button',{name:'Signaler',exact:true}).first().click();
 await expect(page.getByText('Déjà signalé dans cet aperçu.')).toBeVisible();
 await page.getByRole('button',{name:'Retour',exact:true}).click();
 await page.getByRole('button',{name:'Bloquer',exact:true}).first().click();
 await page.getByRole('button',{name:'Confirmer le blocage'}).click();
 await expect(page.getByRole('button',{name:'Débloquer',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Fil communautaire',exact:true}).click();
 await expect(page.locator('article[data-demo=true]')).toHaveCount(1);
 await page.getByRole('button',{name:'Membres bloqués',exact:true}).click();
 await page.getByRole('button',{name:'Débloquer',exact:true}).click();
 await page.getByRole('button',{name:'Fil communautaire',exact:true}).click();
 await expect(page.locator('article[data-demo=true]')).toHaveCount(2);
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});

test('moderator preview scopes, priority queues and reasoned decisions remain local',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/community/moderation-preview.html');
 await expect(page.getByRole('heading',{name:'Tableau de modération'})).toBeVisible();
 await expect(page.locator('[data-case]')).toHaveCount(3);
 await expect(page.getByRole('button',{name:'Commentaires',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Prioritaire · 1',exact:true}).click();
 await expect(page.locator('[data-case]')).toHaveCount(1);
 await page.getByRole('button',{name:'Approuver',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Saisissez un motif valide.');
 await page.locator('textarea').fill('Validation fictive');
 await page.getByRole('button',{name:'Approuver',exact:true}).click();
 await expect(page.locator('[data-case]')).toHaveCount(0);
 await page.getByRole('button',{name:'Décisions simulées',exact:true}).click();
 await expect(page.getByText('Validation fictive',{exact:true})).toBeVisible();
 await page.getByRole('combobox',{name:'Profil simulé'}).selectOption('communityRole');
 await expect(page.getByRole('button',{name:'Publications',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Décisions simulées',exact:true}).click();
 await expect(page.getByText('Validation fictive',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Signalements',exact:true}).click();
 await expect(page.getByRole('button',{name:'Approuver',exact:true})).toHaveCount(0);
 await page.locator('textarea').first().fill('Examen fictif');
 await page.getByRole('button',{name:'Traité',exact:true}).first().click();
 await expect(page.locator('[data-case]')).toHaveCount(1);
 await page.getByRole('combobox',{name:'Profil simulé'}).selectOption('founder');
 await expect(page.getByRole('button',{name:'Publications',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Décisions simulées',exact:true}).click();
 await expect(page.getByText('Validation fictive',{exact:true})).toBeVisible();
 await expect(page.getByText('Examen fictif',{exact:true})).toBeVisible();
 await page.setViewportSize({width:320,height:700});
 await page.emulateMedia({colorScheme:'dark'});
 for(const lang of ['en','tr','de','ar','fr']){
   await page.locator('header select').selectOption(lang);
   await expect(page.locator('html')).toHaveAttribute('lang',lang);
   await expect(page.locator('html')).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 expect(requests.every(url=>url.startsWith('http://127.0.0.1:8778/'))).toBeTruthy();
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
 await page.reload();
 await page.getByRole('button',{name:'Décisions simulées',exact:true}).click();
 await expect(page.getByText('Validation fictive',{exact:true})).toHaveCount(0);
});

test('founder preview changes scopes and requires independent appeal review',async({page})=>{
 await page.goto('/community/admin-preview.html');
 await expect(page.getByRole('heading',{name:'Administration',exact:true})).toBeVisible();
 const first=page.locator('[data-member=mod1]');
 await first.getByRole('checkbox',{name:'Commentaires',exact:true}).check();
 await first.getByRole('button',{name:'Enregistrer les permissions'}).click();
 await expect(page.getByRole('status')).toContainText('Saisissez un motif valide.');
 await first.locator('textarea').fill('Remplacement fictif');
 await first.getByRole('button',{name:'Enregistrer les permissions'}).click();
 await expect(page.getByRole('status')).toContainText('Permissions enregistrées localement.');
 await expect(first.getByRole('checkbox',{name:'Commentaires',exact:true})).toBeChecked();
 const second=page.locator('[data-member=mod2]');
 await second.getByRole('checkbox',{name:'Signalements',exact:true}).uncheck();
 await second.locator('textarea').fill('Test');
 await second.getByRole('button',{name:'Enregistrer les permissions'}).click();
 await expect(page.getByRole('status')).toContainText('La discipline nécessite les signalements.');
 await page.getByRole('button',{name:'Sanctions proposées',exact:true}).click();
 await page.locator('textarea').fill('Décision fictive');
 await page.getByRole('button',{name:'Approuver',exact:true}).click();
 await expect(page.getByText('Aucun dossier en attente.')).toBeVisible();
 await page.getByRole('button',{name:'Recours',exact:true}).click();
 await expect(page.getByText('Décision initiale de ce fondateur : réexamen indépendant requis.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Annuler la sanction'})).toHaveCount(0);
 await page.getByRole('combobox',{name:'Fondateur simulé'}).selectOption('founderB');
 await page.locator('textarea').fill('Recours fictif');
 await page.getByRole('button',{name:'Annuler la sanction'}).click();
 await expect(page.getByText('Aucun dossier en attente.')).toBeVisible();
 await page.getByRole('button',{name:'Historique local'}).click();
 await expect(page.getByText('Recours fictif',{exact:true})).toBeVisible();
 await page.setViewportSize({width:320,height:700});
 await page.emulateMedia({colorScheme:'dark'});
 for(const lang of ['en','tr','de','ar','fr']){
   await page.locator('header select').selectOption(lang);
   await expect(page.locator('html')).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});

test('optional video attachment recognizes four providers without loading remote content',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/community/preview.html');
 await page.getByRole('button',{name:'Règles',exact:true}).click();
 await page.getByRole('button',{name:'Simuler l’acceptation'}).click();
 await page.getByRole('button',{name:'Écrire une publication'}).click();
 await page.locator('textarea').fill('Description de test');
 const input=page.locator('input[name=videoUrl]');
 const fixtures=[
 ['https://youtu.be/AbCdEfGhI_1?si=test','YouTube'],
 ['https://www.tiktok.com/@demo/video/123456789?_t=test','TikTok'],
 ['https://www.facebook.com/reel/123456789','Facebook'],
 ['https://www.instagram.com/reel/AbCd_12-3/?igsh=test','Instagram']
 ];
 for(const [url,name] of fixtures){
   await input.fill(url);
   await expect(page.getByText('Plateforme reconnue : '+name,{exact:true})).toBeVisible();
   await expect(input).toHaveAttribute('aria-invalid','false');
 }
 await input.fill('https://vm.tiktok.com/Example/');
 await expect(page.getByText(/Lien de partage court/)).toBeVisible();
 await input.fill('https://youtube.com.evil.example/watch?v=AbCdEfGhI_1');
 await page.getByRole('button',{name:'Simuler l’envoi'}).click();
 await expect(input).toHaveAttribute('aria-invalid','true');
 await expect(page.getByRole('heading',{name:'Écrire une publication',exact:true})).toBeVisible();
 await input.fill(fixtures[3][0]);
 await page.getByRole('button',{name:'Retirer le lien vidéo'}).click();
 await expect(input).toHaveValue('');
 await input.fill(fixtures[0][0]);
 await page.setViewportSize({width:320,height:700});
 await page.locator('header select').selectOption('ar');
 await expect(input).toHaveValue(fixtures[0][0]);
 await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.locator('header select').selectOption('fr');
 await page.getByRole('button',{name:'Simuler l’envoi'}).click();
 await expect(page.getByText('Vidéo soumise à validation humaine.')).toBeVisible();
 await expect(page.getByText('https://www.youtube.com/watch?v=AbCdEfGhI_1',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Fil communautaire',exact:true}).click();
 await expect(page.getByText('Description de test',{exact:true})).toHaveCount(0);
 await expect(page.locator('iframe,video')).toHaveCount(0);
 expect(requests.every(url=>url.startsWith('http://127.0.0.1:8778/'))).toBeTruthy();
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});

test('feed video cards simulate per-card consent, closing and navigation without third-party traffic',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/community/preview.html');
 const yt=page.locator('[data-video-demo=youtube]'),ig=page.locator('[data-video-demo=instagram]');
 await expect(yt).toBeVisible();await expect(ig).toBeVisible();
 await expect(yt.getByText(/adresse IP/)).toBeVisible();
 await expect(page.locator('[data-player-state]')).toHaveCount(0);
 await yt.getByRole('button',{name:'Simuler le chargement'}).click();
 await expect(yt.locator('[data-player-state=player]')).toBeVisible();
 await expect(ig.locator('[data-player-state]')).toHaveCount(0);
 await yt.getByRole('button',{name:'Fermer le lecteur'}).click();
 await expect(yt.locator('[data-player-state]')).toHaveCount(0);
 await ig.getByRole('button',{name:'Simuler le chargement'}).click();
 await expect(ig.locator('[data-player-state=provider-resolution-required]')).toBeVisible();
 await page.locator('header select').selectOption('ar');
 await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await expect(page.locator('[data-player-state]')).toHaveCount(0);
 await page.locator('header select').selectOption('fr');
 await yt.getByRole('button',{name:'Simuler le chargement'}).click();
 await page.getByRole('button',{name:'Questions',exact:true}).click();
 await expect(yt).toHaveCount(0);
 await page.getByRole('button',{name:'Tout',exact:true}).click();
 await expect(yt.locator('[data-player-state]')).toHaveCount(0);
 await expect(page.locator('iframe,video')).toHaveCount(0);
 expect(requests.every(url=>url.startsWith('http://127.0.0.1:8778/'))).toBeTruthy();
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});

test('official frame factory is gated and creates only detached constrained frames',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/community/preview.html');
 const results=await page.evaluate(async()=>{
  const {createOfficialVideoFrame}=await import('/community/video-frame.mjs');
  const {videoConsentKey}=await import('/community/video-player.mjs');
  const post={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.youtube.com/watch?v=AbCdEfGhI_1'};
  const opts={enabled:true,online:true,consentKey:videoConsentKey(post)};
  const missing=createOfficialVideoFrame(post,{enabled:true,online:true},{title:'Demo'});
  const blocked=createOfficialVideoFrame({...post,visible:false},opts,{title:'Demo'});
  const frame=createOfficialVideoFrame(post,opts,{title:'Demo'});
  return {missing:missing===null,blocked:blocked===null,connected:frame.isConnected,src:frame.src,sandbox:frame.getAttribute('sandbox'),allow:frame.getAttribute('allow'),title:frame.title};
 });
 expect(results).toEqual({missing:true,blocked:true,connected:false,src:'https://www.youtube-nocookie.com/embed/AbCdEfGhI_1?autoplay=0&playsinline=1',sandbox:'allow-scripts allow-same-origin allow-presentation',allow:'encrypted-media; fullscreen',title:'Demo'});
 expect(await page.locator('iframe').count()).toBe(0);
 expect(requests.every(url=>url.startsWith('http://127.0.0.1:8778/'))).toBeTruthy();
});

test('video moderator queue requires explicit review and preserves role boundaries',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/community/moderation-preview.html');
 await page.getByRole('button',{name:'Vidéos',exact:true}).click();
 await expect(page.locator('[data-case]')).toHaveCount(4);
 for(const provider of ['TikTok','YouTube','Facebook','Instagram'])await expect(page.getByText(provider,{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Prioritaire · 1',exact:true}).click();
 const first=page.locator('[data-case=v1]');
 await first.locator('textarea').fill('Examen fictif complet');
 await first.getByRole('button',{name:'Approuver',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Confirmez l’examen de la vidéo');
 await expect(first).toBeVisible();
 await first.getByRole('checkbox').check();
 await first.getByRole('button',{name:'Approuver',exact:true}).click();
 await expect(first).toHaveCount(0);
 await page.getByRole('button',{name:'Toutes les priorités · 3',exact:true}).click();
 const second=page.locator('[data-case=v2]');
 await second.locator('textarea').fill('Contenu indisponible');
 await second.getByRole('button',{name:'Refuser',exact:true}).click();
 await expect(second).toHaveCount(0);
 await page.getByRole('button',{name:'Décisions simulées',exact:true}).click();
 await expect(page.getByText('Examen vidéo confirmé (simulation).',{exact:true})).toHaveCount(1);
 await expect(page.getByText('Contenu indisponible',{exact:true})).toBeVisible();
 await page.getByRole('combobox',{name:'Profil simulé'}).selectOption('communityRole');
 await expect(page.getByRole('button',{name:'Vidéos',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Décisions simulées',exact:true}).click();
 await expect(page.getByText('Examen fictif complet',{exact:true})).toHaveCount(0);
 await page.getByRole('combobox',{name:'Profil simulé'}).selectOption('founder');
 await page.getByRole('button',{name:'Vidéos',exact:true}).click();
 await expect(page.locator('[data-case]')).toHaveCount(2);
 await page.setViewportSize({width:320,height:700});
 await page.emulateMedia({colorScheme:'dark'});
 for(const lang of ['en','tr','de','ar','fr']){
   await page.locator('header select').selectOption(lang);
   await expect(page.locator('html')).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
   await expect(page.locator('[data-case]')).toHaveCount(2);
 }
 await expect(page.locator('iframe,video')).toHaveCount(0);
 expect(requests.every(url=>url.startsWith('http://127.0.0.1:8778/'))).toBeTruthy();
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});

test('short share link composer simulates consent, cancel, retry and canonical fixture only',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/community/preview.html');
 await page.getByRole('button',{name:'Règles',exact:true}).click();
 await page.getByRole('button',{name:'Simuler l’acceptation'}).click();
 await page.getByRole('button',{name:'Écrire une publication'}).click();
 await page.locator('textarea').fill('Description fictive');
 const input=page.locator('input[name=videoUrl]');
 await input.fill('https://vm.tiktok.com/Unknown/');
 await expect(page.getByText(/Cet aperçu ne transmet rien/)).toBeVisible();
 await page.getByRole('button',{name:'Simuler la résolution'}).click();
 await expect(page.getByText('Lien non résolu. Utilisez un lien direct ou réessayez.')).toBeVisible();
 await page.getByRole('button',{name:'Réessayer',exact:true}).click();
 await input.fill('https://vm.tiktok.com/NoorDemo/');
 await page.getByRole('button',{name:'Simuler la résolution'}).click();
 await page.getByRole('button',{name:'Annuler la résolution'}).click();
 await expect(input).toHaveValue('https://vm.tiktok.com/NoorDemo/');
 await page.getByRole('button',{name:'Simuler la résolution'}).click();
 await input.fill('https://youtu.be/AbCdEfGhI_1');
 await expect(page.getByText('Plateforme reconnue : YouTube',{exact:true})).toBeVisible();
 await input.fill('https://fb.watch/NoorDemo/');
 await page.getByRole('button',{name:'Simuler la résolution'}).click();
 await expect(input).toHaveValue('https://www.facebook.com/reel/123456789');
 await expect(page.getByText('Lien fictif de démonstration reconnu.')).toBeVisible();
 await page.getByRole('button',{name:'Simuler l’envoi'}).click();
 await expect(page.getByText('Vidéo soumise à validation humaine.')).toBeVisible();
 await expect(page.getByText('https://www.facebook.com/reel/123456789',{exact:true})).toBeVisible();
 expect(requests.every(url=>url.startsWith('http://127.0.0.1:8778/'))).toBeTruthy();
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});


test('official YouTube and TikTok frames mount only after consent and disappear on revocation',async({page})=>{
 const requests=[],unexpected=[];
 const app='https://noor.example';
 const modules=new Set(['video-link.mjs','video-player.mjs','video-frame.mjs','video-mount-controller.mjs','meta-reader-frame.mjs']);
 const fs=require('node:fs/promises'),path=require('node:path');
 const sources=new Map(await Promise.all([...modules].map(async name=>[name,await fs.readFile(path.join(process.cwd(),'community',name),'utf8')])));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin===app&&url.pathname==='/test'){
   return route.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':"default-src 'none'; script-src 'self'; frame-src https://www.youtube-nocookie.com https://www.tiktok.com; base-uri 'none'; object-src 'none'"},body:'<!doctype html><title>Playback test only</title><div id="mount"></div><button id="load">Load</button>'});
  }
  if(url.origin===app&&url.pathname.startsWith('/community/')&&sources.has(url.pathname.split('/').pop())){
   return route.fulfill({contentType:'text/javascript',body:sources.get(url.pathname.split('/').pop())});
  }
  if((url.origin==='https://www.youtube-nocookie.com'&&url.pathname==='/embed/AbCdEfGhI_1')||(url.origin==='https://www.tiktok.com'&&url.pathname==='/player/v1/123456789')){
   requests.push(url.href);
   return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Mock provider</title><p>Simulated provider frame</p>'});
  }
  if(url.origin===app&&url.pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
  unexpected.push(url.href);return route.abort();
 });
 await page.goto(app+'/test');
 await page.evaluate(async()=>{
  const {createVideoMountController}=await import('/community/video-mount-controller.mjs');
  window.fixture={post:null,controller:null,calls:0};
  window.fixture.controller=createVideoMountController({container:document.querySelector('#mount'),enabled:true,authorize:async()=>{window.fixture.calls++;return window.fixture.post;}});
  document.querySelector('#load').addEventListener('click',()=>window.fixture.controller.open({online:true,consent:true,title:'Mock video'}));
 });
 for(const [provider,videoUrl,origin] of [
  ['youtube','https://www.youtube.com/watch?v=AbCdEfGhI_1','https://www.youtube-nocookie.com'],
  ['tiktok','https://www.tiktok.com/@demo/video/123456789','https://www.tiktok.com']
 ]){
  await page.evaluate(({provider,videoUrl})=>{
   window.fixture.post={id:'fixture-'+provider,revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl};
   window.fixture.controller.setPost({id:window.fixture.post.id,revision:1,provider});
  },{provider,videoUrl});
  const before=requests.length;
  const denied=await page.evaluate(()=>window.fixture.controller.open({online:true,consent:false,title:'Mock video'}));
  expect(denied.phase).toBe('consent-required');
  expect(requests.length).toBe(before);
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.locator('#load').click();
  const frame=page.locator('#mount iframe');
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  await expect(frame).toHaveAttribute('allow','encrypted-media; fullscreen');
  expect(new URL(await frame.getAttribute('src')).origin).toBe(origin);
  await expect(page.frameLocator('#mount iframe').getByText('Simulated provider frame')).toBeVisible();
  expect(requests.length).toBe(before+1);
  await page.evaluate(()=>{window.fixture.post={...window.fixture.post,visible:false};return window.fixture.controller.revalidate();});
  await expect(frame).toHaveCount(0);
 }
 expect(unexpected).toEqual([]);
});

test('isolated Meta documents load only fixed official script URLs under intercepted browser requests',async({page})=>{
 const {createMetaEmbedDocument}=await import('../community/server/meta-embed-document.mjs');
 const {videoConsentKey}=await import('../community/video-player.mjs');
 const app='https://noor.example',embed='https://isolated.example.net';
 const docs=new Map(),scripts=[],unexpected=[];
 for(const [provider,videoUrl] of [
  ['facebook','https://www.facebook.com/reel/123456789'],
  ['instagram','https://www.instagram.com/reel/AbCd_12-3/']
 ]){
  const post={id:'fixture-'+provider,revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl};
  const doc=createMetaEmbedDocument(post,{enabled:true,online:true,consentKey:videoConsentKey(post),appOrigin:app,embedOrigin:embed,availability:{state:'embed-available',provider,sourceUrl:videoUrl,html:'<script src="https://evil.example/evil.js"></script>'}});
  expect(doc).not.toBeNull();docs.set('/'+provider,doc);
 }
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin===app&&url.pathname==='/test')return route.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':"default-src 'none'; frame-src https://isolated.example.net; base-uri 'none'"},body:'<!doctype html><title>Meta test only</title><div id="mount"></div>'});
  if(url.origin===embed&&docs.has(url.pathname)){
   const doc=docs.get(url.pathname);return route.fulfill({headers:doc.headers,body:doc.body});
  }
  if((url.origin==='https://connect.facebook.net'&&url.pathname==='/fr_FR/sdk.js')||(url.origin==='https://www.instagram.com'&&url.pathname==='/embed.js')){
   scripts.push(url.origin+url.pathname);
   return route.fulfill({contentType:'text/javascript',body:'document.body.setAttribute("data-mock-script","loaded");'});
  }
  if(url.origin===app&&url.pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
  unexpected.push(url.href);return route.abort();
 });
 await page.goto(app+'/test');
 expect(scripts).toEqual([]);
 for(const [provider,selector] of [['facebook','.fb-video'],['instagram','.instagram-media']]){
  await page.evaluate(({provider,embed})=>{
   const frame=document.createElement('iframe');
   frame.setAttribute('sandbox','allow-scripts allow-presentation');
   frame.src=embed+'/'+provider;
   document.querySelector('#mount').replaceChildren(frame);
  },{provider,embed});
  const frame=page.frameLocator('#mount iframe');
  await expect(frame.locator(selector)).toHaveCount(1);
  await expect(frame.locator('body')).toHaveAttribute('data-mock-script','loaded');
  const opaque=await page.evaluate(()=>{
   try{return document.querySelector('#mount iframe').contentWindow.document.body===null;}catch{return true;}
  });
  expect(opaque).toBe(true);
  await page.evaluate(()=>document.querySelector('#mount').replaceChildren());
 }
 expect(scripts).toEqual(['https://connect.facebook.net/fr_FR/sdk.js','https://www.instagram.com/embed.js']);
 expect(unexpected).toEqual([]);
});

test('Meta controller uses a real isolated POST navigation, never a proof in the URL',async({page})=>{
 const app='https://noor.example',embed='https://isolated.example.net';
 const proof='a'.repeat(43),calls=[],unexpected=[];
 const {createMetaReaderRoute}=await import('../community/server/meta-reader-route.mjs');
 const {createMetaEmbedDocument}=await import('../community/server/meta-embed-document.mjs');
 const {videoConsentKey}=await import('../community/video-player.mjs');
 const post={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.facebook.com/reel/123456789'};
 const doc=createMetaEmbedDocument(post,{enabled:true,online:true,consentKey:videoConsentKey(post),appOrigin:app,embedOrigin:embed,availability:{state:'embed-available',provider:'facebook',sourceUrl:post.videoUrl}});
 let used=false;
 const reader=createMetaReaderRoute({enabled:true,appOrigin:app,embedOrigin:embed,allowRequest:async()=>true,transport:{claim:async p=>{if(used||p!==proof)return null;used=true;return doc;}}});
 const names=['video-link.mjs','video-player.mjs','video-frame.mjs','video-mount-controller.mjs','meta-reader-frame.mjs'];
 const fs=require('node:fs/promises'),path=require('node:path');
 const sources=new Map(await Promise.all(names.map(async n=>[n,await fs.readFile(path.join(process.cwd(),'community',n),'utf8')])));
 await page.route('**/*',async route=>{
  const r=route.request(),url=new URL(r.url());
  if(url.origin===app&&url.pathname==='/test')return route.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':"default-src 'none'; script-src 'self'; frame-src "+embed+"; form-action "+embed+"; base-uri 'none'"},body:'<!doctype html><title>Meta POST test</title><div id="mount"></div><button id="load">Load</button>'});
  if(url.origin===app&&url.pathname.startsWith('/community/')&&sources.has(url.pathname.split('/').pop()))return route.fulfill({contentType:'text/javascript',body:sources.get(url.pathname.split('/').pop())});
  if(url.origin===embed&&url.pathname==='/community/meta-reader'){
   const headers=await r.allHeaders();
   calls.push({url:url.href,method:r.method(),body:r.postData(),origin:headers.origin});
   const result=await reader(new Request(url.href,{method:r.method(),headers,body:r.postData()}));
   return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()});
  }
  if(url.origin==='https://connect.facebook.net'&&url.pathname==='/fr_FR/sdk.js')return route.fulfill({contentType:'text/javascript',body:'document.body.setAttribute("data-mock-script","loaded");'});
  if(url.origin===app&&url.pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
  unexpected.push(url.href);return route.abort();
 });
 await page.goto(app+'/test');
 await page.evaluate(async({app,embed,post,proof})=>{
  const {createVideoMountController}=await import('/community/video-mount-controller.mjs');
  window.fixture={post};
  window.fixture.controller=createVideoMountController({container:document.querySelector('#mount'),enabled:true,authorize:async()=>window.fixture.post,prepareMeta:async()=>({ok:true,proof}),metaReaderOrigin:embed,appOrigin:app});
  window.fixture.controller.setPost({id:post.id,revision:1,provider:'facebook'});
  document.querySelector('#load').addEventListener('click',()=>window.fixture.controller.open({online:true,consent:true,title:'Mock video'}));
 },{app,embed,post,proof});
 expect(calls).toEqual([]);
 await page.locator('#load').click();
 await expect(page.locator('#mount iframe')).toHaveAttribute('sandbox','allow-scripts allow-presentation');
 await expect(page.frameLocator('#mount iframe').locator('body')).toHaveAttribute('data-mock-script','loaded');
 expect(calls).toEqual([{url:embed+'/community/meta-reader',method:'POST',body:'proof='+proof,origin:app}]);
 await expect(page.locator('#mount form')).toHaveCount(0);
 await page.evaluate(()=>{window.fixture.post={...window.fixture.post,visible:false};return window.fixture.controller.revalidate();});
 await expect(page.locator('#mount iframe')).toHaveCount(0);
 expect(unexpected).toEqual([]);
});

test('closed pilot feed renders only authorized RPC data and erases it on session change',async({page})=>{
 // Isolated fixture for the actual feed UI, not a deployed backend.
 const origin='http://127.0.0.1:8778';
 await page.route('**/community/feed-test-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.fallback():route.abort());
 await page.goto('/community/feed-test-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T10:11:12.123456+00:00';
  const state=window.pilotFixture={session:'one',eligible:true,liked:false,calls:[],hold:false};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push(name);
   if(name==='capabilities')return {data:{eligible:state.eligible,canWrite:state.eligible,rulesVersion:state.eligible?'pilot-1':null}};
   if(name==='set_like'){state.liked=args.desired;return {data:state.liked};}
   if(name==='list_comments')return {data:[{comment_id:id,pseudonym:'Noor',body:'Salam',created_at:at}]};
   if(name==='list_feed_with_video'){
    if(state.hold)await new Promise(resolve=>state.release=resolve);
    return {data:[{post_id:id,category:'reminder',body:'<img src=x onerror=alert(1)>',pseudonym:'Noor',created_at:at,like_count:state.liked?1:0,comment_count:1,liked:state.liked,revision:1,video_provider:null}]};
   }
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed');
 await expect(root.locator('article')).toHaveCount(0);
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await expect(root.locator('article')).toHaveCount(1);
 await expect(root.locator('article p').filter({hasText:'<img src=x onerror=alert(1)>'})).toBeVisible();
 await expect(root.locator('img')).toHaveCount(0);
 await root.getByRole('button',{name:'J’aime · 0'}).click();
 await expect(root.getByRole('button',{name:'J’aime · 1'})).toHaveAttribute('aria-pressed','true');
 await root.getByRole('button',{name:'Commentaires · 1'}).click();await expect(root.getByText('Noor : Salam')).toBeVisible();
 await page.evaluate(()=>{window.pilotFixture.hold=true;});
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await expect.poll(()=>page.evaluate(()=>typeof window.pilotFixture.release)).toBe('function');
 await page.evaluate(()=>{const s=window.pilotFixture;s.session='two';s.eligible=false;window.dispatchEvent(new Event('deen-auth-state'));s.release();});
 await expect(root.locator('article')).toHaveCount(0);
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await expect(root.getByRole('status')).toContainText('Accès réservé');
 await expect(root.locator('article')).toHaveCount(0);
 await page.evaluate(()=>{window.pilotFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await expect(root.getByRole('status')).toContainText('Connecte-toi');
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});

test('closed pilot composer requires explicit rules acceptance, preview and server receipt',async({page})=>{
 await page.route('**/community/composer-test-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/composer-test-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const state=window.writeFixture={accepted:false,calls:[],lose:false,session:'one'};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:state.accepted,rulesVersion:state.accepted?'pilot-1':null}};
   if(name==='accept_rules'){state.accepted=true;return {data:null};}
   if(name==='set_pseudonym')return {data:null};
   if(name==='list_feed_with_video')return {data:[{post_id:id,category:'reminder',body:'Rappel approuvé',pseudonym:'Noor',created_at:'2026-12-15T12:00:00Z',like_count:0,comment_count:0,liked:false,revision:1,video_provider:null}]};
   if(name==='create_post'||name==='create_comment'){if(state.lose)throw Error('response lost');return {data:id};}
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await expect(editor.getByRole('heading')).toContainText('pilot-1');
 await expect(editor.getByRole('button',{name:'Écrire une publication'})).toHaveCount(0);
 await editor.getByRole('button',{name:'J’accepte les règles'}).click();
 await expect(editor.getByRole('button',{name:'Choisir un pseudonyme'})).toBeEnabled();
 await editor.getByRole('button',{name:'Choisir un pseudonyme'}).click();
 await editor.locator('#deen-community-draft').fill('  Noor  ');
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 await expect(editor.locator('#deen-community-draft-preview')).toHaveText('Noor');
 await editor.getByRole('button',{name:'Confirmer et envoyer'}).click();
 await expect(editor.getByRole('status')).toContainText('Pseudonyme enregistré');
 await editor.getByRole('button',{name:'Écrire une publication'}).click();
 await editor.locator('#deen-community-draft').fill('https://example.test');
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 await expect(editor.getByRole('status')).toContainText('Texte invalide');
 await editor.locator('#deen-community-draft').fill('<b>Salam</b>');
 await editor.locator('select').selectOption('question');
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 await expect(editor.locator('#deen-community-draft-preview')).toHaveText('<b>Salam</b>');
 expect(await page.evaluate(()=>window.writeFixture.calls.filter(([name])=>name==='create_post').length)).toBe(0);
 await editor.getByRole('button',{name:'Confirmer et envoyer'}).click();
 await expect(editor.getByRole('status')).toContainText('en attente de modération');
 await expect(root.locator('article')).toHaveCount(1);
 await expect(root.locator('article')).not.toContainText('<b>Salam</b>');
 await root.getByRole('button',{name:'Écrire un commentaire'}).click();
 await editor.locator('#deen-community-draft').fill('Merci');
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 await page.evaluate(()=>{window.writeFixture.lose=true;});
 await editor.getByRole('button',{name:'Confirmer et envoyer'}).click();
 await expect(editor.getByRole('status')).toContainText('Envoi non confirmé');
 await expect(editor.getByRole('button',{name:'Confirmer et envoyer'})).toBeDisabled();
 await expect(editor.getByRole('button',{name:'Modifier'})).toBeDisabled();
 expect(await page.evaluate(()=>window.writeFixture.calls.filter(([name])=>name==='create_comment').length)).toBe(1);
 await page.evaluate(()=>{window.writeFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await expect(editor.locator('#deen-community-draft-preview')).toHaveCount(0);
 await expect(root.locator('article')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.length+sessionStorage.length)).toBe(0);
});

test('closed pilot safety actions require confirmation and refresh after blocking',async({page})=>{
 await page.route('**/community/safety-test-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/safety-test-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z';
  const state=window.safetyFixture={calls:[],blocked:false,session:'one'};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:state.blocked?[]:[{post_id:id,category:'reminder',body:'Rappel approuvé',pseudonym:'Noor',created_at:at,like_count:0,comment_count:0,liked:false,revision:1,video_provider:null}]};
   if(name==='report_content')return {data:id};
   if(name==='block_content_author'){state.blocked=true;return {data:id};}
   if(name==='list_blocked')return {data:state.blocked?[{block_token:id,pseudonym:'Noor'}]:[]};
   if(name==='unblock_member'){state.blocked=false;return {data:true};}
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();await expect(root.locator('article')).toHaveCount(1);
 await root.getByRole('button',{name:'Signaler',exact:true}).click();
 await editor.locator('#deen-report-reason').selectOption('spam');
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 expect(await page.evaluate(()=>window.safetyFixture.calls.filter(([n])=>n==='report_content').length)).toBe(0);
 await editor.getByRole('button',{name:'Confirmer le signalement'}).click();await expect(editor.getByRole('status')).toContainText('Signalement enregistré');
 await root.getByRole('button',{name:'Bloquer ce membre'}).click();
 expect(await page.evaluate(()=>window.safetyFixture.blocked)).toBe(false);
 await editor.getByRole('button',{name:'Confirmer le blocage',exact:true}).click();await expect(root.locator('article')).toHaveCount(0);
 await editor.getByRole('button',{name:'Membres bloqués'}).click();
 await editor.getByRole('button',{name:'Débloquer',exact:true}).click();
 await editor.getByRole('button',{name:'Confirmer le déblocage',exact:true}).click();
 await expect(root.locator('article')).toHaveCount(1);
 await expect(editor.getByText('Aucun membre bloqué.')).toBeVisible();
 await page.evaluate(()=>{window.safetyFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await expect(editor.getByText('Aucun membre bloqué.')).toHaveCount(0);
 await expect(root.locator('article')).toHaveCount(0);
});

test('own content view shows server status without publishing pending text in the feed',async({page})=>{
 await page.route('**/community/own-test-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/own-test-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z';
  const state=window.ownFixture={session:'one',status:'pending'};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:[]};
   if(name==='my_content')return {data:[{content_id:id,category:args.kind==='post'?'reminder':null,body:args.kind==='post'?'Mon texte privé':'Mon commentaire',status:state.status,revision:1,created_at:at,updated_at:at}]};
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();await editor.getByRole('button',{name:'Mes publications'}).click();
 await expect(editor.getByText('Statut de modération : En attente')).toBeVisible();
 await expect(editor.getByText('Mon texte privé')).toBeVisible();await expect(root.locator('article')).toHaveCount(0);
 await page.evaluate(()=>window.ownFixture.status='rejected');
 await editor.getByRole('button',{name:'Mes publications'}).click();await expect(editor.getByText('Statut de modération : Refusé')).toBeVisible();
 await editor.getByRole('button',{name:'Mes commentaires'}).click();await expect(editor.getByText('Mon commentaire')).toBeVisible();
 await page.evaluate(()=>{window.ownFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await expect(editor.getByText('Mon commentaire')).toHaveCount(0);
});

test('author can edit and withdraw through explicit revision-bound confirmation',async({page})=>{
 await page.route('**/community/own-edit-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/own-edit-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z';
  const state=window.editFixture={session:'one',revision:1,status:'approved',body:'Original',calls:[]};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:state.status==='approved'?[{post_id:id,category:'reminder',body:state.body,pseudonym:'Noor',created_at:at,like_count:0,comment_count:0,liked:false,revision:state.revision,video_provider:null}]:[]};
   if(name==='my_content')return {data:[{content_id:id,category:'reminder',body:state.body,status:state.status,revision:state.revision,created_at:at,updated_at:at}]};
   if(name==='edit_my_content'&&args.expected_revision===state.revision){state.body=args.new_body;state.status='pending';return {data:++state.revision};}
   if(name==='withdraw_my_content'&&args.expected_revision===state.revision){state.status='removed';return {data:++state.revision};}
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();await editor.getByRole('button',{name:'Mes publications'}).click();
 await editor.getByRole('button',{name:'Modifier le contenu'}).click();
 await expect(editor.locator('#deen-community-draft')).toHaveValue('Original');
 await editor.locator('#deen-community-draft').fill('Nouveau texte');
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 expect(await page.evaluate(()=>window.editFixture.revision)).toBe(1);
 await editor.getByRole('button',{name:'Confirmer et envoyer'}).click();
 await expect(editor.getByText('Statut de modération : En attente')).toBeVisible();
 await expect(root.locator('article')).toHaveCount(0);
 await editor.getByRole('button',{name:'Retirer du fil'}).click();
 await expect(editor.getByText('Cette action ne supprime pas définitivement les données conservées.',{exact:false})).toBeVisible();
 expect(await page.evaluate(()=>window.editFixture.revision)).toBe(2);
 await editor.getByRole('button',{name:'Confirmer le retrait'}).click();
 await expect(editor.getByText('Statut de modération : Retiré')).toBeVisible();
 await expect(editor.getByRole('button',{name:'Modifier le contenu'})).toHaveCount(0);
 await expect(editor.getByRole('button',{name:'Retirer du fil'})).toHaveCount(0);
 expect(await page.evaluate(()=>window.editFixture.revision)).toBe(3);
});

test('private moderation queue requires server scopes and explicit reasoned review',async({page})=>{
 await page.route('**/community/moderation-live-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/moderation-live-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z';
  const state=window.modFixture={session:'one',scopes:['posts'],reviewed:false,calls:[]};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:[]};
   if(name==='my_moderator_scopes')return {data:state.scopes};
   if(name==='pending_posts')return state.scopes.includes('posts')?{data:state.reviewed?[]:[{post_id:id,revision:2,category:'question',body:'Pending review',pseudonym:'Noor',queue:'priority',created_at:at}]}:{error:{code:'42501'}};
   if(name==='review_post'&&state.scopes.includes('posts')&&args.expected_revision===2){state.reviewed=true;return {data:null};}
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();await editor.getByRole('button',{name:'Vérifier mes droits de modération'}).click();
 const panel=editor.locator('#deen-community-moderation');
 await expect(panel.getByRole('button',{name:'Commentaires à vérifier'})).toHaveCount(0);
 await panel.getByRole('button',{name:'Publications à vérifier'}).click();await expect(panel.getByText('Pending review')).toBeVisible();
 await panel.getByRole('button',{name:'Approuver'}).click();
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();await expect(editor.getByText('Texte invalide ou trop long.')).toBeVisible();
 await editor.locator('#deen-moderation-reason').fill('Relecture humaine');
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();await expect(panel.getByText('Aucun contenu en attente.')).toBeVisible();
 expect(await page.evaluate(()=>window.modFixture.calls.filter(([name])=>name==='review_post').length)).toBe(1);
 await page.evaluate(()=>{window.modFixture.scopes=[];});
 await panel.getByRole('button',{name:'Publications à vérifier'}).click();
 await expect(editor.getByText('Accès de modération indisponible.')).toBeVisible();await expect(panel).toHaveCount(0);
 await page.evaluate(()=>{window.modFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await expect(editor.getByText('Accès de modération indisponible.')).toHaveCount(0);
});

test('report-only moderator can review and close a report without content sanctions',async({page})=>{
 await page.route('**/community/report-mod-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/report-mod-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z';
  const state=window.reportFixture={session:'one',status:'open',calls:[]};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:[]};
   if(name==='my_moderator_scopes')return {data:['reports']};
   if(name==='list_reports')return {data:state.status==='closed'?[]:[{report_id:id,target_type:'post',target_id:id,reason_code:'spam',details:'Test',report_status:state.status,content_body:'<b>Example</b>',content_status:'approved',priority:1,created_at:at}]};
   if(name==='review_report'&&args.expected_status===state.status){state.status=args.next_status;return {data:true};}
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor'),panel=editor.locator('#deen-community-moderation');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();await editor.getByRole('button',{name:'Vérifier mes droits de modération'}).click();
 await expect(panel.getByRole('button',{name:'Publications à vérifier'})).toHaveCount(0);
 await panel.getByRole('button',{name:'Signalements à traiter'}).click();await expect(panel.getByText('Contenu signalé : <b>Example</b>')).toBeVisible();await expect(panel.locator('b')).toHaveCount(0);
 await panel.getByRole('button',{name:'Prendre en charge'}).click();
 await editor.locator('#deen-report-review-reason').fill('Lecture humaine');
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();
 await expect(panel.getByText('En cours',{exact:true})).toBeVisible();
 await panel.getByRole('button',{name:'Clore : résolu'}).click();
 await expect(editor.getByText('La clôture du signalement ne retire pas automatiquement le contenu et ne sanctionne pas le membre.')).toBeVisible();
 await editor.locator('#deen-report-review-reason').fill('Vérification terminée');
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();
 await expect(panel.getByText('Aucun contenu en attente.')).toBeVisible();
 expect(await page.evaluate(()=>window.reportFixture.calls.filter(([name])=>name==='review_report').length)).toBe(2);
 expect(await page.evaluate(()=>window.reportFixture.calls.some(([name])=>/sanction|remove_published/.test(name)))).toBe(false);
 await page.evaluate(()=>{window.reportFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await expect(panel).toHaveCount(0);
});

test('discipline proposal requires both scopes and founder authorization remains server-side',async({page})=>{
 await page.route('**/community/discipline-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/discipline-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z';
  const state=window.disciplineFixture={session:'one',scopes:['reports','discipline'],founder:false,proposed:false,decided:false,calls:[]};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:[]};
   if(name==='my_moderator_scopes')return {data:state.scopes};
   if(name==='list_reports')return {data:[{report_id:id,target_type:'post',target_id:id,reason_code:'spam',details:'Test',report_status:'reviewing',content_body:'Example',content_status:'approved',priority:1,created_at:at}]};
   if(name==='issue_warning')return {data:id};
   if(name==='propose_sanction'){state.proposed=true;return {data:id};}
   if(name==='pending_sanctions')return state.founder?{data:state.proposed&&!state.decided?[{proposal_id:id,report_id:id,pseudonym:'Noor',kind:'temporary',duration_hours:24,reason:'Review',created_at:at}]:[]}:{error:{code:'42501'}};
   if(name==='decide_sanction'&&state.founder){state.decided=true;return {data:true};}
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor'),panel=editor.locator('#deen-community-moderation');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();await editor.getByRole('button',{name:'Vérifier mes droits de modération'}).click();
 await panel.getByRole('button',{name:'Signalements à traiter'}).click();
 await panel.getByRole('button',{name:'Émettre un avertissement'}).click();await editor.locator('#deen-discipline-reason').fill('Respecter les règles');
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();await expect(editor.getByText('Avertissement enregistré.')).toBeVisible();
 await panel.getByRole('button',{name:'Proposer une suspension'}).click();
 await editor.locator('#deen-sanction-duration').fill('24');await editor.locator('#deen-discipline-reason').fill('Review');
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();await expect(editor.getByText('Proposition enregistrée, en attente d’une décision.')).toBeVisible();
 expect(await page.evaluate(()=>window.disciplineFixture.decided)).toBe(false);
 await panel.getByRole('button',{name:'Décisions des fondateurs'}).click();await expect(editor.getByText('Accès fondateur avec authentification renforcée requis.')).toBeVisible();
 await page.evaluate(()=>{window.disciplineFixture.founder=true;});
 await panel.getByRole('button',{name:'Décisions des fondateurs'}).click();await expect(panel.getByText('Suspension temporaire · 24 heures')).toBeVisible();
 await panel.getByRole('button',{name:'Confirmer la sanction'}).click();await editor.locator('#deen-discipline-reason').fill('Independent review');
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();await expect(panel.getByText('Aucun contenu en attente.')).toBeVisible();
 expect(await page.evaluate(()=>window.disciplineFixture.calls.filter(([name])=>name==='decide_sanction').length)).toBe(1);
 await page.evaluate(()=>{window.disciplineFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});await expect(panel).toHaveCount(0);
});

test('restricted member retains private appeal access without loading the community feed',async({page})=>{
 await page.route('**/community/personal-appeal-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/personal-appeal-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z';
  const state=window.appealFixture={session:'one',submitted:false,calls:[]};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push(name);
   if(name==='capabilities')return {data:{eligible:false,canWrite:false,rulesVersion:null}};
   if(name==='my_sanction_status')return {data:{restricted:true,banned:true,suspendedUntil:null}};
   if(name==='my_warnings')return {data:[]};
   if(name==='my_sanction_decisions')return {data:[{proposal_id:id,kind:'permanent',reason:'Private reason',effective_until:null,created_at:at}]};
   if(name==='my_appeals')return {data:state.submitted?[{appeal_id:id,proposal_id:id,explanation:'Please review',status:'pending',review_reason:null,restriction_lifted:false,created_at:at,reviewed_at:null}]:[]};
   if(name==='submit_appeal'){state.submitted=true;return {data:id};}
   throw Error('unexpected RPC '+name);
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor'),panel=editor.locator('#deen-personal-decisions');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await editor.getByRole('button',{name:'Mes avertissements et décisions'}).click();await expect(panel.getByText('Private reason')).toBeVisible();
 await panel.getByRole('button',{name:'Contester cette décision'}).click();await editor.locator('#deen-appeal-reason').fill('Please review');
 await editor.getByRole('button',{name:'Envoyer le recours'}).click();await expect(panel.getByText('Recours en attente')).toBeVisible();
 await expect(panel.getByRole('button',{name:'Contester cette décision'})).toHaveCount(0);
 expect(await page.evaluate(()=>window.appealFixture.calls.includes('list_feed_with_video'))).toBe(false);
 await page.evaluate(()=>{window.appealFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});await expect(panel).toHaveCount(0);
});

test('founder administration separates appointment from scoped permissions and revocation',async({page})=>{
 await page.route('**/community/founder-admin-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/founder-admin-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const state=window.adminFixture={session:'one',founder:false,moderator:false,scopes:[],calls:[]};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:[]};
   if(name==='my_moderator_scopes')return {data:['posts','comments','reports','discipline']};
   if(name==='moderator_directory')return state.founder?{data:state.moderator||args.exact_pseudonym==='Noor'?[{member_id:id,pseudonym:'Noor',moderator:state.moderator,scopes:state.scopes,eligible_for_role:true}]:[]}:{error:{code:'42501'}};
   if(name==='set_moderator'&&state.founder){state.moderator=args.enabled;state.scopes=[];return {data:true};}
   if(name==='set_moderator_scopes'&&state.founder&&state.moderator){state.scopes=args.requested;return {data:true};}
   throw Error('unexpected RPC');
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor'),mod=editor.locator('#deen-community-moderation'),panel=editor.locator('#deen-founder-admin');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();await editor.getByRole('button',{name:'Vérifier mes droits de modération'}).click();
 await mod.getByRole('button',{name:'Administration des modérateurs'}).click();
 await expect(editor.getByText('Droits de fondateur et authentification renforcée requis.')).toBeVisible();await expect(panel).toHaveCount(0);
 await page.evaluate(()=>window.adminFixture.founder=true);
 await mod.getByRole('button',{name:'Administration des modérateurs'}).click();await expect(panel.getByText('Aucun résultat.')).toBeVisible();
 await panel.locator('#deen-admin-search').fill('Noor');await panel.getByRole('button',{name:'Rechercher',exact:true}).click();
 await panel.getByRole('button',{name:'Nommer modérateur'}).click();await editor.locator('#deen-admin-reason').fill('Nomination vérifiée');
 await editor.getByRole('button',{name:'Confirmer la décision'}).click();await expect(panel.getByRole('button',{name:'Modifier les autorisations'})).toBeVisible();
 expect(await page.evaluate(()=>window.adminFixture.scopes)).toEqual([]);
 await panel.getByRole('button',{name:'Modifier les autorisations'}).click();await editor.getByRole('checkbox',{name:'Discipline'}).check();
 await editor.locator('#deen-admin-reason').fill('Droits limités');await editor.getByRole('button',{name:'Confirmer la décision'}).click();
 await expect(editor.getByText('Texte invalide ou trop long.')).toBeVisible();
 await editor.getByRole('checkbox',{name:'Signalements'}).check();await editor.getByRole('button',{name:'Confirmer la décision'}).click();
 await expect(panel.getByText('Signalements · Discipline',{exact:true})).toHaveCount(0);
 await expect(panel.getByText('Discipline · Signalements',{exact:true})).toBeVisible();
 await panel.getByRole('button',{name:'Révoquer le rôle'}).click();await editor.locator('#deen-admin-reason').fill('Fin de mission');await editor.getByRole('button',{name:'Confirmer la décision'}).click();
 await expect(panel.getByRole('button',{name:'Nommer modérateur'})).toBeVisible();
 expect(await page.evaluate(()=>window.adminFixture.scopes)).toEqual([]);
 await page.evaluate(()=>{window.adminFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});await expect(panel).toHaveCount(0);
});

test('video attachment preview and separate human moderation never auto-load a provider',async({page})=>{
 await page.route('**/community/video-write-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 const external=[];await page.route(/^https:\/\/(?:[^/]+\.)?(?:youtube\.com|youtu\.be|tiktok\.com|facebook\.com|instagram\.com)\//,route=>{external.push(route.request().url());return route.abort();});
 await page.goto('/community/video-write-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T12:00:00Z',url='https://www.youtube.com/watch?v=abcdefghijk';
  const state=window.videoWriteFixture={session:'one',pending:false,calls:[]};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:[]};
   if(name==='create_video_post'){state.pending=true;return {data:id};}
   if(name==='my_moderator_scopes')return {data:['posts']};
   if(name==='pending_video_posts')return {data:state.pending?[{post_id:id,revision:1,category:'reminder',body:'Salam',pseudonym:'Noor',queue:'manual',created_at:at,video_url:url}]:[]};
   if(name==='review_video_post'){state.pending=false;return {data:null};}
   throw Error('unexpected RPC '+name);
  }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor'),mod=editor.locator('#deen-community-moderation');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await editor.getByRole('button',{name:'Écrire une publication'}).click();
 await editor.locator('#deen-community-draft').fill('Salam');
 const input=editor.locator('#deen-community-video-link');
 await input.fill('https://vm.tiktok.com/abc');await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 await expect(editor.getByRole('alert')).toHaveText('Ce lien court doit être remplacé par le lien direct de la vidéo.');
 await input.fill('https://youtu.be/abcdefghijk?si=tracking');await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 await expect(editor.getByText('https://www.youtube.com/watch?v=abcdefghijk',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>window.videoWriteFixture.calls.some(([name])=>name==='create_video_post'))).toBe(false);
 await editor.getByRole('button',{name:'Confirmer et envoyer'}).click();
 await expect(editor.getByText('Envoi confirmé : en attente de modération.')).toBeVisible();
 await editor.getByRole('button',{name:'Vérifier mes droits de modération'}).click();
 await mod.getByRole('button',{name:'Vidéos à vérifier'}).click();
 await mod.getByRole('button',{name:'Approuver',exact:true}).click();
 await editor.locator('#deen-moderation-reason').fill('Vérification humaine');
 const link=editor.getByRole('link',{name:'Ouvrir la vidéo sur la plateforme externe'});
 await expect(link).toHaveAttribute('rel','noopener noreferrer');
 await expect(link).toHaveAttribute('href','https://www.youtube.com/watch?v=abcdefghijk');
 const confirm=editor.getByRole('button',{name:'Confirmer la décision'});
 await expect(confirm).toBeDisabled();
 await editor.locator('#deen-video-reviewed').check();await expect(confirm).toBeEnabled();
 await confirm.click();await expect(mod.getByText('Aucun contenu en attente.')).toBeVisible();
 const calls=await page.evaluate(()=>window.videoWriteFixture.calls);
 expect(calls.filter(([name])=>name==='create_video_post')).toEqual([['create_video_post',{category:'reminder',body:'Salam',video_url:'https://www.youtube.com/watch?v=abcdefghijk'}]]);
 expect(calls.filter(([name])=>name==='review_video_post')).toEqual([['review_video_post',{target:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',expected_revision:1,expected_video_url:'https://www.youtube.com/watch?v=abcdefghijk',outcome:'approved',reason:'Vérification humaine',video_reviewed:true}]]);
 expect(external).toEqual([]);
 await page.evaluate(()=>{window.videoWriteFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});await expect(mod).toHaveCount(0);
});

test('community playback is explicitly gated and tears down on logout',async({page})=>{
 await page.route('**/community/playback-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 const requests=[];
 await page.route('https://www.youtube-nocookie.com/**',route=>{requests.push(route.request().url());return route.fulfill({contentType:'text/html',body:'<p>Mock player</p>'});});
 await page.goto('/community/playback-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed,COMMUNITY_PLAYBACK_ENABLED}=await import('./feed-view.mjs');
  if(COMMUNITY_PLAYBACK_ENABLED!==false)throw Error('release gate');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const state=window.playbackFixture={session:'one',allowed:true,calls:[]};
  mountCommunityFeed({enabled:true,playbackEnabled:true,doc:document,sessionKey:()=>state.session,rpc:async(name,args)=>{
   state.calls.push([name,args]);
   if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
   if(name==='list_feed_with_video')return {data:[{post_id:id,category:'reminder',body:'Salam',pseudonym:'Noor',created_at:'2026-12-15T12:00:00Z',like_count:0,comment_count:0,liked:false,revision:2,video_provider:'youtube'}]};
   if(name==='get_post_video_revision')return {data:state.allowed?'https://www.youtube.com/watch?v=abcdefghijk':null};
   throw Error('unexpected RPC '+name);
  }});
 });
 const root=page.locator('#deen-community-feed');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 const play=root.getByRole('button',{name:'Lire la vidéo · YouTube'});
 await play.click();await expect(root.getByRole('button',{name:'Autoriser et afficher le lecteur'})).toBeVisible();
 expect(requests).toEqual([]);
 expect(await page.evaluate(()=>window.playbackFixture.calls.filter(([name])=>name==='get_post_video_revision'))).toEqual([]);
 await page.evaluate(()=>window.playbackFixture.allowed=false);
 await root.getByRole('button',{name:'Autoriser et afficher le lecteur'}).click();
 await expect(root.getByText('Vidéo indisponible ou autorisation expirée.')).toBeVisible();
 await expect(root.locator('iframe')).toHaveCount(0);expect(requests).toEqual([]);
 await page.evaluate(()=>window.playbackFixture.allowed=true);
 await play.click();await root.getByRole('button',{name:'Autoriser et afficher le lecteur'}).click();
 const frame=root.locator('iframe');await expect(frame).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=0&playsinline=1');
 await expect(frame).toHaveAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
 await expect.poll(()=>requests.length).toBe(1);
 await page.evaluate(()=>{window.playbackFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await expect(frame).toHaveCount(0);
});

test('short video links resolve only by consent and never submit automatically',async({page})=>{
 await page.route('**/community/short-link-host.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'}));
 await page.goto('/community/short-link-host.html');
 await page.evaluate(async()=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const state=window.shortLinkFixture={session:'one',calls:[],resolutions:[],answer:'https://www.facebook.com/reel/1234'};
  mountCommunityFeed({enabled:true,doc:document,sessionKey:()=>state.session,
   resolveVideoLink:async(source,{consent})=>{state.resolutions.push([source,consent]);return {ok:true,value:{url:state.answer}};},
   rpc:async(name,args)=>{
    state.calls.push([name,args]);
    if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
    if(name==='list_feed_with_video')return {data:[]};
    if(name==='create_video_post')return {data:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'};
    throw Error('unexpected RPC '+name);
   }});
 });
 const root=page.locator('#deen-community-feed'),editor=root.locator('#deen-community-editor');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 await editor.getByRole('button',{name:'Écrire une publication'}).click();
 await editor.locator('#deen-community-draft').fill('Salam');
 const input=editor.locator('#deen-community-video-link');
 await input.fill('https://vm.tiktok.com/abc');
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 expect(await page.evaluate(()=>window.shortLinkFixture.resolutions)).toEqual([]);
 const resolve=editor.getByRole('button',{name:'Résoudre le lien court'});
 await resolve.click();
 await expect(editor.getByText('Impossible de résoudre ce lien. Réessaie ou colle le lien direct.')).toBeVisible();
 await expect(input).toHaveValue('https://vm.tiktok.com/abc');
 await page.evaluate(()=>window.shortLinkFixture.answer='https://www.tiktok.com/@noor/video/1234');
 await resolve.click();await expect(input).toHaveValue('https://www.tiktok.com/@noor/video/1234');
 await expect(editor.getByText('Lien direct obtenu. Vérifie-le avant publication.')).toBeVisible();
 expect(await page.evaluate(()=>window.shortLinkFixture.calls.filter(([name])=>name==='create_video_post'))).toEqual([]);
 await editor.getByRole('button',{name:'Aperçu avant envoi'}).click();
 await editor.getByRole('button',{name:'Confirmer et envoyer'}).click();
 await expect(editor.getByText('Envoi confirmé : en attente de modération.')).toBeVisible();
 expect(await page.evaluate(()=>window.shortLinkFixture.calls.filter(([name])=>name==='create_video_post'))).toEqual([['create_video_post',{category:'reminder',body:'Salam',video_url:'https://www.tiktok.com/@noor/video/1234'}]]);
});

test('Meta reader mounts only from trusted isolated HTTPS configuration after consent',async({page})=>{
 const fs=require('node:fs'),path=require('node:path');
 const app='https://noor-app.example',embed='https://noor-reader.example';
 const graph=new Set(['feed-view.mjs','feed-client.mjs','contract.mjs','video-link.mjs','video-mount-controller.mjs','video-player.mjs','video-frame.mjs','meta-reader-frame.mjs','video-services.mjs','video-resolution-client.mjs','meta-render-client.mjs']);
 // Fail with the precise missing dependency before Chromium imports the fixture.
 // Keep serving only the reviewed client modules, never server code or arbitrary paths.
 for(const name of graph){
  const source=fs.readFileSync(path.resolve('community',name),'utf8');
  for(const [,dependency] of source.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)){
   expect(graph.has(dependency),name+' requires '+dependency+' in the isolated fixture').toBe(true);
  }
 }
 const transfers=[];
 await page.route(app+'/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  if(name==='meta-host.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body><section id="community"><div id="deen-community-pilot">Closed</div></section></body></html>'});
  if(graph.has(name))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.resolve('community',name),'utf8')});
  return route.abort();
 });
 await page.route(embed+'/**',route=>{
  transfers.push({method:route.request().method(),url:route.request().url(),body:route.request().postData()});
  return route.fulfill({contentType:'text/html',body:'<!doctype html><p>Mock isolated reader</p>'});
 });
 await page.goto(app+'/community/meta-host.html');
 await page.evaluate(async({app,embed})=>{
  const {mountCommunityFeed}=await import('./feed-view.mjs');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',second='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const state=window.metaFixture={session:'one',allowed:true,prepares:[],calls:[],reply:'denied'};
  const row=(id,provider)=>({post_id:id,category:'reminder',body:provider,pseudonym:'Noor',created_at:'2026-12-15T12:00:00Z',like_count:0,comment_count:0,liked:false,revision:2,video_provider:provider});
  mountCommunityFeed({enabled:true,playbackEnabled:true,doc:document,sessionKey:()=>state.session,
   metaPlayback:{enabled:true,readerOrigin:embed,prepare:async({id,revision,consent,language})=>{
    state.prepares.push({id,revision,consent,language});
    return state.reply==='ok'?{ok:true,proof:'A'.repeat(43),src:'https://evil.example/ignored'}:{ok:false,code:'render-denied'};
   }},
   rpc:async(name,args)=>{
    state.calls.push([name,args]);
    if(name==='capabilities')return {data:{eligible:true,canWrite:true,rulesVersion:'pilot-1'}};
    if(name==='list_feed_with_video')return {data:[row(id,'facebook'),row(second,'instagram')]};
    if(name==='get_post_video_revision')return {data:state.allowed?(args.target===id?'https://www.facebook.com/reel/1234':'https://www.instagram.com/reel/AbCd_12-3/'):null};
    throw Error('unexpected RPC '+name);
   }});
 },{app,embed});
 const root=page.locator('#deen-community-feed');
 await root.getByRole('button',{name:'Actualiser le fil'}).click();
 const fb=root.getByRole('button',{name:'Lire la vidéo · Facebook'});
 const ig=root.getByRole('button',{name:'Lire la vidéo · Instagram'});
 await expect(ig).toBeVisible();
 await fb.click();expect(transfers).toEqual([]);
 expect(await page.evaluate(()=>window.metaFixture.prepares)).toEqual([]);
 const consent=root.getByRole('button',{name:'Autoriser et afficher le lecteur'});
 await consent.click();await expect(root.getByText('Vidéo indisponible ou autorisation expirée.')).toBeVisible();
 expect(transfers).toEqual([]);await expect(root.locator('iframe')).toHaveCount(0);
 await page.evaluate(()=>window.metaFixture.reply='ok');
 await ig.click();await consent.click();
 const frame=root.locator('iframe');
 await expect(frame).toHaveAttribute('sandbox','allow-scripts allow-presentation');
 await expect(frame).toHaveAttribute('referrerpolicy','no-referrer');
 await expect.poll(()=>transfers.length).toBe(1);
 expect(transfers[0]).toEqual({method:'POST',url:embed+'/community/meta-reader',body:'proof='+'A'.repeat(43)});
 expect(await page.evaluate(()=>window.metaFixture.prepares.at(-1))).toEqual({id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',revision:2,consent:true,language:'fr'});
 await page.evaluate(()=>{window.metaFixture.session=null;window.dispatchEvent(new Event('deen-auth-state'));});
 await expect(frame).toHaveCount(0);
});
