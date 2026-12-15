import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Noor Al-Imene is the public name while identifiers and backup compatibility are preserved',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));assert.equal(manifest.name,'Noor Al-Imene');assert.equal(manifest.short_name,'Noor Al-Imene');assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./vision.html');
 const html=read('vision.html');assert.ok(html.includes('NOOR AL-IMENE'));assert.ok(html.includes('<title>Noor Al-Imene'));assert.ok(html.includes("application:'Deen One'"));assert.ok(html.includes("data.application!=='Deen One'"));assert.ok(html.includes('deen-app-theme'));
 assert.ok(read('android/app/src/main/AndroidManifest.xml').includes('android:label="Noor Al-Imene"'));assert.ok(read('android/app/build.gradle.kts').includes('applicationId = "com.deenone.prayers"'));
 for(const p of ['privacy-policy.html','terms-of-use.html','delete-account.html'])assert.ok(read(p).includes('Noor Al-Imene'));
 assert.ok(read('ios/README.md').includes('CFBundleDisplayName'));
});

test('approved opening artwork has a local optional path without changing the app icon',()=>{
 const html=read('vision.html'),script=read('opening-artwork.js'),shell=read('service-worker.js');
 assert.ok(html.includes('src="./opening-artwork.js"'));
 assert.ok(html.includes('object-fit:contain'));
 assert.ok(html.includes('id="deen-opening-skip"'));
 assert.ok(html.includes('src="./deen-one-icon.svg"'));
 assert.ok(script.includes("image.src='./noor-opening.webp'"));
 assert.ok(script.includes("image.addEventListener('error'"));
 assert.ok(script.includes("overlay.isConnected"));
 assert.ok(shell.includes("'./noor-opening.webp'"));
 assert.ok(read('android/app/build.gradle.kts').includes('"noor-opening.webp"'));
 assert.ok(read('android/app/src/main/java/com/deenone/prayers/BundledWebContent.kt').includes('"webp" -> "image/webp"'));
});
