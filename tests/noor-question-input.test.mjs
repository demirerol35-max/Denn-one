import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wireNoorQuestionInput} from '../recitation-review-ui.mjs';

// Exercise the real event wiring without a DOM, audio, storage or network.
function fixture(){
 const input=new EventTarget(),search=new EventTarget(),submitted=[];
 let suggestion=null,revoked=0;
 input.value='';
 wireNoorQuestionInput(input,search,()=>{
  submitted.push(input.value);suggestion=input.value||null;input.value='';
 },()=>{suggestion=null;revoked++;});
 const key=(extra={})=>{
  const event=Object.assign(new Event('keydown',{cancelable:true}),{key:'Enter',...extra});
  input.dispatchEvent(event);return event.defaultPrevented;
 };
 return {input,search,submitted,key,click:()=>search.dispatchEvent(new Event('click')),
  edit:value=>{input.value=value;input.dispatchEvent(new Event('input'));},
  suggestion:()=>suggestion,revoked:()=>revoked};
}

test('IME Enter with keyCode 229 or isComposing leaves the current Noor question untouched',()=>{
 const f=fixture(),question='ما هي الغنة؟';f.edit(question);
 assert.equal(f.key({keyCode:229,isComposing:false}),false);
 assert.equal(f.key({isComposing:true}),false);
 assert.equal(f.input.value,question);
 assert.deepEqual(f.submitted,[]);
 assert.equal(f.key(),true);
 assert.deepEqual(f.submitted,[question]);assert.equal(f.input.value,'');
});

test('held Enter and duplicate empty Enter or click cannot replace a pending Noor topic',()=>{
 const f=fixture();f.edit('Comment mémoriser ?');
 assert.equal(f.key({repeat:true}),true);assert.deepEqual(f.submitted,[]);
 f.key();assert.equal(f.suggestion(),'Comment mémoriser ?');assert.equal(f.input.value,'');
 f.key({repeat:true});f.key();f.click();
 assert.deepEqual(f.submitted,['Comment mémoriser ?']);assert.equal(f.suggestion(),'Comment mémoriser ?');
 // Actual edits still revoke confirmation and a new question can be searched.
 f.edit('What is ghunnah?');assert.equal(f.suggestion(),null);assert.equal(f.revoked(),2);
 f.click();assert.deepEqual(f.submitted,['Comment mémoriser ?','What is ghunnah?']);
});

test('unrelated keys and whitespace-only submissions do not propose a Noor topic',()=>{
 const f=fixture();f.edit('   ');
 assert.equal(f.key({key:'Escape'}),false);f.click();f.key();
 assert.equal(f.input.value,'');assert.deepEqual(f.submitted,[]);
});
