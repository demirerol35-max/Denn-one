// Home threshold tests must not spend their two-second lead-in loading the
// application. Let real browser timers run during setup, then pause exactly
// at the initial test instant. The 60s margin exceeds the Home test timeout
// (30s); no assertion around the transition needs a tolerance or a retry.
const HOME_SETUP_MARGIN_MS=60000;

async function prepareHomeBoundary(page,instant,setup){
 const at=new Date(instant);
 if(!Number.isFinite(at.getTime()))throw Error('Invalid boundary instant');
 await setup(new Date(at.getTime()-HOME_SETUP_MARGIN_MS).toISOString());
 await page.clock.pauseAt(at);
 const actual=await page.evaluate(()=>Date.now());
 if(actual!==at.getTime())throw Error('Home test clock was not paused at the requested instant');
}

module.exports={prepareHomeBoundary};
