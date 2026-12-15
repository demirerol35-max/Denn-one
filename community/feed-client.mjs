// Closed pilot client. The SQL API is the authorization boundary.
// This switch must remain false until the owner approves a deployed pilot.
import {COMMUNITY_CATEGORIES,COMMUNITY_RULES_VERSION,validatePostDraft,validateCommentDraft,validatePseudonym,validateReportDraft} from './contract.mjs';
export const COMMUNITY_PILOT_ENABLED=false;
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const date=v=>typeof v==='string'&&v.length<=40&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v));
const integer=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const providers=['youtube','tiktok','facebook','instagram'];
const targetKind=v=>v==='post'||v==='comment';
const receipt=data=>{if(!uuid(data))throw Error('receipt');return data;};
const fail=code=>({ok:false,code});
const pass=value=>({ok:true,value});
const cursorArgs=(cursor,size)=>cursor===null?{page_size:size,before_time:null,before_id:null}:cursor&&uuid(cursor.id)&&date(cursor.createdAt)?{page_size:size,before_time:cursor.createdAt,before_id:cursor.id}:null;
function pageRows(rows,size,kind){
 if(!Array.isArray(rows)||rows.length>size)throw Error('response');
 const ids=new Set();
 const value=rows.map(row=>{
  if(!row||typeof row!=='object')throw Error('row');
  const id=kind==='feed'?row.post_id:row.comment_id;
  if(!uuid(id)||ids.has(id)||!date(row.created_at)||!validatePseudonym(row.pseudonym).ok)throw Error('row');
  ids.add(id);
  const base={id,body:row.body,pseudonym:row.pseudonym,createdAt:row.created_at};
  if(kind==='comment'){
   if(!validateCommentDraft({body:row.body}).ok)throw Error('row');
   return base;
  }
  if(!validatePostDraft({category:row.category,body:row.body}).ok||!integer(row.like_count)||!integer(row.comment_count)||typeof row.liked!=='boolean'||!integer(row.revision)||row.revision<1||(row.video_provider!==null&&!providers.includes(row.video_provider)))throw Error('row');
  return {...base,category:row.category,likeCount:row.like_count,commentCount:row.comment_count,liked:row.liked,revision:row.revision,videoProvider:row.video_provider};
 });
 const last=value.at(-1);
 return {items:value,next:value.length===size?{id:last.id,createdAt:last.createdAt}:null};
}
export function createCommunityFeedClient({enabled=false,rpc,sessionKey,online=()=>globalThis.navigator?.onLine!==false}={}){
 async function call(name,args,parse,signal){
  if(enabled!==true||typeof rpc!=='function'||typeof sessionKey!=='function')return fail('closed');
  if(signal?.aborted)return fail('canceled');
  if(!online())return fail('offline');
  const owner=sessionKey();if(!owner)return fail('sign-in');
  try{
   const {data,error}=await rpc(name,args,signal);
   if(signal?.aborted||sessionKey()!==owner)return fail('canceled');
   if(error)return fail(error.code==='42501'||error.code==='PGRST301'?'access-denied':error.code==='54000'?'rate-limited':'unavailable');
   return pass(parse(data));
  }catch{return fail(signal?.aborted||sessionKey()!==owner?'canceled':'unavailable');}
 }
 return {
  capabilities:signal=>call('capabilities',{},data=>{
   if(!data||typeof data.eligible!=='boolean'||typeof data.canWrite!=='boolean'||![null,COMMUNITY_RULES_VERSION].includes(data.rulesVersion))throw Error('capabilities');
   return {eligible:data.eligible,rulesVersion:data.rulesVersion,canWrite:data.eligible&&data.rulesVersion===COMMUNITY_RULES_VERSION&&data.canWrite};
  },signal),
  feed:({cursor=null,signal}={})=>{
   const args=cursorArgs(cursor,20);return args?call('list_feed_with_video',args,data=>pageRows(data,20,'feed'),signal):Promise.resolve(fail('invalid-cursor'));
  },
  comments:({id,cursor=null,signal}={})=>{
   const args=cursorArgs(cursor,30);return uuid(id)&&args?call('list_comments',{target:id,...args},data=>pageRows(data,30,'comment'),signal):Promise.resolve(fail('invalid-target'));
  },
  // No automatic retry of non-idempotent submissions. A lost response is
  // ambiguous; callers must not show a pending item or retry silently.
  acceptRules:({version,confirmed,signal}={})=>version===COMMUNITY_RULES_VERSION&&confirmed===true?call('accept_rules',{version},data=>{if(data!==null)throw Error('rules response');return true;},signal):Promise.resolve(fail('invalid-rules')),
  setPseudonym:({value,signal}={})=>{
   const checked=validatePseudonym(value);
   return checked.ok?call('set_pseudonym',{value:checked.value},data=>{if(data!==null)throw Error('profile response');return true;},signal):Promise.resolve(checked);
  },
  createPost:({draft,signal}={})=>{
   const checked=validatePostDraft(draft);
   return checked.ok?call('create_post',checked.value,data=>{if(!uuid(data))throw Error('post response');return {id:data,status:'pending'};},signal):Promise.resolve(checked);
  },
  createComment:({id,draft,signal}={})=>{
   const checked=validateCommentDraft(draft);
   return uuid(id)&&checked.ok?call('create_comment',{target:id,body:checked.value.body},data=>{if(!uuid(data))throw Error('comment response');return {id:data,status:'pending'};},signal):Promise.resolve(uuid(id)?checked:fail('invalid-target'));
  },
  editOwn:({kind,id,revision,draft,confirmed,signal}={})=>{
   if(!targetKind(kind)||!uuid(id)||!integer(revision)||revision<1||revision>=2147483647||confirmed!==true)return Promise.resolve(fail('invalid-target'));
   const checked=kind==='post'?validatePostDraft(draft):validateCommentDraft(draft);
   return checked.ok?call('edit_my_content',{kind,target:id,expected_revision:revision,new_body:checked.value.body,new_category:kind==='post'?checked.value.category:null},data=>{if(data!==revision+1)throw Error('revision');return {revision:data,status:'pending'};},signal):Promise.resolve(checked);
  },
  withdrawOwn:({kind,id,revision,confirmed,signal}={})=>targetKind(kind)&&uuid(id)&&integer(revision)&&revision>=1&&revision<2147483647&&confirmed===true?call('withdraw_my_content',{kind,target:id,expected_revision:revision},data=>{if(data!==revision+1)throw Error('revision');return {revision:data,status:'removed'};},signal):Promise.resolve(fail('invalid-target')),
  moderatorScopes:signal=>call('my_moderator_scopes',{},data=>{
   if(!Array.isArray(data)||data.length>4||new Set(data).size!==data.length||data.some(x=>!['posts','comments','reports','discipline'].includes(x)))throw Error('scope');
   return data;
  },signal),
  moderationQueue:({kind,signal}={})=>{
   if(!targetKind(kind))return Promise.resolve(fail('invalid-target'));
   return call(kind==='post'?'pending_posts':'pending_comments',{page_size:30},data=>{
    if(!Array.isArray(data)||data.length>30)throw Error('queue');
    const seen=new Set();
    return data.map(r=>{
     const id=kind==='post'?r?.post_id:r?.comment_id;
     if(!uuid(id)||seen.has(id)||!integer(r.revision)||r.revision<1||!date(r.created_at)||!validatePseudonym(r.pseudonym).ok||!['manual','priority','standard'].includes(r.queue))throw Error('queue row');
     if(kind==='post'?!validatePostDraft({category:r.category,body:r.body}).ok:!validateCommentDraft({body:r.body}).ok||!['pending','approved','rejected','removed'].includes(r.parent_status))throw Error('queue body');
     seen.add(id);return {id,kind,revision:r.revision,body:r.body,pseudonym:r.pseudonym,queue:r.queue,createdAt:r.created_at,parentStatus:kind==='comment'?r.parent_status:null};
    });
   },signal);
  },
  reviewContent:({kind,id,revision,outcome,reason,confirmed,signal}={})=>{
   if(!targetKind(kind)||!uuid(id)||!integer(revision)||revision<1||revision>2147483647||!['approved','rejected'].includes(outcome)||confirmed!==true||typeof reason!=='string'||reason.length>2000||![...reason.trim()].length||[...reason.trim()].length>1000)return Promise.resolve(fail('invalid-decision'));
   return call(kind==='post'?'review_post':'review_comment',{target:id,expected_revision:revision,outcome,reason:reason.trim()},data=>{if(data!==null)throw Error('decision response');return true;},signal);
  },
  myContent:({kind,cursor=null,signal}={})=>{
   const args=cursorArgs(cursor,20);
   if(!targetKind(kind)||!args)return Promise.resolve(fail('invalid-cursor'));
   return call('my_content',{kind,...args},data=>{
    if(!Array.isArray(data)||data.length>20)throw Error('own content');
    const seen=new Set(),items=data.map(row=>{
     if(!row||!uuid(row.content_id)||seen.has(row.content_id)||!date(row.created_at)||!date(row.updated_at)||!integer(row.revision)||row.revision<1||!['pending','approved','rejected','removed'].includes(row.status))throw Error('own row');
     if(kind==='post'?!validatePostDraft({category:row.category,body:row.body}).ok:row.category!==null||!validateCommentDraft({body:row.body}).ok)throw Error('own body');
     seen.add(row.content_id);return {id:row.content_id,category:row.category,body:row.body,status:row.status,revision:row.revision,createdAt:row.created_at,updatedAt:row.updated_at};
    });
    const last=items.at(-1);return {items,next:items.length===20?{id:last.id,createdAt:last.createdAt}:null};
   },signal);
  },
  reportContent:({kind,id,draft,confirmed,signal}={})=>{
   const checked=validateReportDraft(draft);
   if(!targetKind(kind)||!uuid(id)||confirmed!==true)return Promise.resolve(fail('invalid-target'));
   return checked.ok?call('report_content',{kind,target:id,reason_code:checked.value.reason,detail:checked.value.details},receipt,signal):Promise.resolve(checked);
  },
  blockAuthor:({kind,id,confirmed,signal}={})=>targetKind(kind)&&uuid(id)&&confirmed===true?call('block_content_author',{kind,target:id},receipt,signal):Promise.resolve(fail('invalid-target')),
  listBlocked:signal=>call('list_blocked',{},data=>{
   if(!Array.isArray(data)||data.length>10000)throw Error('blocked response');
   const seen=new Set();
   return data.map(r=>{if(!r||!uuid(r.block_token)||seen.has(r.block_token)||!(r.pseudonym===''||validatePseudonym(r.pseudonym).ok))throw Error('blocked row');seen.add(r.block_token);return {handle:r.block_token,pseudonym:r.pseudonym};});
  },signal),
  unblock:({handle,confirmed,signal}={})=>uuid(handle)&&confirmed===true?call('unblock_member',{handle},data=>{if(typeof data!=='boolean')throw Error('unblock response');return data;},signal):Promise.resolve(fail('invalid-target')),
  setLike:({id,desired,signal}={})=>uuid(id)&&typeof desired==='boolean'?call('set_like',{target:id,desired},data=>{if(data!==desired)throw Error('reaction');return data;},signal):Promise.resolve(fail('invalid-reaction'))
 };
}
