// Experimental official YouTube player: explicit activation, no stream extraction,
// no auto-play, no claim of current live status. Only these reviewed video IDs.
import {LIVE,localized,safeSourceUrl} from './discover-content.mjs';
export const VIDEOS=Object.freeze({
 makkah:Object.freeze({id:'eC4LfEVxvKg',channel:'Saudi Quran TV',checked:'2026-12-09'}),
 madinah:Object.freeze({id:'Rs7St51oDDc',channel:'Saudi Sunnah TV',checked:'2026-12-09'})
});
export function embedUrl(id){const video=Object.hasOwn(VIDEOS,id)?VIDEOS[id]:null;return video?'https://www.youtube-nocookie.com/embed/'+video.id+'?autoplay=0&playsinline=1&controls=1&rel=0':null}
export const LIVE_LABELS=Object.freeze({
 watch:{fr:'Regarder dans Deen One',en:'Watch in Deen One',tr:'Deen One’da izle',de:'In Deen One ansehen',ar:'شاهد في Deen One'},
 close:{fr:'Fermer la vidéo',en:'Close video',tr:'Videoyu kapat',de:'Video schließen',ar:'إغلاق الفيديو'},
 notice:{fr:'Lecteur YouTube officiel expérimental. En activant la vidéo, vous contactez YouTube, qui peut afficher des publicités. Le direct et sa disponibilité ne sont pas garantis.',en:'Experimental official YouTube player. Activating video connects to YouTube, which may display ads. Live status and availability are not guaranteed.',tr:'Deneysel resmî YouTube oynatıcısı. Videoyu etkinleştirmek reklam gösterebilen YouTube’a bağlanır. Canlı yayın ve erişilebilirlik garanti edilmez.',de:'Experimenteller offizieller YouTube-Player. Beim Aktivieren wird eine Verbindung zu YouTube hergestellt; Werbung ist möglich. Live-Status und Verfügbarkeit sind nicht garantiert.',ar:'مشغل يوتيوب الرسمي التجريبي. يؤدي تفعيل الفيديو إلى الاتصال بيوتيوب الذي قد يعرض إعلانات. لا يُضمن البث المباشر أو توفره.'},
 activate:{fr:'Activer le lecteur YouTube',en:'Activate YouTube player',tr:'YouTube oynatıcısını etkinleştir',de:'YouTube-Player aktivieren',ar:'تفعيل مشغل يوتيوب'},
 unavailable:{fr:'Si le lecteur est indisponible ou si le direct est terminé, ouvrez le diffuseur officiel.',en:'If the player is unavailable or the stream has ended, open the official broadcaster.',tr:'Oynatıcı kullanılamıyorsa veya yayın bittiyse resmî yayıncıyı açın.',de:'Wenn der Player nicht verfügbar oder der Livestream beendet ist, öffnen Sie den offiziellen Sender.',ar:'إذا تعذر تشغيل الفيديو أو انتهى البث، افتح موقع البث الرسمي.'},
 fallback:{fr:'Diffuseur officiel',en:'Official broadcaster',tr:'Resmî yayıncı',de:'Offizieller Sender',ar:'موقع البث الرسمي'}
});
export function mountLivePlayer(root,home){
 const doc=root.ownerDocument,dialog=doc.createElement('dialog');dialog.className='discover-live-dialog';dialog.setAttribute('aria-labelledby','discover-live-title');root.append(dialog);
 let selected=null,trigger=null;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 function cleanup(){dialog.replaceChildren();selected=null;if(trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null}
 dialog.addEventListener('close',cleanup);
 function stop(){dialog.querySelector('iframe')?.remove();if(dialog.open)dialog.close();}
 dialog.addEventListener('cancel',()=>dialog.querySelector('iframe')?.remove());
 function show(id,button){
  const entry=LIVE.find(x=>x.id===id),url=embedUrl(id);if(!entry||!url)return;
  if(dialog.open)return;
  selected=id;trigger=button;
  const lang=doc.documentElement.lang.split('-')[0],w=k=>localized(LIVE_LABELS[k],lang);
  dialog.dir=lang==='ar'?'rtl':'ltr';dialog.replaceChildren();
  const close=el('button','outline discover-live-close',w('close'));close.type='button';close.onclick=stop;
  const title=el('h2','',localized(entry.title,lang));title.id='discover-live-title';
  const notice=el('p','note',w('notice')),activate=el('button','outline discover-live-activate',w('activate'));activate.type='button';
  const stage=el('div','discover-live-stage');
  const link=el('a','discover-link',w('fallback'));link.href=safeSourceUrl(entry.source,entry.url);link.target='_blank';link.rel='noopener noreferrer';
  activate.onclick=()=>{
   if(!dialog.open||selected!==id||stage.querySelector('iframe'))return;
   const iframe=el('iframe','discover-live-frame');iframe.title=localized(entry.title,lang)+' · '+VIDEOS[id].channel;iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allow='encrypted-media; fullscreen; picture-in-picture';iframe.allowFullscreen=true;
   iframe.src=url;stage.append(iframe);activate.disabled=true;
  };
  dialog.append(close,title,notice,activate,stage,el('p','note',w('unavailable')),link);dialog.showModal();close.focus();
 }
 new MutationObserver(()=>{if(home.hidden)stop()}).observe(home,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(stop).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop()});
 return {show,stop};
}
