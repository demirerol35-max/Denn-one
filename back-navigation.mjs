// A single back action for the app toolbar and trusted Android WebView.
export const BACK_LABELS=Object.freeze({fr:'Retour',en:'Back',tr:'Geri',de:'Zurück',ar:'رجوع'});
export function backDestination(page,depth){
 if(page==='home')return 'root';
 return Number.isSafeInteger(depth)&&depth>0?'history':'home';
}
// The native shell appends this explicit marker and dispatches Android Back
// through deenNavigateBack. Ordinary Android browsers keep the toolbar button.
export function usesNativeBack(userAgent){
 return /(?:^|\s)DeenOneAndroid\/1(?:\s|$)/.test(String(userAgent||''));
}
export function mountBackNavigation(doc,win){
 const button=doc.getElementById('deen-page-back');if(!button)return;
 let pending=false;
 const visible=node=>Boolean(node&&!node.hidden&&node.getAttribute('aria-hidden')!=='true'&&node.getClientRects().length&&win.getComputedStyle(node).visibility==='visible');
 const currentPage=()=>doc.querySelector('.page:not([hidden])')?.id||'home';
 const translate=()=>{const lang=doc.documentElement.lang.split('-')[0],label=BACK_LABELS[lang]||BACK_LABELS.fr;button.textContent=(lang==='ar'?'→ ':'← ')+label;button.setAttribute('aria-label',label);button.title=label};
 function closeOverlay(){
  if(doc.fullscreenElement){try{doc.exitFullscreen()?.catch(()=>{})}catch{}return true}
  const dialogs=Array.from(doc.querySelectorAll('dialog[open]'));const dialog=dialogs.at(-1);
  if(dialog){dialog.close();return true}
  const profile=doc.getElementById('deen-profile-menu');
  if(visible(profile)){doc.getElementById('deen-account-shortcut')?.click();return true}
  const drawer=doc.getElementById('deen-main-tabs');
  if(drawer?.classList.contains('deen-menu-open')){doc.getElementById('deen-drawer-close')?.click();return true}
  if(currentPage()==='quran'){
   const focus=doc.getElementById('mushaf-focus-toggle'),immersive=doc.getElementById('quran-immersive');
   if(doc.body.classList.contains('mushaf-focus-reading')&&focus){focus.click();return true}
   if(doc.body.classList.contains('quran-immersive')&&immersive){immersive.click();return true}
  }
  if(visible(doc.getElementById('deen-opening'))){doc.getElementById('deen-opening-skip')?.click();return true}
  return false;
 }
 function navigateBack(){
  if(pending)return 'handled';
  if(closeOverlay())return 'handled';
  const destination=backDestination(currentPage(),win.history.state?.deenNavigationDepth);
  if(destination==='root')return 'root';
  if(destination==='history'){
   pending=true;
   win.history.back();
   // A second fast press must not issue a competing traversal.
   win.setTimeout(()=>{pending=false},700);
   return 'handled';
  }
  // Direct links or an old restored history may have no in-app predecessor.
  // Replace rather than push: avoid a cycle from a fallback Home.
  if(typeof win.show!=='function')return 'fallback';
  win.history.replaceState(null,'','#home');
  win.show('home',false);
  return 'handled';
 }
 win.addEventListener('popstate',()=>{pending=false});
 button.addEventListener('click',navigateBack);
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});translate();
 win.deenNavigateBack=navigateBack;
 if(usesNativeBack(win.navigator.userAgent)){
  doc.documentElement.dataset.deenNativeBack='true';
  button.hidden=true;
  // The reader toolbar has display overrides, including important declarations.
  // An inline important declaration preserves the native-only visibility rule.
  button.style.setProperty('display','none','important');
 }
}
if(typeof document!=='undefined')mountBackNavigation(document,window);
