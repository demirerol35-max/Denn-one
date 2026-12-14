export const AUDIO_CACHE = 'deen-quran-audio-v1';
export const MAX_AUDIO_BYTES = 200 * 1024 * 1024;
export const RECITERS = { 'ar.alafasy': 'Mishary Rashid Alafasy', 'ar.husary': 'Mahmoud Khalil Al-Husary', 'ar.abdurrahmaansudais': 'Abdurrahmaan As-Sudais' };
export function validAudioUrl(value) {
 try { const u=new URL(value),m=u.pathname.match(/^\/quran\/audio\/(64|128|192)\/(ar\.[a-z]+)\/([0-9]+)\.mp3$/);return u.protocol==='https:'&&u.host==='cdn.islamic.network'&&!u.username&&!u.password&&!u.search&&!u.hash&&!!m&&Object.hasOwn(RECITERS,m[2])&&Number(m[3])>=1&&Number(m[3])<=6236; } catch{return false}
}
export function validQueue(q) {
 return !!q&&Number.isInteger(q.surah)&&q.surah>=1&&q.surah<=114&&typeof q.title==='string'&&q.title.length>0&&q.title.length<=160&&Object.hasOwn(RECITERS,q.reciter)&&Array.isArray(q.tracks)&&q.tracks.length>0&&q.tracks.length<=286&&q.tracks.every((t,i)=>t.verse===i+1&&validAudioUrl(t.url)&&t.url.includes('/'+q.reciter+'/'));
}
export function normalizeSettings(s={}) {
 const speed=Number(s.speed);return {speed:Number.isFinite(speed)?Math.min(1.5,Math.max(.75,speed)):1,repeat:!!s.repeat,repeatCount:[1,3,5,10].includes(Number(s.repeatCount))?Number(s.repeatCount):1,gap:[0,3,5,10].includes(Number(s.gap))?Number(s.gap):0};
}
export function readHistory(storage=globalThis.localStorage) {
 try {const value=JSON.parse(storage.getItem('deen-quran-listening')||'[]');return Array.isArray(value)?value.filter(v=>v&&Number.isInteger(v.surah)&&v.surah>=1&&v.surah<=114&&Number.isInteger(v.index)&&v.index>=0&&v.index<286&&Object.hasOwn(RECITERS,v.reciter)&&Number.isFinite(v.position)&&v.position>=0&&v.position<=3600000&&typeof v.title==='string'&&v.title.length<=160).slice(0,50):[];}catch{return []}
}
export function saveListening(state,storage=globalThis.localStorage) {
 if(!state?.surah||!state.reciter)return;
 const entry={surah:state.surah,title:String(state.title||'').slice(0,160),reciter:state.reciter,index:state.index,position:Math.max(0,Math.min(3600000,state.position||0)),at:Date.now()};
 try{storage.setItem('deen-quran-listening',JSON.stringify([entry,...readHistory(storage).filter(x=>x.surah!==entry.surah||x.reciter!==entry.reciter)].slice(0,50)))}catch{}
}
// Persist only changed listening progress. A transition to pause/stop/end or
// a different track is immediate; ordinary playback progress is throttled.
export function shouldSaveListening(state,previous,elapsed){
 if(!state?.surah)return false;
 if(!previous||state.surah!==previous.surah||state.reciter!==previous.reciter||state.index!==previous.index)return true;
 const changed=state.position!==previous.position||state.reason!==previous.reason||!!state.playing!==!!previous.playing;
 if(!changed)return false;
 return !state.playing||state.reason==='ended'||elapsed>=5000;
}
export class NativeMedia {
 constructor(bridge){this.bridge=bridge;this.pending=new Map();this.seq=0;this.onstate=()=>{};bridge.onmessage=e=>{let msg;try{msg=JSON.parse(e.data)}catch{return}if(msg.event==='state')this.onstate(msg.state);const callback=this.pending.get(msg.id);if(callback){this.pending.delete(msg.id);callback(msg)}}}
 request(type,payload){return new Promise((resolve,reject)=>{const id=++this.seq;const timer=setTimeout(()=>{this.pending.delete(id);reject(Error('Native media timeout'))},8000);this.pending.set(id,msg=>{clearTimeout(timer);msg.ok?resolve(msg):reject(Error('Native media rejected'))});try{this.bridge.postMessage(JSON.stringify({id,type,payload}))}catch(e){clearTimeout(timer);this.pending.delete(id);reject(e)}})}
}
export class WebQuranPlayer {
 constructor({audioFactory=()=>new Audio(),cacheStorage=globalThis.caches,now=()=>Date.now()}={}) {
  this.audioFactory=audioFactory;this.cacheStorage=cacheStorage;this.now=now;this.settings=normalizeSettings();this.queue=null;this.index=0;this.repeated=0;this.token=0;this.audio=null;this.playing=false;this.position=0;this.duration=0;this.gapTimer=null;this.sleepTimer=null;this.sleepAt=0;this.onstate=()=>{};this.reason='paused';this.objectUrl=null;
 }
 state(){return {...(this.queue?{surah:this.queue.surah,title:this.queue.title,reciter:this.queue.reciter,total:this.queue.tracks.length}:{}),index:this.index,position:this.audio?Math.round((this.audio.currentTime||0)*1000):this.position,duration:this.audio&&Number.isFinite(this.audio.duration)?Math.round(this.audio.duration*1000):this.duration,playing:this.playing,reason:this.reason,speed:this.settings.speed,sleepRemaining:Math.max(0,this.sleepAt-this.now())}}
 emit(){this.onstate(this.state())}
 cancel(){this.token++;clearTimeout(this.gapTimer);this.gapTimer=null;if(this.audio){this.position=Math.round((this.audio.currentTime||0)*1000);this.audio.onended=null;this.audio.ontimeupdate=null;this.audio.onerror=null;this.audio.onpause=null;this.audio.onplay=null;this.duration=Number.isFinite(this.audio.duration)?Math.round(this.audio.duration*1000):0;const audio=this.audio;audio.pause();
   // Detach the old media source before revoking its URL or replacing the player.
   // pause() alone may leave a network request or decoder resources alive.
   if(typeof audio.removeAttribute==='function'&&typeof audio.load==='function'){audio.removeAttribute('src');audio.load()}
  }if(this.objectUrl){URL.revokeObjectURL(this.objectUrl);this.objectUrl=null}}
 async load(queue,index=0,position=0){if(!validQueue(queue)||!Number.isInteger(index)||index<0||index>=queue.tracks.length)throw Error('Invalid playlist');this.cancel();this.queue=queue;this.index=index;this.duration=0;this.position=position;this.repeated=0;this.audio=null;return this.playTrack(position)}
 async playTrack(position=0){
  this.cancel();const token=this.token;this.playing=true;this.reason='loading';this.emit();
  const url=this.queue.tracks[this.index].url;let source=url;
  try {const response=await this.cacheStorage?.open(AUDIO_CACHE).then(c=>c.match(url));if(token!==this.token)return;if(response){const blob=await response.blob();if(token!==this.token)return;source=this.objectUrl=URL.createObjectURL(blob)}}catch{}
  if(token!==this.token)return;
  const audio=this.audioFactory();this.audio=audio;audio.preload='auto';audio.src=source;audio.playbackRate=this.settings.speed;audio.preservesPitch=true;
  const seek=()=>{if(token===this.token&&position>0){const duration=Number.isFinite(audio.duration)?audio.duration*1000:3600000;audio.currentTime=Math.max(0,Math.min(position,duration))/1000}};
  audio.addEventListener('loadedmetadata',seek,{once:true});
  audio.ontimeupdate=()=>{if(token!==this.token)return;if(this.sleepAt&&this.now()>=this.sleepAt){this.sleepAt=0;this.pause('sleep');return}this.emit()};
  audio.onpause=()=>{if(token===this.token&&this.playing&&!audio.ended){this.position=Math.round((audio.currentTime||0)*1000);this.playing=false;this.reason='interrupted';this.emit()}};
  audio.onplay=()=>{if(token===this.token){this.playing=true;this.reason='playing';this.emit()}};
  audio.onerror=()=>{if(token===this.token)this.pause('error')};
  audio.onended=()=>{if(token!==this.token||!this.playing)return;this.repeated++;const repeat=this.settings.repeat||this.repeated<this.settings.repeatCount;
   if(!repeat&&this.index===this.queue.tracks.length-1){this.playing=false;this.reason='ended';this.position=0;this.emit();return}
   this.reason='gap';this.emit();this.gapTimer=setTimeout(()=>{this.gapTimer=null;if(token!==this.token||!this.playing)return;if(!repeat){this.index++;this.repeated=0}else if(this.repeated>=this.settings.repeatCount)this.repeated=0;void this.playTrack()},this.settings.gap*1000);
  };
  try{await audio.play();if(token!==this.token)audio.pause();else {this.reason='playing';this.emit()}}catch{if(token===this.token)this.pause('error')}
 }
 async play(){if(!this.queue)return;if(this.reason==='ended')return this.load(this.queue,0,0);if(this.playing)return;return this.playTrack(this.position)}
 pause(reason='paused'){this.cancel();this.audio=null;this.playing=false;this.reason=reason;this.emit()}
 stop(){this.pause('stopped');this.position=0;this.setSleep(0);this.emit()}
 seek(position){const duration=this.state().duration||3600000;this.position=Math.max(0,Math.min(duration,Number(position)||0));if(this.audio)this.audio.currentTime=this.position/1000;this.emit()}
 async skip(delta){if(this.queue)return this.load(this.queue,Math.max(0,Math.min(this.queue.tracks.length-1,this.index+delta)),0)}
 configure(settings){this.settings=normalizeSettings({...this.settings,...settings});this.repeated=0;if(this.audio)this.audio.playbackRate=this.settings.speed;this.emit()}
 setSleep(minutes){clearTimeout(this.sleepTimer);const ms=Math.min(120,Math.max(0,Number(minutes)||0))*60000;this.sleepAt=ms?this.now()+ms:0;if(ms)this.sleepTimer=setTimeout(()=>{this.sleepAt=0;this.pause('sleep')},ms);this.emit()}
}
export async function downloadAudio(queue,{cacheStorage=globalThis.caches,fetcher=globalThis.fetch,signal,onprogress=()=>{}}={}) {
 if(!validQueue(queue))throw Error('Invalid playlist');const cache=await cacheStorage.open(AUDIO_CACHE);let size=0;
 for(const request of await cache.keys()){const r=await cache.match(request);size+=Number(r.headers.get('x-deen-audio-size')||r.headers.get('content-length')||0)}
 for(let i=0;i<queue.tracks.length;i++){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');const url=queue.tracks[i].url;
  if(!await cache.match(url)){
   const response=await fetcher(url,{signal,credentials:'omit',redirect:'error'});if(!response.ok||response.type==='opaque')throw Error('Audio unavailable');
   if(!['audio/mpeg','audio/mp3','application/octet-stream'].includes((response.headers.get('content-type')||'').split(';')[0]))throw Error('Invalid audio type');
   const length=Number(response.headers.get('content-length'));if(length>16*1024*1024||size+length>MAX_AUDIO_BYTES)throw Error('Storage limit');
   const reader=response.body.getReader(),chunks=[];let bytes=0;
   try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>16*1024*1024||size+bytes>MAX_AUDIO_BYTES||signal?.aborted)throw Error('Download interrupted');chunks.push(value)}}catch(error){await reader.cancel();throw error}
   if(!bytes)throw Error('Empty audio');size+=bytes;
   await cache.put(url,new Response(new Blob(chunks,{type:'audio/mpeg'}),{headers:{'content-type':'audio/mpeg','x-deen-audio-size':String(bytes)}}));
  }
  onprogress({done:i+1,total:queue.tracks.length});
 }
}
