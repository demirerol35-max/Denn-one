import {homeDaily} from './home-daily.mjs';

// One local catalogue powers the welcome and the daily card, including offline.
const home=document.getElementById('home');
const clock=home?.querySelector('.makkah-clock-card');
if(clock){
 const labels={fr:'Pensée du jour',en:'Daily reflection',tr:'Günün düşüncesi',de:'Gedanke des Tages',ar:'تأمل اليوم'};
 const card=document.createElement('aside');card.id='deen-daily-reflection';
 const label=document.createElement('small'),body=document.createElement('p');
 card.append(label,body);clock.after(card);
 // The greeting retains the daily text for older layouts; the V3 card displays it once.
 const wish=document.getElementById('deen-welcome-wish');if(wish)wish.hidden=true;
 function render(){
  const language=document.documentElement.lang.split('-')[0];
  const daily=homeDaily({language});
  label.textContent=labels[language]||labels.fr;
  const footer=document.querySelector('main>footer');
  if(footer)footer.textContent='Noor Al-Imene · '+({fr:'Gratuit et sans publicité',en:'Free and ad-free',tr:'Ücretsiz ve reklamsız',de:'Kostenlos und werbefrei',ar:'مجاني وبدون إعلانات'})[Object.hasOwn(labels,language)?language:'fr'];
  body.textContent=daily.message;card.dir=daily.direction;
 }
 render();
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('deen-local-day-changed',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
 setInterval(()=>{if(!document.hidden)render()},60000);
}
