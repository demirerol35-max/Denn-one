// Closed pilot client. The SQL API is the authorization boundary.
// This switch must remain false until the owner approves a deployed pilot.
import {COMMUNITY_CATEGORIES,COMMUNITY_RULES_VERSION,validatePostDraft,validateCommentDraft,validatePseudonym,validateReportDraft,COMMUNITY_REPORT_REASONS} from './contract.mjs';
import {parseVideoLink} from './video-link.mjs';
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
  // A video is a separate, manually moderated attachment. Parsing is local;
  // no provider request or playback occurs at submission or queue retrieval.
  createVideoPost:({draft,videoUrl,confirmed,signal}={})=>{
   const checked=validatePostDraft(draft),video=parseVideoLink(videoUrl);
   if(confirmed!==true)return Promise.resolve(fail('invalid-decision'));
   if(!checked.ok)return Promise.resolve(checked);
   if(!video.ok)return Promise.resolve(video);
   return call('create_video_post',{...checked.value,video_url:video.value.url},data=>({id:receipt(data),status:'pending'}),signal);
  },
  // The SQL function returns the canonical URL only for a currently visible,
  // approved video at the exact requested revision. No URL in the feed itself.
  authorizeVideo:({id,revision,provider,consent,signal}={})=>{
   if(!uuid(id)||!integer(revision)||revision<1||revision>2147483647||!providers.includes(provider)||consent!==true)return Promise.resolve(fail('invalid-decision'));
   return call('get_post_video_revision',{target:id,expected_revision:revision},data=>{
    if(data===null)return null;
    const parsed=parseVideoLink(data);
    if(!parsed.ok||parsed.value.url!==data||parsed.value.provider!==provider)throw Error('video authorization');
    return {id,revision,status:'approved',videoReviewedRevision:revision,visible:true,videoUrl:data};
   },signal);
  },
  pendingVideoPosts:signal=>call('pending_video_posts',{page_size:30},data=>{
   if(!Array.isArray(data)||data.length>30)throw Error('video queue');
   const seen=new Set();
   return data.map(r=>{
    const video=parseVideoLink(r?.video_url);
    if(!r||!uuid(r.post_id)||seen.has(r.post_id)||!integer(r.revision)||r.revision<1||r.revision>2147483647||!date(r.created_at)||!validatePseudonym(r.pseudonym).ok||!validatePostDraft({category:r.category,body:r.body}).ok||!['manual','priority'].includes(r.queue)||!video.ok||video.value.url!==r.video_url)throw Error('video row');
    seen.add(r.post_id);
    return {id:r.post_id,revision:r.revision,category:r.category,body:r.body,pseudonym:r.pseudonym,queue:r.queue,createdAt:r.created_at,videoProvider:video.value.provider,videoUrl:video.value.url};
   });
  },signal),
  reviewVideoPost:({id,revision,videoUrl,outcome,reason,videoReviewed,confirmed,signal}={})=>{
   const video=parseVideoLink(videoUrl);
   if(!uuid(id)||!integer(revision)||revision<1||revision>2147483647||!video.ok||video.value.url!==videoUrl||!['approved','rejected'].includes(outcome)||typeof videoReviewed!=='boolean'||(outcome==='approved'&&!videoReviewed)||confirmed!==true||typeof reason!=='string'||reason.length>2000||![...reason.trim()].length||[...reason.trim()].length>1000)return Promise.resolve(fail('invalid-decision'));
   return call('review_video_post',{target:id,expected_revision:revision,expected_video_url:videoUrl,outcome,reason:reason.trim(),video_reviewed:videoReviewed},data=>{if(data!==null)throw Error('video decision response');return true;},signal);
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
  moderationReports:({cursor=null,signal}={})=>{
   const args=cursor===null?{page_size:30,after_priority:null,after_time:null,after_id:null}:cursor&&[0,1].includes(cursor.priority)&&date(cursor.createdAt)&&uuid(cursor.id)?{page_size:30,after_priority:cursor.priority,after_time:cursor.createdAt,after_id:cursor.id}:null;
   if(!args)return Promise.resolve(fail('invalid-cursor'));
   return call('list_reports',args,data=>{
    if(!Array.isArray(data)||data.length>30)throw Error('reports');
    const seen=new Set(),items=data.map(r=>{
     if(!r||!uuid(r.report_id)||seen.has(r.report_id)||!['post','comment','member'].includes(r.target_type)||!COMMUNITY_REPORT_REASONS.includes(r.reason_code)||!['open','reviewing'].includes(r.report_status)||![0,1].includes(r.priority)||!date(r.created_at)||typeof r.details!=='string'||[...r.details].length>500)throw Error('report row');
     if(r.target_type==='member'?(r.target_id!==null||r.content_body!==null||r.content_status!==null):(!uuid(r.target_id)||typeof r.content_body!=='string'||[...r.content_body].length>(r.target_type==='post'?1500:500)||!['pending','approved','rejected','removed'].includes(r.content_status)))throw Error('report target');
     seen.add(r.report_id);
     return {id:r.report_id,targetType:r.target_type,reason:r.reason_code,details:r.details,status:r.report_status,body:r.content_body,contentStatus:r.content_status,priority:r.priority,createdAt:r.created_at};
    });
    const last=items.at(-1);return {items,next:items.length===30?{id:last.id,priority:last.priority,createdAt:last.createdAt}:null};
   },signal);
  },
  reviewReport:({id,status,action,reason,confirmed,signal}={})=>{
   const start=action==='reviewing',close=['resolved','dismissed'].includes(action);
   if(!uuid(id)||confirmed!==true||!['open','reviewing'].includes(status)||(!start&&!close)||(start&&status!=='open')||typeof reason!=='string'||reason.length>2000||![...reason.trim()].length||[...reason.trim()].length>1000)return Promise.resolve(fail('invalid-decision'));
   return call('review_report',{target:id,expected_status:status,next_status:start?'reviewing':'closed',resolution:start?null:action,reason:reason.trim()},data=>{if(typeof data!=='boolean')throw Error('report response');return data;},signal);
  },
  issueWarning:({reportId,message,confirmed,signal}={})=>{
   if(!uuid(reportId)||confirmed!==true||typeof message!=='string'||message.length>1000||![...message.trim()].length||[...message.trim()].length>500)return Promise.resolve(fail('invalid-decision'));
   return call('issue_warning',{target_report:reportId,message:message.trim()},receipt,signal);
  },
  proposeSanction:({reportId,kind,durationHours=null,reason,confirmed,signal}={})=>{
   if(!uuid(reportId)||confirmed!==true||!['temporary','permanent'].includes(kind)||(kind==='temporary'?(!integer(durationHours)||durationHours<1||durationHours>720):durationHours!==null)||typeof reason!=='string'||reason.length>2000||![...reason.trim()].length||[...reason.trim()].length>1000)return Promise.resolve(fail('invalid-decision'));
   return call('propose_sanction',{target_report:reportId,kind,duration_hours:durationHours,reason:reason.trim()},receipt,signal);
  },
  pendingSanctions:signal=>call('pending_sanctions',{page_size:30},data=>{
   if(!Array.isArray(data)||data.length>30)throw Error('sanctions');
   const seen=new Set();
   return data.map(r=>{
    if(!r||!uuid(r.proposal_id)||seen.has(r.proposal_id)||!uuid(r.report_id)||!(r.pseudonym===''||validatePseudonym(r.pseudonym).ok)||!['temporary','permanent'].includes(r.kind)||(r.kind==='temporary'?(!integer(r.duration_hours)||r.duration_hours<1||r.duration_hours>720):r.duration_hours!==null)||typeof r.reason!=='string'||![...r.reason.trim()].length||[...r.reason].length>1000||!date(r.created_at))throw Error('sanction row');
    seen.add(r.proposal_id);return {id:r.proposal_id,pseudonym:r.pseudonym,kind:r.kind,durationHours:r.duration_hours,reason:r.reason,createdAt:r.created_at};
   });
  },signal),
  decideSanction:({id,outcome,reason,confirmed,signal}={})=>{
   if(!uuid(id)||confirmed!==true||!['approved','rejected'].includes(outcome)||typeof reason!=='string'||reason.length>2000||![...reason.trim()].length||[...reason.trim()].length>1000)return Promise.resolve(fail('invalid-decision'));
   return call('decide_sanction',{target:id,outcome,reason:reason.trim()},data=>{if(typeof data!=='boolean')throw Error('sanction response');return data;},signal);
  },
  mySanctionStatus:signal=>call('my_sanction_status',{},data=>{
   if(!data||typeof data.restricted!=='boolean')throw Error('restriction');
   if(data.banned===undefined&&data.suspendedUntil===undefined&&data.restricted===true)return {restricted:true,banned:null,suspendedUntil:null};
   if(typeof data.banned!=='boolean'||(data.suspendedUntil!==null&&!date(data.suspendedUntil)))throw Error('restriction');
   return {restricted:data.restricted,banned:data.banned,suspendedUntil:data.suspendedUntil};
  },signal),
  myWarnings:signal=>call('my_warnings',{page_size:30},data=>{
   if(!Array.isArray(data)||data.length>30)throw Error('warnings');
   const seen=new Set();return data.map(r=>{
    if(!r||!uuid(r.warning_id)||seen.has(r.warning_id)||typeof r.message!=='string'||![...r.message.trim()].length||[...r.message].length>500||!date(r.created_at))throw Error('warning');
    seen.add(r.warning_id);return {id:r.warning_id,message:r.message,createdAt:r.created_at};
   });
  },signal),
  mySanctionDecisions:signal=>call('my_sanction_decisions',{page_size:30},data=>{
   if(!Array.isArray(data)||data.length>30)throw Error('decisions');
   const seen=new Set();return data.map(r=>{
    if(!r||!uuid(r.proposal_id)||seen.has(r.proposal_id)||!['temporary','permanent'].includes(r.kind)||typeof r.reason!=='string'||![...r.reason.trim()].length||[...r.reason].length>1000||!date(r.created_at)||(r.kind==='temporary'?!date(r.effective_until):r.effective_until!==null))throw Error('decision');
    seen.add(r.proposal_id);return {id:r.proposal_id,kind:r.kind,reason:r.reason,effectiveUntil:r.effective_until,createdAt:r.created_at};
   });
  },signal),
  myAppeals:signal=>call('my_appeals',{page_size:30},data=>{
   if(!Array.isArray(data)||data.length>30)throw Error('appeals');
   const seen=new Set();return data.map(r=>{
    if(!r||!uuid(r.appeal_id)||!uuid(r.proposal_id)||seen.has(r.proposal_id)||typeof r.explanation!=='string'||![...r.explanation.trim()].length||[...r.explanation].length>1500||!['pending','upheld','overturned'].includes(r.status)||typeof r.restriction_lifted!=='boolean'||!date(r.created_at)||(r.status==='pending'?(r.review_reason!==null||r.reviewed_at!==null||r.restriction_lifted):(typeof r.review_reason!=='string'||![...r.review_reason.trim()].length||[...r.review_reason].length>1000||!date(r.reviewed_at)))||(r.restriction_lifted&&r.status!=='overturned'))throw Error('appeal');
    seen.add(r.proposal_id);return {id:r.appeal_id,proposalId:r.proposal_id,explanation:r.explanation,status:r.status,reviewReason:r.review_reason,lifted:r.restriction_lifted,createdAt:r.created_at,reviewedAt:r.reviewed_at};
   });
  },signal),
  submitAppeal:({id,explanation,confirmed,signal}={})=>{
   if(!uuid(id)||confirmed!==true||typeof explanation!=='string'||explanation.length>3000||![...explanation.trim()].length||[...explanation.trim()].length>1500)return Promise.resolve(fail('invalid-decision'));
   return call('submit_appeal',{target:id,explanation:explanation.trim()},receipt,signal);
  },
  pendingAppeals:signal=>call('pending_appeals',{page_size:30},data=>{
   if(!Array.isArray(data)||data.length>30)throw Error('appeals');
   const seen=new Set();return data.map(r=>{
    if(!r||!uuid(r.appeal_id)||seen.has(r.appeal_id)||!uuid(r.proposal_id)||typeof r.explanation!=='string'||![...r.explanation.trim()].length||[...r.explanation].length>1500||typeof r.original_reason!=='string'||![...r.original_reason.trim()].length||[...r.original_reason].length>1000||!['temporary','permanent'].includes(r.kind)||typeof r.can_review!=='boolean'||!date(r.created_at))throw Error('appeal queue');
    seen.add(r.appeal_id);return {id:r.appeal_id,explanation:r.explanation,originalReason:r.original_reason,kind:r.kind,canReview:r.can_review,createdAt:r.created_at};
   });
  },signal),
  reviewAppeal:({id,outcome,reason,confirmed,signal}={})=>{
   if(!uuid(id)||confirmed!==true||!['upheld','overturned'].includes(outcome)||typeof reason!=='string'||reason.length>2000||![...reason.trim()].length||[...reason.trim()].length>1000)return Promise.resolve(fail('invalid-decision'));
   return call('review_appeal',{target:id,outcome,reason:reason.trim()},data=>{if(typeof data!=='boolean')throw Error('appeal response');return data;},signal);
  },
  moderatorDirectory:({query=null,cursor=null,signal}={})=>{
   const checked=query===null?{ok:true,value:null}:validatePseudonym(query);
   if(!checked.ok||(cursor!==null&&!uuid(cursor)))return Promise.resolve(fail('invalid-query'));
   return call('moderator_directory',{exact_pseudonym:checked.value,page_size:30,after_id:cursor},data=>{
    if(!Array.isArray(data)||data.length>30)throw Error('directory');
    const seen=new Set(),items=data.map(r=>{
     if(!r||!uuid(r.member_id)||seen.has(r.member_id)||!(r.pseudonym===''||validatePseudonym(r.pseudonym).ok)||typeof r.moderator!=='boolean'||typeof r.eligible_for_role!=='boolean'||!Array.isArray(r.scopes)||r.scopes.length>4||new Set(r.scopes).size!==r.scopes.length||r.scopes.some(x=>!['posts','comments','reports','discipline'].includes(x))||(!r.moderator&&r.scopes.length)|| (r.scopes.includes('discipline')&&!r.scopes.includes('reports')))throw Error('directory row');
     seen.add(r.member_id);return {id:r.member_id,pseudonym:r.pseudonym,moderator:r.moderator,scopes:r.scopes,eligible:r.eligible_for_role};
    });
    return {items,next:items.length===30?items.at(-1).id:null};
   },signal);
  },
  setModerator:({id,enabled,reason,confirmed,signal}={})=>{
   if(!uuid(id)||typeof enabled!=='boolean'||confirmed!==true||typeof reason!=='string'||reason.length>1000||![...reason.trim()].length||[...reason.trim()].length>500)return Promise.resolve(fail('invalid-decision'));
   return call('set_moderator',{target:id,enabled,reason:reason.trim()},data=>{if(typeof data!=='boolean')throw Error('role response');return data;},signal);
  },
  setModeratorScopes:({id,scopes,reason,confirmed,signal}={})=>{
   if(!uuid(id)||confirmed!==true||!Array.isArray(scopes)||scopes.length>4||new Set(scopes).size!==scopes.length||scopes.some(x=>!['posts','comments','reports','discipline'].includes(x))||(scopes.includes('discipline')&&!scopes.includes('reports'))||typeof reason!=='string'||reason.length>1000||![...reason.trim()].length||[...reason.trim()].length>500)return Promise.resolve(fail('invalid-decision'));
   return call('set_moderator_scopes',{target:id,requested:[...scopes].sort(),reason:reason.trim()},data=>{if(typeof data!=='boolean')throw Error('scope response');return data;},signal);
  },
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
