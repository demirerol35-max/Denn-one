// Server-only grant service. No route or storage is activated by this module.
// issue/consume must be called by an authenticated server, never with an
// identity supplied by the browser. Store must atomically consume a matching
// record and enforce expiration. Only a digest of the random grant is stored.
// The isolated renderer must be reached through a trusted server exchange;
// a bare iframe URL does not independently prove a user's session.
import {randomBytes,createHash} from 'node:crypto';
import {videoConsentKey,videoPlaybackPlan} from '../video-player.mjs';
import {createMetaEmbedDocument} from './meta-embed-document.mjs';
const digest=value=>createHash('sha256').update(value,'utf8').digest('hex');
const validSession=value=>typeof value==='string'&&value.length>=1&&value.length<=512;
const validId=value=>typeof value==='string'&&value.length>=1&&value.length<=128;
const validRevision=value=>Number.isSafeInteger(value)&&value>=1;
const fail=code=>({ok:false,code});
const ttl=30000;
function authorizedPost(post,id,revision){
 if(post?.id!==id||post?.revision!==revision)return null;
 const key=videoConsentKey(post);
 if(!key)return null;
 const plan=videoPlaybackPlan(post,{enabled:true,online:true,consentKey:key});
 return plan.state==='provider-resolution-required'?{key,plan}:null;
}
export function createMetaRenderGrantService({enabled=false,store,authorize,resolveMeta,appOrigin,embedOrigin,now=Date.now}={}){
 const ready=()=>enabled===true&&typeof store?.insert==='function'&&typeof store?.take==='function'&&typeof authorize==='function'&&typeof resolveMeta==='function';
 async function issue({session,id,revision,consent=false}={}){
  if(!ready())return fail('render-disabled');
  if(consent!==true||!validSession(session)||!validId(id)||!validRevision(revision))return fail('render-denied');
  try{
   const post=await authorize({session,id,revision});
   const checked=authorizedPost(post,id,revision);
   if(!checked)return fail('render-denied');
   const token=randomBytes(32).toString('base64url'),expiresAt=now()+ttl;
   const stored=await store.insert({digest:digest(token),sessionDigest:digest(session),id,revision,keyDigest:digest(checked.key),expiresAt});
   if(stored!==true)return fail('render-unavailable');
   return {ok:true,grant:token,expiresAt};
  }catch{return fail('render-unavailable');}
 }
 async function consume({session,grant,language='fr'}={}){
  if(!ready())return fail('render-disabled');
  if(!validSession(session)||typeof grant!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(grant))return fail('render-denied');
  try{
   const record=await store.take({digest:digest(grant),sessionDigest:digest(session),now:now()});
   if(!record||record.expiresAt<=now()||record.sessionDigest!==digest(session)||!validId(record.id)||!validRevision(record.revision))return fail('render-denied');
   // The atomic take burns the grant even when later checks fail.
   const post=await authorize({session,id:record.id,revision:record.revision});
   const checked=authorizedPost(post,record.id,record.revision);
   if(!checked||digest(checked.key)!==record.keyDigest)return fail('render-denied');
   const availability=await resolveMeta(post,{enabled:true,online:true,consentKey:checked.key});
   // Recheck after remote I/O; no render after the lease expires or revision
   // changes while checking availability.
   if(record.expiresAt<=now())return fail('render-denied');
   const latest=await authorize({session,id:record.id,revision:record.revision});
   const current=authorizedPost(latest,record.id,record.revision);
   if(!current||digest(current.key)!==record.keyDigest||record.expiresAt<=now())return fail('render-denied');
   const doc=createMetaEmbedDocument(latest,{enabled:true,online:true,consentKey:current.key,availability,appOrigin,embedOrigin,language});
   return doc?{ok:true,document:doc,binding:{sessionDigest:record.sessionDigest,id:record.id,revision:record.revision,keyDigest:record.keyDigest,expiresAt:record.expiresAt}}:fail('render-unavailable');
  }catch{return fail('render-unavailable');}
 }
 return {issue,consume};
}
