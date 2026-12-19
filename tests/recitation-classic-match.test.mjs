import test from 'node:test';
import assert from 'node:assert/strict';
import {classicReferenceForms,classicReferenceMatches,classicWords,alignClassicTranscript} from '../recitation-classic-match.mjs';

const forms=raw=>raw.split(/\s+/).map(classicReferenceForms);
test('ordinary Arabic transcription aligns with the explicit Uthmani superscript alif in Al-Fatiha',()=>{
 const ref=forms('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ مَٰلِكِ يَوْمِ ٱلدِّينِ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ');
 const heard=classicWords('بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين');
 const out=alignClassicTranscript(ref,heard,heard.length);
 assert.equal(out.matched,29);assert.equal(out.uncertain,0);
 assert.ok(out.state.every(state=>state==='recognized'));
});
test('only explicit reference orthography supplies an alternate alif form',()=>{
 assert.equal(classicReferenceMatches(classicReferenceForms('مَٰلِكِ'),'مالك'),true);
 assert.equal(classicReferenceMatches(classicReferenceForms('مَلِكِ'),'مالك'),false);
 assert.equal(classicReferenceMatches(classicReferenceForms('ٱلْعَٰلَمِينَ'),'الظالمين'),false);
 assert.equal(classicReferenceMatches(classicReferenceForms('صِرَٰطَ'),'طريق'),false);
});
test('expected repeated word wins over a later two-word anchor',()=>{
 const out=alignClassicTranscript(forms('الله الرحيم الله الرحمن'),classicWords('الله الرحمن'),2);
 assert.equal(out.state[0],'recognized');assert.equal(out.state[2],'pending');
 assert.equal(out.matched,2);
});
test('skipped words are not validated; interim words are not counted',()=>{
 const ref=forms('بسم الله الرحمن الرحيم الحمد لله');
 const out=alignClassicTranscript(ref,classicWords('الحمد لله'),2);
 assert.equal(out.matched,2);assert.equal(out.uncertain,4);
 assert.ok(out.state.slice(0,4).every(s=>s==='uncertain'));
 const interim=alignClassicTranscript(ref,classicWords('بسم الله'),1);
 assert.equal(interim.matched,1);assert.equal(interim.state[1],'interim');
});
