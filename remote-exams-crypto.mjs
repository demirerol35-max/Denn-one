// Local encrypted envelope for remote exam exchange. A randomly generated
// 256-bit shared secret must travel over a different trusted channel.
// AES-GCM authenticates the ciphertext, not the identity of its author.
const FORMAT='deen-exam-encrypted';
const MAX_CLEAR=32768,MAX_ENVELOPE=46000;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const aad=encoder.encode(FORMAT+':1:AES-256-GCM');
function getCrypto(){if(!globalThis.crypto?.subtle||!globalThis.crypto?.getRandomValues)throw Error('randomUnavailable');return globalThis.crypto}
function hex(bytes){return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
function unhex(value,length){if(typeof value!=='string'||value.length!==2*length||!/^[a-f0-9]+$/i.test(value))throw Error('invalidRemoteKey');return Uint8Array.from(value.match(/../g),v=>parseInt(v,16))}
function base64(bytes){let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(raw)}
function unbase64(value){if(typeof value!=='string'||value.length>MAX_ENVELOPE||! /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value))throw Error('invalidExchange');const bytes=Uint8Array.from(atob(value),v=>v.charCodeAt(0));if(base64(bytes)!==value)throw Error('invalidExchange');return bytes}
function validateClear(raw){if(typeof raw!=='string'||raw.length>MAX_CLEAR||encoder.encode(raw).length>MAX_CLEAR)throw Error('invalidExchange');let p;try{p=JSON.parse(raw)}catch{throw Error('invalidExchange')}if(!p||p.version!==1||!['deen-exam-assignment','deen-exam-result'].includes(p.kind))throw Error('invalidExchange');return raw}
export function generateRemoteKey(){return hex(getCrypto().getRandomValues(new Uint8Array(32)))}
async function keyFor(secret,usage){const bytes=unhex(secret,32);try{return await getCrypto().subtle.importKey('raw',bytes,{name:'AES-GCM'},false,[usage])}finally{bytes.fill(0)}}
export function isEncryptedRemoteExchange(raw){if(typeof raw!=='string'||raw.length>MAX_ENVELOPE)return false;try{return JSON.parse(raw)?.format===FORMAT}catch{return false}}
export async function encryptRemoteExchange(raw,secret){
 validateClear(raw);const c=getCrypto(),iv=c.getRandomValues(new Uint8Array(12)),key=await keyFor(secret,'encrypt');
 const data=await c.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,encoder.encode(raw));
 return JSON.stringify({format:FORMAT,version:1,cipher:'AES-256-GCM',iv:hex(iv),data:base64(new Uint8Array(data))});
}
export async function decryptRemoteExchange(raw,secret){
 if(typeof raw!=='string'||raw.length>MAX_ENVELOPE)throw Error('invalidExchange');let p;
 try{p=JSON.parse(raw)}catch{throw Error('invalidExchange')}
 if(!p||p.format!==FORMAT||p.version!==1||p.cipher!=='AES-256-GCM'||typeof p.iv!=='string'||!/^[a-f0-9]{24}$/i.test(p.iv))throw Error('invalidExchange');
 const data=unbase64(p.data);if(data.length<16||data.length>MAX_CLEAR+16)throw Error('invalidExchange');
 const key=await keyFor(secret,'decrypt');
 try{const clear=await getCrypto().subtle.decrypt({name:'AES-GCM',iv:unhex(p.iv,12),additionalData:aad,tagLength:128},key,data);return validateClear(decoder.decode(clear))}catch{throw Error('remoteDecryptFailed')}
}
