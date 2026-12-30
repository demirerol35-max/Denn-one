const test=require('node:test');
const assert=require('node:assert/strict');
const {prepareHomeBoundary}=require('./fixtures/home-test-clock.cjs');

test('home threshold setup preserves its exact two-second lead-in even after a slow load',async()=>{
 for(const instant of ['2026-12-04T10:59:58Z','2026-12-03T22:59:58Z','2026-12-13T04:59:58Z']){
  const at=Date.parse(instant),transition=at+2000;
  let time,ready=false,paused=false;
  const page={
   clock:{async pauseAt(target){assert.ok(ready);assert.ok(time<=target.getTime());time=target.getTime();paused=true;}},
   async evaluate(){assert.ok(paused);return time;}
  };
  // With the old fixture, a 3.5s load had already crossed this boundary.
  assert.ok(at+3500>transition);
  await prepareHomeBoundary(page,instant,async setupTime=>{
   time=Date.parse(setupTime)+3500;
   assert.ok(time<at);
   ready=true;
  });
  assert.equal(transition-time,2000);
 }
});

test('home boundary setup waits for screen readiness and rejects an incorrect paused instant',async()=>{
 const instant='2026-12-04T10:59:58Z';
 let ready=false;
 const page={clock:{async pauseAt(){assert.equal(ready,true);}},async evaluate(){return Date.parse(instant)+1;}};
 await assert.rejects(prepareHomeBoundary(page,instant,async()=>{await Promise.resolve();ready=true;}),/not paused/);
});
