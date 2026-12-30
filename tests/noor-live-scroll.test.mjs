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

test('immersive scroll uses the actual clipped display, not an oversized text region',()=>{
 const {scroller,state,viewport,word}=fixture();
 viewport.clientHeight=600;word.top=550;word.bottom=580;
 const clipped={...state,clip:{top:0,bottom:400},readingBand:true};
 assert.equal(scroller.update(clipped),true);
 const rect=word.getBoundingClientRect();
 assert.ok(rect.top>=102&&rect.bottom<=400);
 assert.ok(rect.bottom<=102+(400-102)*.64);
 const after=viewport.scrollTop;
 assert.equal(scroller.update(clipped),false);
 assert.equal(viewport.scrollTop,after);
});

test('immersive scroll starts before a word reaches the bottom and respects manual navigation',()=>{
 const {scroller,state,viewport,word}=fixture();
 viewport.clientHeight=500;word.top=440;word.bottom=470;
 assert.equal(scroller.update({...state,readingBand:true}),true);
 assert.ok(word.getBoundingClientRect().top<250);
 const after=viewport.scrollTop;
 assert.equal(scroller.update({...state,readingBand:true,following:false}),false);
 assert.equal(viewport.scrollTop,after);
});

test('changing visual clipping refits the same word even if the CSS viewport did not resize',()=>{
 const {scroller,state,viewport,word}=fixture();
 viewport.clientHeight=500;word.top=340;word.bottom=370;
 assert.equal(scroller.update({...state,clip:{top:0,bottom:600}}),false);
 assert.equal(scroller.update({...state,clip:{top:0,bottom:300},readingBand:true}),true);
 assert.ok(word.getBoundingClientRect().bottom<=300);
});

test('moving the outer page by 18 pixels cannot rearm tracking of an unchanged word',()=>{
 const {scroller,state,viewport,word,other}=fixture();
 let displacement=0;
 viewport.getBoundingClientRect=()=>({top:100+displacement,bottom:204+displacement});
 for(const node of [word,other])node.getBoundingClientRect=()=>({top:node.top+displacement-viewport.scrollTop,bottom:node.bottom+displacement-viewport.scrollTop});
 assert.equal(scroller.update(state),true);
 assert.equal(viewport.scrollTop,85);
 // The reader scrolls the text back; a layout shift or manual movement
 // of the app must not make a duplicate recognition fight that choice.
 viewport.scrollTop=0;displacement=-18;
 assert.equal(scroller.update(state),false);
 assert.equal(viewport.scrollTop,0);
 // A genuinely different recognized word is still eligible for following.
 other.top=450;other.bottom=480;
 assert.equal(scroller.update({...state,word:other}),true);
 assert.ok(viewport.scrollTop>0);
});

test('moving the viewport and clipping frame together is not a change to the immersive reading area',()=>{
 const {scroller,state,viewport,word}=fixture();
 let displacement=0;
 viewport.clientHeight=500;
 word.top=440;word.bottom=470;
 viewport.getBoundingClientRect=()=>({top:100+displacement,bottom:604+displacement});
 word.getBoundingClientRect=()=>({top:word.top+displacement-viewport.scrollTop,bottom:word.bottom+displacement-viewport.scrollTop});
 const currentClip=()=>({top:100+displacement,bottom:500+displacement});
 assert.equal(scroller.update({...state,clip:currentClip(),readingBand:true}),true);
 viewport.scrollTop=0;displacement=-18;
 assert.equal(scroller.update({...state,clip:currentClip(),readingBand:true}),false);
 assert.equal(viewport.scrollTop,0);
 // An actual reduction of the visual reading frame must refit the word.
 assert.equal(scroller.update({...state,clip:{top:100+displacement,bottom:300+displacement},readingBand:true}),true);
 assert.ok(word.getBoundingClientRect().bottom<=300+displacement);
});
