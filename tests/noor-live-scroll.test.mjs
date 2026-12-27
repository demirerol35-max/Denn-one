import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiveWordScroller} from '../recitation-live-panel.mjs';

function fixture(){
 const word={top:245,bottom:275},other={top:30,bottom:60};
 const viewport={scrollTop:0,scrollHeight:900,clientHeight:100,clientTop:2,
  contains:w=>w===word||w===other,
  getBoundingClientRect:()=>({top:100,bottom:204})};
 for(const w of [word,other])w.getBoundingClientRect=()=>({top:w.top-viewport.scrollTop,bottom:w.bottom-viewport.scrollTop});
 const scroller=createLiveWordScroller();
 const state={enabled:true,active:true,visible:true,following:true,locked:true,viewport,word};
 return {scroller,state,viewport,word,other};
}

test('live text scroll reveals an offscreen word within the text viewport only',()=>{
 const {scroller,state,viewport}=fixture();
 assert.equal(scroller.update(state),true);
 assert.equal(viewport.scrollTop,85);
 assert.equal(scroller.update(state),false);
 assert.equal(viewport.scrollTop,85);
});

test('visible words and repeated callbacks do not pull the reader back',()=>{
 const {scroller,state,viewport,word,other}=fixture();
 word.top=125;word.bottom=155;
 assert.equal(scroller.update(state),false);
 assert.equal(viewport.scrollTop,0);
 viewport.scrollTop=200;
 assert.equal(scroller.update(state),false);
 assert.equal(viewport.scrollTop,200);
 assert.equal(scroller.update({...state,word:other}),true);
 assert.equal(viewport.scrollTop,0);
});

test('scrolling is opt-in and stops on hidden, manual, lost and finished states',()=>{
 for(const key of ['enabled','active','visible','following','locked']){
  const {scroller,state,viewport}=fixture();
  assert.equal(scroller.update({...state,[key]:false}),false);
  assert.equal(viewport.scrollTop,0);
  assert.equal(scroller.update(state),true);
  viewport.scrollTop=0;
  assert.equal(scroller.update({...state,[key]:false}),false);
  assert.equal(viewport.scrollTop,0);
  assert.equal(scroller.update(state),true);
 }
});

test('scroll is clamped, ignores detached targets and retries after a hidden layout',()=>{
 const {scroller,state,viewport,word}=fixture();
 assert.equal(scroller.update({...state,word:{}}),false);
 viewport.clientHeight=0;
 assert.equal(scroller.update(state),false);
 viewport.clientHeight=100;word.top=1000;word.bottom=1030;
 assert.equal(scroller.update(state),true);
 assert.equal(viewport.scrollTop,800);
 scroller.reset();viewport.scrollTop=0;
 assert.equal(scroller.update(state),true);
 assert.equal(viewport.scrollTop,800);
});
test('a viewport resize refits the same tracked word without repeated scrolling at the original size',()=>{
 const {scroller,state,viewport}=fixture();
 viewport.clientWidth=390;
 assert.equal(scroller.update(state),true);
 assert.equal(viewport.scrollTop,85);
 // Rotation shrinks the visible text region while the engine is still on the same word.
 viewport.clientHeight=55;viewport.clientWidth=844;
 assert.equal(scroller.update(state),true);
 assert.equal(viewport.scrollTop,130);
 viewport.scrollTop=180;
 assert.equal(scroller.update(state),false);
 assert.equal(viewport.scrollTop,180);
});
