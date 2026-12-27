import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expected,verifyPreview} from '../scripts/verify-recitation-visual-preview.mjs';
// Synthetic headers exercise the validator only, never delivered as screenshots.
function header(width,height){
 const bytes=Buffer.alloc(100);Buffer.from('89504e470d0a1a0a','hex').copy(bytes);
 bytes.writeUInt32BE(13,8);bytes.write('IHDR',12);bytes.writeUInt32BE(width,16);bytes.writeUInt32BE(height,20);return bytes;
}
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'noor-visual-test-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const nested=join(root,'browser');mkdirSync(nested);
 for(const [name,type] of Object.entries(expected))writeFileSync(join(nested,name),type==='notice'?'Les événements vocaux sont simulés ; pas un Samsung physique.':type==='landscape'?header(844,390):header(390,844));
 return {root,nested};
}
test('all designated screenshots and explicit simulated-session notice are required',t=>{
 const {root,nested}=fixture(t);
 assert.equal(verifyPreview(root).files,8);
 rmSync(join(nested,'noor-visual-07-nouvel-accueil.png'));
 assert.throws(()=>verifyPreview(root),/Missing visual preview/);
});
test('wrong orientation, invalid PNG, missing notice and unexpected file are rejected',t=>{
 const {root,nested}=fixture(t),name='noor-visual-04-lecture-simulee-paysage.png',file=join(nested,name);
 writeFileSync(file,header(390,844));assert.throws(()=>verifyPreview(root),/dimensions/);
 writeFileSync(file,'not a png');assert.throws(()=>verifyPreview(root),/Invalid visual PNG/);
 writeFileSync(file,header(844,390));writeFileSync(join(nested,'noor-visual-LISEZ-MOI.txt'),'no context');assert.throws(()=>verifyPreview(root),/disclosure/);
 writeFileSync(join(nested,'noor-visual-LISEZ-MOI.txt'),'événements vocaux sont simulés ; pas un Samsung physique');
 writeFileSync(join(nested,'noor-visual-unexpected.png'),header(390,844));assert.throws(()=>verifyPreview(root),/Unexpected/);
});
test('every allowlisted preview is produced by the isolated real UI scenario and gated before upload',()=>{
 const spec=readFileSync(new URL('./noor-live-mushaf.spec.cjs',import.meta.url),'utf8');
 const workflow=readFileSync(new URL('../.github/workflows/full-regression.yml',import.meta.url),'utf8');
 // Check both directions: the next screenshot cannot silently pass unit
 // tests and first fail five minutes later at the artifact gate.
 const emitted=[...spec.matchAll(/testInfo\.outputPath\('([^']*noor-visual-[^']+)'\)/g)].map(match=>match[1]);
 assert.equal(new Set(emitted).size,emitted.length,'Duplicate visual preview producer');
 assert.deepEqual(emitted.sort(),Object.keys(expected).sort(),'Every emitted preview must have an explicit allowlist entry and vice versa');
 const guard=workflow.indexOf('node scripts/verify-recitation-visual-preview.mjs');
 assert.ok(guard>=0&&guard<workflow.indexOf('name: noor-recitation-visual-preview'));
 assert.match(workflow,/name: noor-recitation-visual-preview/);
 assert.match(workflow,/test-results\/\*\*\/noor-visual-\*\.png/);
});
