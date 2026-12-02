const messages={
fr:['Que ta journée soit paisible.','Avance à ton rythme, un pas après l’autre.','Prends un instant pour la gratitude.','Que cette journée apporte du bien à ta famille.','Cultive la patience et la bienveillance.','Un petit effort compte aussi.','Accorde-toi un moment de sérénité.'],
en:['May your day be peaceful.','Move at your own pace, one step at a time.','Take a moment for gratitude.','May today bring goodness to your family.','Practice patience and kindness.','Small efforts matter too.','Make time for a peaceful moment.'],
tr:['Günün huzurlu geçsin.','Kendi hızında, adım adım ilerle.','Şükretmek için bir an ayır.','Bugün ailene güzellikler getirsin.','Sabır ve nezaketi geliştir.','Küçük çabalar da değerlidir.','Huzur için kendine zaman ayır.'],
de:['Möge dein Tag friedlich sein.','Gehe Schritt für Schritt in deinem Tempo.','Nimm dir einen Moment für Dankbarkeit.','Möge dieser Tag deiner Familie Gutes bringen.','Übe Geduld und Freundlichkeit.','Auch kleine Schritte zählen.','Nimm dir Zeit für einen ruhigen Moment.'],
ar:['أتمنى لك يوماً مليئاً بالسكينة.','تقدم على مهل خطوة بخطوة.','خصص لحظة للشكر.','أتمنى أن يحمل هذا اليوم الخير لعائلتك.','تحل بالصبر واللطف.','للجهود الصغيرة قيمة أيضاً.','خصص وقتاً للسكينة.']};

