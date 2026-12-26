// Test-only six seconds of digital silence, encoded as real MP3 (8 kHz mono).
// Generated locally from FFmpeg anullsrc, no voice, music, or downloaded asset.
// Compressed to keep the regression fixture small. Never use as religious content.
const {gunzipSync}=require('node:zlib');
const silentAudio=gunzipSync(Buffer.from('H4sIAAAAAAACA+3MsQ2AIBRF0Z+4hFMYiKWVBQkFlqziXuzAJg4CNHRILKjw3uJVLyc9axSRxZYRd15m37RSvl/jl4pzVMd/7MW5BzlhkBNxcHBwcHBwcHBwcHBwcHBwcHBwcHD+6TSa1ckmvBSfMBgAAA==','base64'));
function audioResponse(range){
 const headers={'content-type':'audio/mpeg','access-control-allow-origin':'*',
  'cache-control':'no-store','accept-ranges':'bytes'};
 if(!range)return {status:200,headers:{...headers,'content-length':String(silentAudio.length)},body:silentAudio};
 const match=/^bytes=(\d+)-(\d*)$/.exec(range);
 if(match){
  const start=Number(match[1]),end=match[2]?Math.min(Number(match[2]),silentAudio.length-1):silentAudio.length-1;
  if(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start<=end&&start<silentAudio.length){
   const body=silentAudio.subarray(start,end+1);
   return {status:206,headers:{...headers,'content-range':'bytes '+start+'-'+end+'/'+silentAudio.length,'content-length':String(body.length)},body};
  }
 }
 return {status:416,headers:{...headers,'content-range':'bytes */'+silentAudio.length},body:Buffer.alloc(0)};
}
module.exports={silentAudio,audioResponse};
