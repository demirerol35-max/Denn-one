// FSRS-6 memory formulas (Free Spaced Repetition Scheduler, open-spaced-repetition).
// Written for whole civil days: no same-day steps, no random shift of dates.
// Published default weights, fitted on general flashcards. They have not been
// calibrated on Quran recitation: results are estimates, never a certification.
export const FSRS_WEIGHTS=Object.freeze([0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,
 0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542]);
export const AGAIN=1,HARD=2,GOOD=3,EASY=4;
const w=FSRS_WEIGHTS,DECAY=-w[20],FACTOR=0.9**(1/DECAY)-1,S_MIN=0.001,S_MAX=36500;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const grade=g=>Number.isInteger(g)&&g>=AGAIN&&g<=EASY;
const memory=m=>Number.isFinite(m?.stability)&&m.stability>=S_MIN&&m.stability<=S_MAX&&
 Number.isFinite(m.difficulty)&&m.difficulty>=1&&m.difficulty<=10;
const firstDifficulty=g=>w[4]-Math.exp((g-1)*w[5])+1;

// Estimated chance of recalling after this many whole days.
export function recallAfter(days,stability){
 if(!Number.isFinite(days)||days<0||!Number.isFinite(stability)||stability<S_MIN)return null;
 return (1+FACTOR*days/stability)**DECAY;
}
// Whole days until the estimate reaches the chosen level, at least one.
export function intervalFor(stability,retention=.9,maximum=S_MAX){
 if(!Number.isFinite(stability)||stability<S_MIN||!(retention>=.7&&retention<=.99)||!(maximum>=1))return null;
 return Math.min(maximum,Math.max(1,Math.round(stability*(retention**(1/DECAY)-1)/FACTOR)));
}
// New memory state after a review. `days` is the time since the previous one.
export function reviewMemory(previous,days,g){
 if(!grade(g))return null;
 if(previous==null)return {stability:Math.max(w[g-1],.1),difficulty:clamp(firstDifficulty(g),1,10)};
 if(!memory(previous)||!Number.isInteger(days)||days<1)return null;
 const {stability:s,difficulty:d}=previous,r=recallAfter(days,s);
 const stability=g===AGAIN?
  Math.min(s,w[11]*d**-w[12]*((s+1)**w[13]-1)*Math.exp((1-r)*w[14])):
  s*(1+Math.exp(w[8])*(11-d)*s**-w[9]*(Math.exp((1-r)*w[10])-1)*(g===HARD?w[15]:1)*(g===EASY?w[16]:1));
 const moved=d-w[6]*(g-3)*(10-d)/9;
 return {stability:clamp(stability,S_MIN,S_MAX),difficulty:clamp(w[7]*firstDifficulty(EASY)+(1-w[7])*moved,1,10)};
}
