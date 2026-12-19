import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {shellStamp} from '../scripts/stamp-web-shell.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
function stampedScript(asset){
 const {assets,stamp}=shellStamp(read('service-worker.js'));
 const path='./'+asset;
 assert.ok(assets.includes(path),asset+' must belong to the public offline shell');
 return 'src="'+stamp(path)+'"';
}
test('Noor Al-Imene is the public name while identifiers and backup compatibility are preserved',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));assert.equal(manifest.name,'Noor Al-Imene');assert.equal(manifest.short_name,'Noor Al-Imene');assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./vision.html');
 const html=read('vision.html');assert.ok(html.includes('NOOR AL-IMENE'));assert.ok(html.includes('<title>Noor Al-Imene'));assert.ok(html.includes("application:'Deen One'"));assert.ok(html.includes("data.application!=='Deen One'"));assert.ok(html.includes('deen-app-theme'));
 assert.ok(read('android/app/src/main/AndroidManifest.xml').includes('android:label="Noor Al-Imene"'));assert.ok(read('android/app/build.gradle.kts').includes('applicationId = "com.deenone.prayers"'));
 for(const p of ['privacy-policy.html','terms-of-use.html','delete-account.html'])assert.ok(read(p).includes('Noor Al-Imene'));
 assert.ok(read('ios/README.md').includes('CFBundleDisplayName'));
});

test('approved opening artwork has a local optional path and a shared compact app icon',()=>{
 const html=read('vision.html'),script=read('opening-artwork.js'),shell=read('service-worker.js');
 assert.ok(html.includes(stampedScript('opening-artwork.js')));
 assert.ok(html.includes('object-fit:contain'));
 assert.ok(html.includes('id="deen-opening-skip"'));
 assert.ok(html.includes('src="./deen-one-icon.svg"'));
 assert.ok(script.includes("image.src='./noor-opening.webp'"));
 assert.ok(script.includes("image.addEventListener('error'"));
 assert.ok(script.includes("stage.append(verse)"));
 assert.ok(html.includes("aspect-ratio:941/1672"));
 assert.match(html,/\.deen-opening-artwork-message\{[^}]*top:74%/);
 assert.ok(script.includes("overlay.isConnected"));
 assert.ok(shell.includes("'./noor-opening.webp'"));
 assert.ok(read('android/app/build.gradle.kts').includes('"noor-opening.webp"'));
 assert.ok(read('android/app/src/main/java/com/deenone/prayers/BundledWebContent.kt').includes('"webp" -> "image/webp"'));
});

test('approved opening artwork bytes and image-only build triggers are checked',t=>{
 for(const file of ['.github/workflows/android-ci.yml','.github/workflows/home-v2-tests.yml']){
  const workflow=read(file);
  assert.equal((workflow.match(/- 'noor-opening\.webp'/g)||[]).length,2,file);
 }
 const path=new URL('../noor-opening.webp',import.meta.url);
 if(!fs.existsSync(path)){
  t.diagnostic('Approved artwork not yet uploaded; original opening fallback remains in use.');
  return;
 }
 const bytes=fs.readFileSync(path);
 assert.equal(bytes.length,159328);
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'726b5b23578c3ec5f2f6bf0c799d3105cdb58d47f59ccf2f596e59742b81e7dd');
});

