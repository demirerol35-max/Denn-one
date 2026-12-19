// A synthetic, non-speech browser transport fixture. Not a model or corpus.
import {RecitationCapture} from '../../recitation-capture.mjs';
import {replayThroughCapture} from '../../scripts/recitation-replay.mjs';
import {runMeasuredReplay} from '../../scripts/recitation-measured-replay.mjs';
export async function runReplayBrowserFixture(measured=false){
 const data=new Uint8Array(44+9600*2),view=new DataView(data.buffer);
 const tag=(i,s)=>data.set(new TextEncoder().encode(s),i);
 tag(0,'RIFF');view.setUint32(4,data.length-8,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,16000,true);view.setUint32(28,32000,true);
 view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,9600*2,true);
 for(let i=0;i<9600;i++)view.setInt16(44+i*2,Math.round(16000*Math.sin(i*Math.PI*2*440/16000)),true);
 let track,rms=0,drains=0,interval,microphoneRequests=0,subscriber=null,emitted=false;
 const devices=navigator.mediaDevices,original=devices.getUserMedia;
 devices.getUserMedia=()=>{microphoneRequests++;throw Error('real microphone forbidden during file replay')};
 const capture=new RecitationCapture();
 const session={subscribe(fn){subscriber=fn;return ()=>{subscriber=null}},async end(){this.state='ended'},dispose(){}};
 if(!measured)capture.session=session;
 const flag=(id,timeMs)=>({type:'checker',id,errorClass:'wrong_word',location:{surah:112,ayah:1,word:2},state:'confirmed',timeMs});
 capture.engine={startMemorization(){return session},async listen(session,{prepared}){
  const stream=await prepared.stream,context=prepared.context;
  track=stream.getAudioTracks()[0];
  const input=context.createMediaStreamSource(stream),analyser=context.createAnalyser();
  analyser.fftSize=1024;input.connect(analyser);
  const frames=new Float32Array(analyser.fftSize);
  interval=setInterval(()=>{
   analyser.getFloatTimeDomainData(frames);
   rms=Math.max(rms,Math.sqrt(frames.reduce((sum,v)=>sum+v*v,0)/frames.length));
   if(measured&&!emitted&&rms>.1){emitted=true;subscriber?.(flag('first',0));subscriber?.(flag('first',1));}
  },15);
  return {async stop(){drains++;clearInterval(interval);input.disconnect();if(measured)subscriber?.(flag('drain',580));await session.end()}};
 },async dispose(){clearInterval(interval)}};
 try{
  const output=measured?await runMeasuredReplay({capture,bytes:data,passage:{surah:112,counts:[4],from:1,to:1}}):null;
  const report=output?.transport??await replayThroughCapture({capture,bytes:data,setupTimeoutMs:4000,tailMs:250});
  return {report,measurement:output?.measurement,rms,drains,microphoneRequests,released:track?.readyState==='ended'&&capture.context===null};
 }finally{clearInterval(interval);devices.getUserMedia=original;await capture.close()}
}
