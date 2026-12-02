const locales={fr:'fr-FR',en:'en-GB',tr:'tr-TR',de:'de-DE',ar:'ar'};
export function homeDates({language='fr',timezone,now=new Date()}={}){
 const locale=locales[language]||locales.fr;
 const options={timeZone:timezone};
 return {
 time:new Intl.DateTimeFormat(locale,{...options,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now),
 civil:new Intl.DateTimeFormat(locale,{...options,calendar:'gregory',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now)
 };
}
// Hijri date must come from the existing configured Islamic calendar,
// not a second independent calendar approximation.