test('Noor emblem paths are shared between the web and native launcher and notifications',()=>{
 const icon=read('deen-one-icon.svg'),native=read('android/app/src/main/res/drawable/deen_one_launcher.xml'),notification=read('android/app/src/main/res/drawable/deen_one_notification.xml');
 assert.doesNotMatch(icon,/<text\b|Deen One/);
 const paths=[...icon.matchAll(/<g fill="url\(#gold\)">([\s\S]*?)<\/g>/g)][0][1].matchAll(/<path d="([^"]+)"/g);
 for(const [,d] of paths){assert.ok(native.includes('android:pathData="'+d+'"'));assert.ok(notification.includes('android:pathData="'+d+'"'));}
 assert.match(read('vision.html'),/noor-brand-label"><img class="noor-brand-mark"/);
 assert.match(read('watch.html'),/class="brand"><img src="\.\/deen-one-icon\.svg"/);
 for(const name of ['prayer_widget','prayer_widget_horizontal','prayer_widget_next','prayer_widget_royal','widget_daily_hijri','widget_daily_reflection','widget_daily_verse'])
  assert.match(read('android/app/src/main/res/layout/'+name+'.xml'),/android:src="@drawable\/deen_one_launcher"/);
});

test('opening honors the saved app language without inline CSP changes',()=>{
 const script=read('opening-artwork.js');
 assert.ok(script.includes("localStorage.getItem('deen-app-language')"));
 assert.ok(script.includes("Object.hasOwn(copy,lang)"));
 assert.ok(script.includes("overlay.dir=lang==='ar'?'rtl':'ltr'"));
 assert.ok(script.includes("overlay.setAttribute('aria-label',dialogLabel)"));
});

test('opening keeps native and web loading colors aligned and preserves a bounded fallback',()=>{
 const html=read('vision.html'),script=read('opening-artwork.js');
 assert.ok(html.includes('rel="preload" as="image" href="./noor-opening.webp"'));
 assert.ok(html.includes('deen-opening-fallback-reveal 0s .6s both'));
 assert.ok(script.includes("overlay.classList.add('deen-opening-artwork-fallback')"));
 assert.ok(read('android/app/src/main/res/values/styles.xml').includes('name="android:windowBackground">#063B2C'));
 assert.ok(read('android/app/src/main/java/com/deenone/prayers/MainActivity.kt').includes('setBackgroundColor(android.graphics.Color.rgb(6, 59, 44))'));
 const shell=read('service-worker.js');
 const cacheVersion=shell.match(/const CACHE = 'deen-one-shell-v(\d+)'/);
 assert.ok(cacheVersion && Number(cacheVersion[1])>=225,'Opening refinements require cache V225 or newer');
 for(const asset of ['opening-artwork.js','noor-opening.webp'])assert.ok(shell.includes("'./"+asset+"'"),asset+' must be cached');
});

test('home polish script is packaged in the offline shell',()=>{
 assert.ok(read('vision.html').includes(stampedScript('home-polish.js')));
 assert.ok(read('service-worker.js').includes("'./home-polish.js'"));
});

test('immersive opening uses the approved artwork as decorative edge extensions and always restores Android bars',()=>{
 const html=read('vision.html'),script=read('opening-artwork.js');
 assert.ok(html.includes('top:121.147715cqw;bottom:29.968119cqw;background-size:100% 668.8%'));
 assert.ok(html.includes('bottom:0;height:29.968119cqw;background-size:100% auto'));
 assert.ok(html.includes('z-index:0;height:auto;aspect-ratio:941/1672'));
 assert.ok(html.includes('z-index:2;top:calc(50% + 45.589798cqw)'));
 assert.doesNotMatch(html,/\.deen-opening-stage::[^{}]+\{[^}]*scaleY\(-1\)/);
 assert.ok(html.includes('overflow:hidden;isolation:isolate'));
 assert.ok(script.includes('if(controls)stage.append(controls)'));
 assert.ok(script.includes("type:'openingFinished'"));
 const native=read('android/app/src/main/java/com/deenone/prayers/MainActivity.kt');
 assert.ok(native.includes('controller.hide(androidx.core.view.WindowInsetsCompat.Type.systemBars())'));
 assert.ok(native.includes('root.postDelayed({ finishOpeningImmersive() }, 4500L)'));
 assert.ok(native.includes('override fun onPause() {\n        finishOpeningImmersive()'));
 assert.ok(native.includes('if (type == "openingFinished")'));
});
