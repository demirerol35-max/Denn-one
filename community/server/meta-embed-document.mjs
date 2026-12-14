// Server-only candidate for a dedicated, cookieless embed origin.
// Never serve from the main app origin. No arbitrary oEmbed HTML or scripts.
// The HTTP caller must verify a fresh, session-bound, single-use grant and
// recheck visibility/revision before passing the post and availability result.
import {videoPlaybackPlan} from '../video-player.mjs';
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const locales=Object.freeze({fr:'fr_FR',en:'en_US',tr:'tr_TR',de:'de_DE',ar:'ar_AR'});
const names=Object.freeze({facebook:'Facebook',instagram:'Instagram'});
const fallback=Object.freeze({fr:'Contenu indisponible',en:'Content unavailable',tr:'İçerik kullanılamıyor',de:'Inhalt nicht verfügbar',ar:'المحتوى غير متاح'});
function httpsOrigin(value){
 try{const u=new URL(value);return u.protocol==='https:'&&u.origin===value?u.origin:null;}catch{return null;}
}
export function createMetaEmbedDocument(post,{enabled=false,online=false,consentKey=null,availability,appOrigin,embedOrigin,language='fr'}={}){
 const app=httpsOrigin(appOrigin),embed=httpsOrigin(embedOrigin);
 // A separate origin is mandatory, including a distinct hostname to avoid
 // accidental same-host cookie sharing. Production must use a separate site
 // with no shared Domain cookies and no service worker or authenticated APIs.
 if(!app||!embed||new URL(app).hostname===new URL(embed).hostname)return null;
 const plan=videoPlaybackPlan(post,{enabled,online,consentKey});
 if(plan.state!=='provider-resolution-required'||availability?.state!=='embed-available'||availability.provider!==plan.provider||availability.sourceUrl!==plan.sourceUrl)return null;
 const lang=Object.hasOwn(locales,language)?language:'fr',provider=plan.provider,source=escape(plan.sourceUrl);
 let markup,csp;
 const base="default-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors "+app+"; sandbox allow-scripts allow-presentation; ";
 if(provider==='facebook'){
  // Meta Embedded Video Player plugin, not the deprecated Graph embed_html.
  markup='<div id="fb-root"></div><div class="fb-video" data-href="'+source+'" data-allowfullscreen="true" data-autoplay="false" data-show-text="false"></div><script async defer src="https://connect.facebook.net/'+locales[lang]+'/sdk.js#xfbml=1&amp;version=v27.0"></script>';
  csp=base+"script-src https://connect.facebook.net; frame-src https://www.facebook.com; style-src 'unsafe-inline'; img-src https://www.facebook.com https://*.fbcdn.net; connect-src https://www.facebook.com https://graph.facebook.com;";
 }else if(provider==='instagram'){
  // Official embed.js with a minimal, locally constructed blockquote.
  markup='<blockquote class="instagram-media" data-instgrm-permalink="'+source+'" data-instgrm-version="14"></blockquote><script async src="https://www.instagram.com/embed.js"></script>';
  csp=base+"script-src https://www.instagram.com; frame-src https://www.instagram.com; style-src 'unsafe-inline'; img-src https://www.instagram.com https://*.cdninstagram.com; connect-src https://www.instagram.com;";
 }else return null;
 const body='<!doctype html><html lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+names[provider]+'</title></head><body style="margin:0;max-width:100%;overflow-wrap:anywhere">'+markup+'<noscript>'+fallback[lang]+'</noscript></body></html>';
 return {provider,body,headers:{
  'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':csp,'Cache-Control':'no-store, private',
  'Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff',
  'Permissions-Policy':'autoplay=(), camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'X-Robots-Tag':'noindex, nofollow'
 }};
}
