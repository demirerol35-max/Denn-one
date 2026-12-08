// Presentation only: all transport commands stay in the existing reader engine.
export function initCompactPlayer({root,word,onToggle,onSeek}) {
 const $=id=>document.getElementById(id);
 const icons={play:'<path d="m9 5 11 7-11 7Z"/>',pause:'<path d="M8 5v14M16 5v14"/>',previous:'<path d="M6 5v14M19 5l-10 7 10 7Z"/>',next:'<path d="M18 5v14M5 5l10 7-10 7Z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',expand:'<path d="m6 15 6-6 6 6"/>',collapse:'<path d="m6 9 6 6 6-6"/>'};
 const icon=(button,name,label)=>{button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';button.setAttribute('aria-label',label);button.title=label};
 $('recite-play').hidden=true;$('recite-pause').hidden=true;
 const toggle=document.createElement('button');toggle.id='quran-play-toggle';toggle.type='button';toggle.onclick=onToggle;
 const expand=document.createElement('button');expand.id='quran-player-expand';expand.type='button';expand.setAttribute('aria-expanded','false');expand.setAttribute('aria-controls','quran-player-extra');
 const title=document.createElement('strong');title.id='quran-player-title';
 const subtitle=document.createElement('span');subtitle.id='quran-player-subtitle';
 const heading=document.createElement('div');heading.className='quran-player-heading';heading.append(title,subtitle);
 const track=document.createElement('input');track.type='range';track.id='quran-player-progress';track.min='0';track.max='0';track.value='0';track.step='100';track.dir='ltr';track.disabled=true;
 const times=document.createElement('div');times.className='quran-player-times';times.dir='ltr';const current=document.createElement('span'),total=document.createElement('span');times.append(current,total);
 const extra=document.createElement('div');extra.id='quran-player-extra';extra.hidden=true;
 const openSettings=document.createElement('button');openSettings.type='button';openSettings.className='outline';openSettings.onclick=()=>{$('quran-tools').open=true;$('quran-audio-options').open=true;$('quran-reciter').focus();$('quran-audio-options').scrollIntoView({block:'center'})};
 const legacyStatus=$('recite-state');legacyStatus.classList.add('quran-status-accessible');
 extra.append(openSettings);root.append(legacyStatus);
 const bridge=globalThis.DeenOneMedia;
 if(bridge?.postMessage&&bridge?.addEventListener){
  const panel=document.createElement('details'),summary=document.createElement('summary'),output=document.createElement('textarea'),refresh=document.createElement('button'),clear=document.createElement('button'),copy=document.createElement('button');
  output.readOnly=true;output.rows=5;output.dir='ltr';output.style.width='100%';
  refresh.type=clear.type=copy.type='button';
  const labels={fr:['Diagnostic Bluetooth','Actualiser','Effacer','Copier','Copié'],en:['Bluetooth diagnostics','Refresh','Clear','Copy','Copied'],de:['Bluetooth-Diagnose','Aktualisieren','Löschen','Kopieren','Kopiert'],tr:['Bluetooth tanılama','Yenile','Temizle','Kopyala','Kopyalandı'],ar:['تشخيص البلوتوث','تحديث','مسح','نسخ','تم النسخ']};
  const translate=()=>{const l=labels[document.documentElement.lang.split('-')[0]]||labels.en;summary.textContent=l[0];refresh.textContent=l[1];clear.textContent=l[2];copy.textContent=l[3];output.setAttribute('aria-label',l[0])};
  const compat=document.createElement('input'),compatLabel=document.createElement('label'),compatText=document.createElement('span');
  compat.type='checkbox';compat.disabled=true;compatLabel.append(compat,compatText);
  const compatLabels={fr:'Compatibilité Bluetooth (Ray-Ban Meta)',en:'Bluetooth compatibility (Ray-Ban Meta)',de:'Bluetooth-Kompatibilität (Ray-Ban Meta)',tr:'Bluetooth uyumluluğu (Ray-Ban Meta)',ar:'توافق البلوتوث (Ray-Ban Meta)'};
  const translateCompat=()=>{compatText.textContent=compatLabels[document.documentElement.lang.split('-')[0]]||compatLabels.en};
  translateCompat();new MutationObserver(translateCompat).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  let requestId=1900000000;
  const send=(type,payload)=>bridge.postMessage(JSON.stringify({id:++requestId,type,payload}));
  compat.onchange=()=>{compat.disabled=true;send('bluetoothCompatibility',{enabled:compat.checked})};
  bridge.addEventListener('message',event=>{try{const data=JSON.parse(event.data);if(data.id===requestId){if(typeof data.bluetoothCompatibility==='boolean'){compat.checked=data.bluetoothCompatibility;compat.disabled=false}if(data.ok&&typeof data.mediaDiagnostics==='string')output.value=data.mediaDiagnostics}}catch{}});
  refresh.onclick=()=>send('mediaDiagnostics');clear.onclick=()=>{send('clearMediaDiagnostics');output.value=''};
  panel.addEventListener('toggle',()=>{if(panel.open){translate();send('mediaDiagnostics')}});
  copy.onclick=async()=>{if(!output.value)return;let copied=false;try{await navigator.clipboard.writeText(output.value);copied=true}catch{output.focus();output.select();try{copied=document.execCommand('copy')}catch{}}if(copied){copy.textContent=(labels[document.documentElement.lang.split('-')[0]]||labels.en)[4];setTimeout(translate,1500)}};
  panel.append(summary,compatLabel,refresh,clear,copy,output);extra.append(panel);translate();
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 }
 root.prepend(heading,expand);root.append(toggle,track,times,extra);
 let state={},dragging=false;
 const clock=ms=>{const s=Math.floor(Math.max(0,Number(ms)||0)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 const progress=()=>{const duration=Math.max(0,Number(state.duration)||0);track.max=String(duration);track.disabled=!duration;if(!dragging)track.value=String(Math.min(duration,Math.max(0,state.position||0)));current.textContent=clock(track.value);total.textContent=clock(duration);track.setAttribute('aria-valuetext',clock(track.value)+' / '+clock(duration))};
 track.oninput=()=>{dragging=true;progress()};
 track.onchange=()=>{const position=Number(track.value);dragging=false;onSeek(position)};
 track.onblur=()=>{dragging=false;progress()};
 const render=()=>{icon(toggle,state.playing?'pause':'play',word(state.playing?'pauseAction':'playAction'));icon(expand,extra.hidden?'expand':'collapse',word(extra.hidden?'expandPlayer':'collapsePlayer'));for(const [id,key]of [['recite-prev','previous'],['recite-next','next'],['recite-stop','stop']])icon($(id),key,word(key+'Action'));title.textContent=state.title||word('ready');subtitle.textContent=state.surah?word('verse')+' '+(state.index+1)+' / '+state.total+' · '+(state.reciterName||''):word('chooseSurah');track.setAttribute('aria-label',word('seekAudio'));openSettings.textContent=word('audio');progress()};
 expand.onclick=()=>{extra.hidden=!extra.hidden;expand.setAttribute('aria-expanded',String(!extra.hidden));render()};
 render();return {update(value){state=value;render()},translate:render};
}
