// Isolated developer calibration page. No model or private WAV is accepted.
import {runTransportProbe} from './recitation-transport-calibration.mjs';
const button=document.querySelector('button');
let status='ready',result=null;
window.noorCalibration=Object.freeze({status:()=>status,result:()=>result});
button.disabled=false;
button.addEventListener('click',async event=>{
 if(!event.isTrusted||status!=='ready')return;
 status='running';button.disabled=true;
 try{result=await runTransportProbe();status='complete'}
 catch{status='failed'}
});
