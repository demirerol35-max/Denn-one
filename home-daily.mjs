const messages={
fr:['Que ta journée soit paisible.','Avance à ton rythme, un pas après l’autre.','Prends un instant pour la gratitude.','Que cette journée apporte du bien à ta famille.','Cultive la patience et la bienveillance.','Un petit effort compte aussi.','Accorde-toi un moment de sérénité.'],
en:['May your day be peaceful.','Move at your own pace, one step at a time.','Take a moment for gratitude.','May today bring goodness to your family.','Practice patience and kindness.','Small efforts matter too.','Make time for a peaceful moment.'],
tr:['Günün huzurlu geçsin.','Kendi hızında, adım adım ilerle.','Şükretmek için bir an ayır.','Bugün ailene güzellikler getirsin.','Sabır ve nezaketi geliştir.','Küçük çabalar da değerlidir.','Huzur için kendine zaman ayır.'],
de:['Möge dein Tag friedlich sein.','Gehe Schritt für Schritt in deinem Tempo.','Nimm dir einen Moment für Dankbarkeit.','Möge dieser Tag deiner Familie Gutes bringen.','Übe Geduld und Freundlichkeit.','Auch kleine Schritte zählen.','Nimm dir Zeit für einen ruhigen Moment.'],
ar:['أتمنى لك يوماً مليئاً بالسكينة.','تقدم على مهل خطوة بخطوة.','خصص لحظة للشكر.','أتمنى أن يحمل هذا اليوم الخير لعائلتك.','تحل بالصبر واللطف.','للجهود الصغيرة قيمة أيضاً.','خصص وقتاً للسكينة.']};
const friday={fr:"Jumu’ah Mubarak",en:"Jumu’ah Mubarak",tr:"Hayırlı cumalar",de:"Gesegneter Freitag",ar:"جمعة مباركة"};
export function homeDaily({language='fr',timezone,now=new Date(),authenticated=false,name=''}={}){
 const lang=Object.hasOwn(messages,language)?language:'fr';
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=k=>Number(parts.find(p=>p.type===k).value);
 const day=new Date(Date.UTC(part('year'),part('month')-1,part('day')));
 const ordinal=Math.floor(day.getTime()/86400000);
 const isFriday=day.getUTCDay()===5;
 const index=((ordinal%7)+7)%7;
 const greeting=lang==='ar'?'السلام عليكم':'Selam Aleykoum';
 return {greeting:greeting+(authenticated&&typeof name==='string'&&name.trim()?' '+name.trim():''),message:messages[lang][index],isFriday,fridayGreeting:isFriday?friday[lang]:'',direction:lang==='ar'?'rtl':'ltr'};
}
