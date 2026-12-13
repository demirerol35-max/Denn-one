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