// Each locale uses matching themes and closing wishes. 19 × 19 + 4 standalone
// combinations give 365 distinct entries without network requests.
const themes={
fr:['La patience','La gratitude','La générosité','La sincérité','La douceur','Le pardon','La persévérance','La bienveillance','La modestie','La confiance','La solidarité','Le respect','La compassion','La justice','La sagesse','La paix','La discipline','La réflexion','La gentillesse'],
en:['Patience','Gratitude','Generosity','Sincerity','Gentleness','Forgiveness','Perseverance','Kindness','Humility','Trust','Solidarity','Respect','Compassion','Justice','Wisdom','Peace','Discipline','Reflection','Courtesy'],
tr:['Sabır','Şükür','Cömertlik','Samimiyet','Yumuşaklık','Affedicilik','Azim','İyilik','Tevazu','Güven','Dayanışma','Saygı','Merhamet','Adalet','Hikmet','Barış','Disiplin','Tefekkür','Nezaket'],
de:['Geduld','Dankbarkeit','Großzügigkeit','Aufrichtigkeit','Sanftmut','Vergebung','Ausdauer','Güte','Bescheidenheit','Vertrauen','Solidarität','Respekt','Mitgefühl','Gerechtigkeit','Weisheit','Frieden','Disziplin','Besinnung','Höflichkeit'],
ar:['الصبر','الشكر','الكرم','الإخلاص','الرفق','العفو','المثابرة','الإحسان','التواضع','الثقة','التضامن','الاحترام','الرحمة','العدل','الحكمة','السلام','الانضباط','التأمل','اللطف']};
const wishes={
fr:['Prends le temps de faire le bien.','Pense à tes proches.','Accueille cette journée avec espoir.','Prends soin de toi et des autres.','Un petit geste peut faire la différence.','Garde une intention sincère.','Accorde du temps à ta famille.','Écoute avec attention.','Partage un sourire.','Prends un moment pour réfléchir.','Avance sans précipitation.','Apprécie les petites joies.','Offre ton aide si tu le peux.','Choisis des paroles douces.','Fais une place au repos.','Apprends quelque chose aujourd’hui.','Prends soin de tes engagements.','Souhaite du bien aux autres.','Que ta journée soit sereine.'],
en:['Make time to do good.','Think of your loved ones.','Welcome today with hope.','Care for yourself and others.','A small gesture can make a difference.','Keep a sincere intention.','Make time for your family.','Listen attentively.','Share a smile.','Take a moment to reflect.','Move forward without rushing.','Appreciate small joys.','Offer help if you can.','Choose gentle words.','Make room for rest.','Learn something today.','Honor your commitments.','Wish others well.','May your day be peaceful.'],
tr:['İyilik yapmaya zaman ayır.','Sevdiklerini düşün.','Bugünü umutla karşıla.','Kendine ve başkalarına özen göster.','Küçük bir davranış fark yaratabilir.','Niyetin samimi olsun.','Ailene zaman ayır.','Dikkatle dinle.','Bir tebessüm paylaş.','Düşünmek için zaman ayır.','Acele etmeden ilerle.','Küçük sevinçlerin kıymetini bil.','Elinden gelirse yardım et.','Yumuşak sözler seç.','Dinlenmeye zaman ayır.','Bugün yeni bir şey öğren.','Sözlerine sadık kal.','Başkaları için iyilik dile.','Günün huzurlu geçsin.'],
de:['Nimm dir Zeit, Gutes zu tun.','Denke an deine Lieben.','Begrüße den Tag mit Hoffnung.','Achte auf dich und andere.','Eine kleine Geste kann viel bewirken.','Bewahre eine aufrichtige Absicht.','Nimm dir Zeit für deine Familie.','Höre aufmerksam zu.','Schenke ein Lächeln.','Nimm dir Zeit zum Nachdenken.','Gehe ohne Eile voran.','Schätze die kleinen Freuden.','Hilf, wenn du kannst.','Wähle sanfte Worte.','Gönne dir Ruhe.','Lerne heute etwas Neues.','Halte deine Zusagen ein.','Wünsche anderen Gutes.','Möge dein Tag friedlich sein.'],
ar:['خصص وقتاً لفعل الخير.','تذكر أحباءك.','استقبل يومك بالأمل.','اعتن بنفسك وبالآخرين.','قد تصنع لفتة صغيرة فرقاً.','حافظ على صدق نيتك.','خصص وقتاً لعائلتك.','أنصت باهتمام.','شارك ابتسامة.','خصص لحظة للتأمل.','تقدم دون عجلة.','قدّر الأفراح الصغيرة.','قدم المساعدة إن استطعت.','اختر الكلمات الطيبة.','خصص وقتاً للراحة.','تعلم شيئاً جديداً اليوم.','احرص على الوفاء بالتزاماتك.','تمن الخير للآخرين.','أتمنى لك يوماً هادئاً.']};
export function dailyMessages(language='fr'){
 const lang=Object.hasOwn(themes,language)?language:'fr';
 return [...themes[lang].flatMap(theme=>wishes[lang].map(wish=>theme+' — '+wish)),...messages[lang].slice(0,4)];
}

const friday={fr:"Jumu’ah Mubarak",en:"Jumu’ah Mubarak",tr:"Hayırlı cumalar",de:"Gesegneter Freitag",ar:"جمعة مباركة"};
export function homeDaily({language='fr',timezone,now=new Date(),authenticated=false,name=''}={}){
 const lang=Object.hasOwn(messages,language)?language:'fr';
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=k=>Number(parts.find(p=>p.type===k).value);
 const day=new Date(Date.UTC(part('year'),part('month')-1,part('day')));
 const ordinal=Math.floor(day.getTime()/86400000);
 const isFriday=day.getUTCDay()===5;
 const index=((ordinal%365)+365)%365;
 const greeting=lang==='ar'?'السلام عليكم':'Selam Aleykoum';
 return {greeting:greeting+(authenticated&&typeof name==='string'&&name.trim()?' '+name.trim():''),message:dailyMessages(lang)[index],isFriday,fridayGreeting:isFriday?friday[lang]:'',direction:lang==='ar'?'rtl':'ltr'};
}
