/* Deen One — nearby mosques, OpenStreetMap data. Opening the dedicated section initiates a GPS request. */
(() => {
  // Set to the deployed HTTPS Cloudflare Worker URL; empty keeps OpenStreetMap only.
  const GOOGLE_PLACES_ENDPOINT = '';
  const DIRECTORY_URL = './data/mosques.json';
  const root = document.getElementById('mosques');
  if (!root) return;
  const status = root.querySelector('#mosque-status');
  const results = root.querySelector('#mosque-results');
  const radius = root.querySelector('#mosque-radius');
  const gps = root.querySelector('#mosque-gps');
  const city = root.querySelector('#mosque-city');
  const searchCity = root.querySelector('#mosque-city-search');
  let activeController = null;
  let lastPosition = null;
  let lastSearchAt = 0;
  let gpsPending = false, locationGeneration = 0, cityController = null, manualSearch = false;
  const cache = new Map();
  let directoryPromise = null;
  function directory() {
    if (!directoryPromise) directoryPromise = fetch(DIRECTORY_URL).then(r => {
      if (!r.ok) throw Error('Directory unavailable'); return r.json();
    }).then(v => Array.isArray(v.places) ? v.places : []).catch(() => []);
    return directoryPromise;
  }
  function asElements(places) {
    return places.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon) && p.name)
      .map(p => ({lat:p.lat,lon:p.lon,tags:{name:p.name,'addr:full':p.address||''}}));
  }
  function mergeData(data, curated) {
    return {elements:[...asElements(curated),...(data.elements||[])]};
  }
  try {
    const stored=JSON.parse(localStorage.getItem('deen-mosques-cache-v1')||'[]');
    for(const entry of stored) if(entry && entry.key && entry.data && Date.now()-entry.at<7*86400000) cache.set(entry.key,{at:entry.at,data:entry.data});
  } catch (_) {}
  let lastSuccessful = null;
  const addressCache = new Map();

  const words={"title":["📍 Mosquées à proximité","📍 Nearby mosques","📍 Yakındaki camiler","📍 Moscheen in der Nähe","📍 المساجد القريبة"],"intro":["Trouve des mosquées avec l’annuaire Noor Al-Imene et OpenStreetMap. Le GPS est demandé à l’ouverture de cette rubrique. Tu peux aussi chercher une ville manuellement.","Find mosques using the Noor Al-Imene directory and OpenStreetMap. GPS is requested when this section opens. You can also search by city.","Noor Al-Imene rehberi ve OpenStreetMap ile camileri bul. Bu bölüm açıldığında GPS istenir. Şehir adıyla da arayabilirsin.","Finde Moscheen mit dem Noor Al-Imene-Verzeichnis und OpenStreetMap. Beim Öffnen dieses Bereichs wird der Standort abgefragt. Du kannst auch nach einer Stadt suchen.","اعثر على المساجد باستخدام دليل Noor Al-Imene وOpenStreetMap. يُطلب الموقع عند فتح هذا القسم. يمكنك أيضًا البحث باسم المدينة."],"radius":["Rayon","Radius","Yarıçap","Umkreis","نطاق البحث"],"gps":["📍 Autour de moi (GPS)","📍 Near me (GPS)","📍 Yakınımda (GPS)","📍 In meiner Nähe (GPS)","📍 بالقرب مني (GPS)"],"cityPlaceholder":["Ville, pays (ex. Mulhouse, France)","City, country (e.g. London, UK)","Şehir, ülke (örn. İstanbul, Türkiye)","Stadt, Land (z. B. Berlin, Deutschland)","المدينة، البلد (مثل القاهرة، مصر)"],"cityLabel":["Ville et pays","City and country","Şehir ve ülke","Stadt und Land","المدينة والبلد"],"searchCity":["Chercher la ville","Search city","Şehir ara","Stadt suchen","ابحث عن مدينة"],"initial":["Recherche automatique à l’ouverture. Tu peux aussi saisir une ville.","Automatic search when opened. You can also enter a city.","Açılışta otomatik arama yapılır. Şehir de girebilirsin.","Automatische Suche beim Öffnen. Du kannst auch eine Stadt eingeben.","يبدأ البحث تلقائيًا عند الفتح. يمكنك أيضًا إدخال مدينة."],"results":["Mosquées trouvées","Mosques found","Bulunan camiler","Gefundene Moscheen","المساجد التي تم العثور عليها"],"suggestTitle":["🕌 Proposer une mosquée","🕌 Suggest a mosque","🕌 Cami öner","🕌 Moschee vorschlagen","🕌 اقترح مسجدًا"],"suggestIntro":["Une mosquée manque ? Partage son emplacement ou un lien Google Maps.","Is a mosque missing? Share its location or a Google Maps link.","Eksik bir cami mi var? Konumunu veya Google Maps bağlantısını paylaş.","Fehlt eine Moschee? Teile ihren Standort oder einen Google-Maps-Link.","هل هناك مسجد غير موجود؟ شارك موقعه أو رابط خرائط Google."],"linkLabel":["Lien Google Maps ou coordonnées GPS","Google Maps link or GPS coordinates","Google Maps bağlantısı veya GPS koordinatları","Google-Maps-Link oder GPS-Koordinaten","رابط خرائط Google أو إحداثيات GPS"],"linkPlaceholder":["Coller un lien ou 47.75, 7.34","Paste a link or 47.75, 7.34","Bağlantı veya 47.75, 7.34 yapıştır","Link oder 47.75, 7.34 einfügen","ألصق رابطًا أو 47.75, 7.34"],"suggestGps":["📍 Utiliser ma position","📍 Use my location","📍 Konumumu kullan","📍 Meinen Standort verwenden","📍 استخدم موقعي"],"name":["Nom de la mosquée","Mosque name","Cami adı","Name der Moschee","اسم المسجد"],"addressLabel":["Adresse ou ville (facultatif)","Address or city (optional)","Adres veya şehir (isteğe bağlı)","Adresse oder Stadt (optional)","العنوان أو المدينة (اختياري)"],"addressPlaceholder":["Adresse, ville, pays","Address, city, country","Adres, şehir, ülke","Adresse, Stadt, Land","العنوان، المدينة، البلد"],"submit":["✉️ Envoyer la proposition","✉️ Send suggestion","✉️ Öneriyi gönder","✉️ Vorschlag senden","✉️ أرسل الاقتراح"],"suggestInitial":["Connecte-toi pour envoyer une proposition. Aucune publication automatique.","Sign in to send a suggestion. Nothing is published automatically.","Öneri göndermek için giriş yap. Otomatik yayın yapılmaz.","Melde dich an, um einen Vorschlag zu senden. Nichts wird automatisch veröffentlicht.","سجّل الدخول لإرسال اقتراح. لا يتم النشر تلقائيًا."],"disclaimer":["Les données OpenStreetMap peuvent être incomplètes ou inexactes. Les distances sont à vol d’oiseau. Vérifie les informations avant de te déplacer.","OpenStreetMap data may be incomplete or inaccurate. Distances are straight-line distances. Verify details before travelling.","OpenStreetMap verileri eksik veya hatalı olabilir. Mesafeler kuş uçuşudur. Yola çıkmadan önce bilgileri doğrula.","OpenStreetMap-Daten können unvollständig oder fehlerhaft sein. Entfernungen sind Luftlinien. Prüfe die Angaben vor der Fahrt.","قد تكون بيانات OpenStreetMap ناقصة أو غير دقيقة. المسافات بخط مستقيم. تحقق من المعلومات قبل الذهاب."],"empty":["Aucune mosquée trouvée dans ce rayon. Essaie un rayon plus grand.","No mosques found within this radius. Try a larger radius.","Bu yarıçapta cami bulunamadı. Daha geniş bir alan dene.","Keine Moschee in diesem Umkreis gefunden. Versuche einen größeren Umkreis.","لم يتم العثور على مساجد في هذا النطاق. جرّب نطاقًا أكبر."],"found":["Mosquées trouvées : {n}","Mosques found: {n}","Bulunan cami sayısı: {n}","Gefundene Moscheen: {n}","عدد المساجد: {n}"],"osm":["Données OpenStreetMap, à vérifier avant de te déplacer.","OpenStreetMap data; verify before travelling.","OpenStreetMap verileri; yola çıkmadan önce doğrula.","OpenStreetMap-Daten; vor der Fahrt prüfen.","بيانات OpenStreetMap؛ تحقق منها قبل الذهاب."],"google":["Données Google Places — Google Maps.","Google Places data — Google Maps.","Google Places verileri — Google Maps.","Google-Places-Daten — Google Maps.","بيانات Google Places — خرائط Google."],"unnamed":["Mosquée","Mosque","Cami","Moschee","مسجد"],"missingAddress":["Adresse à rechercher…","Address to be checked…","Adres kontrol edilmeli…","Adresse noch zu prüfen…","العنوان بحاجة إلى التحقق…"],"addressUnavailable":["Adresse non disponible — voir Google Maps","Address unavailable — see Google Maps","Adres yok — Google Maps’e bak","Adresse nicht verfügbar — siehe Google Maps","العنوان غير متاح — راجع خرائط Google"],"approx":["Adresse approximative : {address}","Approximate address: {address}","Yaklaşık adres: {address}","Ungefähre Adresse: {address}","العنوان التقريبي: {address}"],"invalid":["Coordonnées invalides. Choisis une ville ou réessaie le GPS.","Invalid coordinates. Choose a city or retry GPS.","Geçersiz koordinatlar. Şehir seç veya GPS’i tekrar dene.","Ungültige Koordinaten. Wähle eine Stadt oder versuche GPS erneut.","إحداثيات غير صالحة. اختر مدينة أو أعد محاولة تحديد الموقع."],"directory":["Annuaire Noor Al-Imene disponible. Recherche OpenStreetMap en cours…","Noor Al-Imene directory available. Searching OpenStreetMap…","Noor Al-Imene rehberi hazır. OpenStreetMap aranıyor…","Noor Al-Imene-Verzeichnis verfügbar. OpenStreetMap-Suche läuft…","دليل Noor Al-Imene متاح. جارٍ البحث في OpenStreetMap…"],"cached":["Dernière liste disponible. Actualisation en cours…","Last available list. Refreshing…","Son liste gösteriliyor. Güncelleniyor…","Letzte verfügbare Liste. Wird aktualisiert…","آخر قائمة متاحة. جارٍ التحديث…"],"refreshing":["Actualisation des mosquées en cours…","Refreshing mosques…","Camiler güncelleniyor…","Moscheen werden aktualisiert…","جارٍ تحديث المساجد…"],"searching":["Recherche des mosquées à proximité…","Searching for nearby mosques…","Yakındaki camiler aranıyor…","Suche nach Moscheen in der Nähe…","جارٍ البحث عن المساجد القريبة…"],"offlineCached":["Service temporairement indisponible : dernière liste conservée.","Service temporarily unavailable: last list retained.","Hizmet geçici olarak kullanılamıyor; son liste korundu.","Dienst vorübergehend nicht verfügbar: letzte Liste bleibt erhalten.","الخدمة غير متاحة مؤقتًا؛ تم الاحتفاظ بآخر قائمة."],"offline":["La liste est indisponible pour le moment. Tu peux réessayer.","The list is currently unavailable. Try again.","Liste şu anda kullanılamıyor. Tekrar deneyebilirsin.","Liste derzeit nicht verfügbar. Versuche es erneut.","القائمة غير متاحة حاليًا. يمكنك إعادة المحاولة."],"maps":["🕌 Voir les mosquées sur Google Maps ↗","🕌 View mosques on Google Maps ↗","🕌 Google Maps’te camileri gör ↗","🕌 Moscheen auf Google Maps ansehen ↗","🕌 عرض المساجد على خرائط Google ↗"],"gpsUnavailable":["GPS non disponible. Utilise la recherche par ville.","GPS unavailable. Search by city.","GPS kullanılamıyor. Şehir adıyla ara.","GPS nicht verfügbar. Suche nach einer Stadt.","الموقع غير متاح. ابحث باسم المدينة."],"locating":["Recherche automatique des mosquées : localisation en cours…","Automatic mosque search: locating…","Otomatik cami araması: konum belirleniyor…","Automatische Moscheesuche: Standort wird ermittelt…","البحث التلقائي عن المساجد: جارٍ تحديد الموقع…"],"denied":["Localisation indisponible ou refusée. Saisis une ville ci-dessus.","Location unavailable or denied. Enter a city above.","Konum alınamadı veya izin reddedildi. Yukarıya şehir gir.","Standort nicht verfügbar oder verweigert. Gib oben eine Stadt ein.","الموقع غير متاح أو تم رفض الإذن. أدخل مدينة أعلاه."],"suggestGpsUnavailable":["GPS indisponible.","GPS unavailable.","GPS kullanılamıyor.","GPS nicht verfügbar.","الموقع غير متاح."],"suggestLocating":["Recherche de ta position…","Finding your location…","Konumun aranıyor…","Dein Standort wird ermittelt…","جارٍ تحديد موقعك…"],"suggestLocated":["Position ajoutée. Vérifie que la mosquée se trouve bien à cet emplacement.","Location added. Verify that the mosque is at this location.","Konum eklendi. Caminin bu konumda olduğunu doğrula.","Standort hinzugefügt. Prüfe, ob die Moschee dort liegt.","تمت إضافة الموقع. تحقق من أن المسجد في هذا المكان."],"suggestDenied":["Localisation refusée ou indisponible. Colle un lien Maps ou une adresse.","Location denied or unavailable. Paste a Maps link or address.","Konum reddedildi veya kullanılamıyor. Harita bağlantısı veya adres yapıştır.","Standort verweigert oder nicht verfügbar. Füge einen Kartenlink oder eine Adresse ein.","الموقع مرفوض أو غير متاح. ألصق رابط خريطة أو عنوانًا."],"suggestInvalid":["Indique le nom de la mosquée et au moins un emplacement ou une adresse.","Enter the mosque name and at least a location or address.","Cami adını ve en az bir konum veya adres gir.","Gib den Moscheenamen und mindestens einen Standort oder eine Adresse ein.","أدخل اسم المسجد وموقعًا أو عنوانًا على الأقل."],"sending":["Envoi de la proposition…","Sending suggestion…","Öneri gönderiliyor…","Vorschlag wird gesendet…","جارٍ إرسال الاقتراح…"],"sent":["Proposition reçue ! Elle sera examinée avant publication.","Suggestion received! It will be reviewed before publication.","Öneri alındı! Yayınlanmadan önce incelenecek.","Vorschlag erhalten! Er wird vor Veröffentlichung geprüft.","تم استلام الاقتراح! ستتم مراجعته قبل النشر."],"sendFailed":["Envoi impossible pour le moment.","Unable to send right now.","Şu anda gönderilemiyor.","Senden derzeit nicht möglich.","تعذر الإرسال حاليًا."],"signIn":["Connecte-toi pour envoyer la proposition.","Sign in to send the suggestion.","Öneriyi göndermek için giriş yap.","Melde dich an, um den Vorschlag zu senden.","سجّل الدخول لإرسال الاقتراح."],"draft":["Proposition enregistrée sur cet appareil, mais pas encore envoyée.","Suggestion saved on this device, not yet sent.","Öneri cihazda kaydedildi ancak henüz gönderilmedi.","Vorschlag auf diesem Gerät gespeichert, noch nicht gesendet.","تم حفظ الاقتراح على هذا الجهاز ولم يُرسل بعد."],"draftFailed":["Impossible d’enregistrer la proposition. Réessaie plus tard.","Unable to save the suggestion. Try again later.","Öneri kaydedilemedi. Daha sonra tekrar dene.","Vorschlag konnte nicht gespeichert werden. Versuche es später erneut.","تعذر حفظ الاقتراح. حاول لاحقًا."],"cityInvalid":["Indique une ville et, si nécessaire, un pays.","Enter a city and, if needed, a country.","Şehir ve gerekirse ülke gir.","Gib eine Stadt und bei Bedarf ein Land ein.","أدخل مدينة وبلدًا عند الحاجة."],"citySearching":["Recherche de la ville…","Searching for city…","Şehir aranıyor…","Stadt wird gesucht…","جارٍ البحث عن المدينة…"],"cityMissing":["Ville introuvable. Précise le pays.","City not found. Specify the country.","Şehir bulunamadı. Ülkeyi belirt.","Stadt nicht gefunden. Gib das Land an.","لم يتم العثور على المدينة. حدد البلد."],"cityFailed":["Impossible de rechercher cette ville actuellement.","Unable to search for this city right now.","Şu anda bu şehir aranamıyor.","Diese Stadt kann derzeit nicht gesucht werden.","تعذر البحث عن هذه المدينة حاليًا."]};
  const languages=['fr','en','tr','de','ar'];
  const language=()=>{const l=document.documentElement.lang.split('-')[0];return languages.includes(l)?l:'fr'};
  const t=(key,values={})=>words[key][languages.indexOf(language())].replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??''));
  let currentStatus=['initial',{}],currentSuggestion=['suggestInitial',{}];
  function statusText(){const [key,values]=currentStatus;return t(key,key==='found'?{n:new Intl.NumberFormat(language()).format(values.n)}:values)+(key==='found'?' '+t(values.source):'')}
  function message(key,values={}){currentStatus=[key,values];status.textContent=statusText()}
  function suggestion(key){currentSuggestion=[key,{}];root.querySelector('#mosque-suggest-status').textContent=t(key)}
  function translate(){
    const set=(selector,key,attr)=>{const n=root.querySelector(selector);if(n){if(attr)n.setAttribute(attr,t(key));else n.textContent=t(key)}};
    for(const [selector,key,attr] of [
      ['h2.section-title','title'],[':scope > .card > p.note:first-child','intro'],
      ['label[for="mosque-radius"]','radius'],['#mosque-radius','radius','aria-label'],['#mosque-gps','gps'],
      ['#mosque-city','cityPlaceholder','placeholder'],['#mosque-city','cityLabel','aria-label'],['#mosque-city-search','searchCity'],
      ['#mosque-results','results','aria-label'],[':scope > .card > .card > strong','suggestTitle'],
      [':scope > .card > .card > p.note','suggestIntro'],['label[for="mosque-suggest-link"]','linkLabel'],
      ['#mosque-suggest-link','linkPlaceholder','placeholder'],['#mosque-suggest-location','suggestGps'],
      ['label[for="mosque-suggest-name"]','name'],['#mosque-suggest-name','name','placeholder'],
      ['label[for="mosque-suggest-address"]','addressLabel'],['#mosque-suggest-address','addressPlaceholder','placeholder'],
      ['#mosque-suggest-submit','submit'],[':scope > .card > p.note:last-child','disclaimer']
    ])set(selector,key,attr);
    status.textContent=statusText();root.querySelector('#mosque-suggest-status').textContent=t(currentSuggestion[0]);
    for(const n of results.querySelectorAll('[data-mosque-text]'))n.textContent=t(n.dataset.mosqueText);
    for(const n of results.querySelectorAll('[data-mosque-distance]'))n.textContent=new Intl.NumberFormat(language(),{maximumFractionDigits:1,minimumFractionDigits:1}).format(Number(n.dataset.mosqueDistance))+' km ↗';
  }
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('deen-language-changed',()=>queueMicrotask(translate));
  translate();
  function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180;
    const a = Math.sin((lat2-lat1)*rad/2)**2 +
      Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon1)*rad/2)**2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function mapsUrl(lat, lon) {
    return 'https://www.openstreetmap.org/?mlat=' + encodeURIComponent(lat) +
      '&mlon=' + encodeURIComponent(lon) + '#map=17/' +
      encodeURIComponent(lat) + '/' + encodeURIComponent(lon);
  }
  function directionsUrl(lat, lon) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent(lat + ',' + lon);
  }
  function showPlaces(data, lat, lon, source = 'osm') {
    results.replaceChildren();
    const unique = new Map();
    for (const item of (source === 'google' ? (data.places || []).map(p => ({lat:p.lat,lon:p.lon,tags:{name:p.name,'addr:full':p.address}})) : data.elements || [])) {
      const pLat = item.lat ?? item.center?.lat, pLon = item.lon ?? item.center?.lon;
      if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) continue;
      const tags = item.tags || {};
      const name = tags['name:fr'] || tags.name || tags['name:tr'] || tags['official_name'] || tags['operator'] || '';
      const distance = distanceKm(lat, lon, pLat, pLon);
      if (distance > Number(radius.value)/1000) continue;
      const normalized = name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
      const key = normalized + ':' + Math.round(pLat*1000) + ':' + Math.round(pLon*1000);
      const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
      const town = [tags['addr:postcode'], tags['addr:city'] || tags['addr:town'] || tags['addr:village']].filter(Boolean).join(' ');
      const address = [street, town].filter(Boolean).join(', ') ||
        tags['addr:full'] || tags['contact:street'] || tags['contact:address'] || '';
      if (!unique.has(key) || (address && !unique.get(key).address))
        unique.set(key, {name, distance, lat:pLat, lon:pLon, address});
    }
    const places = [...unique.values()].sort((a,b)=>a.distance-b.distance).slice(0,30);
    if (!places.length) { message('empty'); return; }
    if(source === 'osm') lastSuccessful = {data, lat, lon, at:Date.now()};
    message('found',{n:places.length,source:source==='google'?'google':'osm'});
    for (const place of places) {
      const article = document.createElement('a');
      article.className = 'card';
      article.href = directionsUrl(place.lat,place.lon);
      article.target = '_blank';
      article.rel = 'noopener noreferrer';
      article.style.cssText = 'display:flex;align-items:center;gap:12px;margin-bottom:10px;text-decoration:none;color:inherit';
      const symbol=document.createElement('span');symbol.textContent='🕌';symbol.style.fontSize='24px';
      const info=document.createElement('div');info.style.flex='1';
      const heading = document.createElement('strong');
      heading.textContent = place.name||t('unnamed');if(!place.name)heading.dataset.mosqueText='unnamed';
      const details = document.createElement('p');
      details.className = 'note';
      details.textContent = place.address||t('missingAddress');if(!place.address)details.dataset.mosqueText='missingAddress';
      // Avoid dozens of reverse-geocoding requests on every search.

      info.append(heading,details);
      const distanceLabel=document.createElement('span');distanceLabel.dataset.mosqueDistance=String(place.distance);distanceLabel.textContent=new Intl.NumberFormat(language(),{minimumFractionDigits:1,maximumFractionDigits:1}).format(place.distance)+' km ↗';
      distanceLabel.style.whiteSpace='nowrap';
      article.append(symbol,info,distanceLabel);
      results.append(article);
    }
  }
  // Nominatim public API: conservative, sequential reverse lookup (max 1 req/sec).
  // A nearby road address is not necessarily the mosque's postal address:
  // display it as an approximate location rather than claiming certainty.
  const reverseQueue = [];
  let reverseRunning = false;
  async function enrichAddress(place, node) {
    const key = place.lat.toFixed(5)+','+place.lon.toFixed(5);
    if (addressCache.has(key)) {
      node.textContent = addressCache.get(key);
      return;
    }
    if (reverseQueue.length >= 8) { node.textContent=t('addressUnavailable'); return; }
    reverseQueue.push({place,node,key});
    if (reverseRunning) return;
    reverseRunning = true;
    while (reverseQueue.length) {
      const item = reverseQueue.shift();
      if (!item.node.isConnected) continue;
      try {
        const url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat='+
          encodeURIComponent(item.place.lat)+'&lon='+encodeURIComponent(item.place.lon);
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          const a = data.address || {};
          const street = [a.house_number,a.road||a.pedestrian||a.footway].filter(Boolean).join(' ');
          const town = [a.postcode,a.city||a.town||a.village||a.municipality].filter(Boolean).join(' ');
          const address = [street,town].filter(Boolean).join(', ');
          if (address) {
            const label=t('approx',{address});
            addressCache.set(item.key,label);
            if(item.node.isConnected) item.node.textContent=label;
          } else if(item.node.isConnected) item.node.textContent=t('addressUnavailable');
        } else if(item.node.isConnected) item.node.textContent=t('addressUnavailable');
      } catch (_) {
        if(item.node.isConnected) item.node.textContent=t('addressUnavailable');
      }
      if (reverseQueue.length) await new Promise(resolve=>setTimeout(resolve,1200));
    }
    reverseRunning = false;
  }
  async function search(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      message('invalid'); return;
    }
    lastPosition = {lat, lon};
    lastSearchAt = Date.now();
    if (activeController) activeController.abort();
    const controller = new AbortController();
    activeController = controller;
    if (lastSuccessful && distanceKm(lat,lon,lastSuccessful.lat,lastSuccessful.lon)>2) lastSuccessful=null;
    if (!lastSuccessful) results.replaceChildren();
    const cacheKey=[lat.toFixed(2),lon.toFixed(2),radius.value].join(':');
    const saved=cache.get(cacheKey);
    const curated = await directory();
    if (activeController !== controller) return;
    const curatedNearby = curated.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon) && distanceKm(lat,lon,p.lat,p.lon)<=Number(radius.value)/1000);
    if(curatedNearby.length){showPlaces(mergeData({elements:[]},curatedNearby),lat,lon);message('directory');}
    if(GOOGLE_PLACES_ENDPOINT && curatedNearby.length < 5){
      try {
        let client=localStorage.getItem('deen-mosques-client-id');
        if(!client){client='anon_'+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('deen-mosques-client-id',client);}
        const response=await fetch(GOOGLE_PLACES_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({lat,lon,radius:Number(radius.value),client}),signal:controller.signal});
        if(response.ok){const data=await response.json();
          if(activeController!==controller)return;
          if(Array.isArray(data.places)&&data.places.length){showPlaces(data,lat,lon,'google');activeController=null;return;}
        }
      }catch(_){if(controller.signal.aborted)return;}
      // Quota exceeded, empty response, or provider offline: use OSM below.
    }
    if(saved && Date.now()-saved.at<30*60*1000){showPlaces(mergeData(saved.data,curatedNearby),lat,lon);activeController=null;return;}
    if(!saved){for(const [key,v] of cache){if(key.startsWith(lat.toFixed(2)+':'+lon.toFixed(2)+':') && v.data && Date.now()-v.at<7*86400000){showPlaces(mergeData(v.data,curatedNearby),lat,lon);message('cached');break;}}}
    if(saved) {showPlaces(mergeData(saved.data,curatedNearby),lat,lon);message('cached');}
    message(lastSuccessful?'refreshing':'searching');
    const around='(around:'+Number(radius.value)+','+lat+','+lon+')';
    const query = '[out:json][timeout:12];(nwr["amenity"="place_of_worship"]["religion"="muslim"]'+around+';nwr["building"="mosque"]'+around+');out center;';
    try {
      let data = null;
      const endpoints = [
        'https://overpass.kumi.systems/api/interpreter',
        'https://overpass-api.de/api/interpreter',
        'https://overpass.private.coffee/api/interpreter'
      ];
      // Race providers, but cancel losing requests and never retry a cancelled search.
      const {firstOverpassResult}=await import('./mosque-network.mjs');
      if(controller.signal.aborted)return;
      try {data=await firstOverpassResult(endpoints,query,{signal:controller.signal,timeoutMs:9000});} catch (_) {}
      if(controller.signal.aborted||activeController!==controller)return;
      if(!data){
        const simple='[out:json][timeout:15];nwr["amenity"="place_of_worship"]["religion"="muslim"]'+around+';out center;';
        try {data=await firstOverpassResult(endpoints,simple,{signal:controller.signal,timeoutMs:8000});} catch (_) {}
      }
      if(controller.signal.aborted||activeController!==controller)return;
      if (!data) throw new Error('Aucun serveur disponible');
      if (activeController === controller) {cache.set(cacheKey,{at:Date.now(),data});
        try { localStorage.setItem('deen-mosques-cache-v1',JSON.stringify([...cache].slice(-12).map(([key,v])=>({key,at:v.at,data:v.data})))); } catch (_) {}
        showPlaces(mergeData(data,curatedNearby),lat,lon);}
    } catch (error) {
      if (activeController === controller)
        { message((lastSuccessful||saved)?'offlineCached':'offline'); if (!lastSuccessful && !saved) { const link=document.createElement('a'); link.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('mosquée près de '+lat+','+lon);link.target='_blank';link.rel='noopener noreferrer';link.textContent=t('maps');link.dataset.mosqueText='maps';results.replaceChildren(link); } }
    } finally {
      if (activeController === controller) activeController = null;
    }
  }
  function locate() {
    if (gpsPending) return;
    if (!navigator.geolocation) {
      message('gpsUnavailable');
      return;
    }
    const generation=++locationGeneration;
    cityController?.abort();cityController=null;
    gpsPending = true;
    message('locating');
    navigator.geolocation.getCurrentPosition(
      p => { if(generation!==locationGeneration)return;gpsPending = false;if(!root.hidden&&!document.hidden)void search(p.coords.latitude, p.coords.longitude); },
      () => { if(generation!==locationGeneration)return;gpsPending = false;message('denied'); },
      {enableHighAccuracy:false, timeout:12000, maximumAge:60000}
    );
  }
  // Simple contribution flow without GitHub login. No backend is available yet:
  // open the user's mail app; never claim a suggestion was submitted automatically.
  const suggestLink=root.querySelector('#mosque-suggest-link');
  const suggestName=root.querySelector('#mosque-suggest-name');
  const suggestAddress=root.querySelector('#mosque-suggest-address');
  const suggestStatus=root.querySelector('#mosque-suggest-status');
  const suggestLocation=root.querySelector('#mosque-suggest-location');
  const suggestSubmit=root.querySelector('#mosque-suggest-submit');
  if(suggestLocation && suggestLink){
    suggestLocation.addEventListener('click',()=>{
      if(!navigator.geolocation){suggestion('suggestGpsUnavailable');return;}
      suggestion('suggestLocating');
      navigator.geolocation.getCurrentPosition(p=>{
        suggestLink.value=p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6);
        suggestion('suggestLocated');
      },()=>{suggestion('suggestDenied');},
      {enableHighAccuracy:true,timeout:12000});
    });
    suggestSubmit.addEventListener('click',async()=>{
      const name=suggestName.value.trim(),link=suggestLink.value.trim(),address=suggestAddress.value.trim();
      if(name.length<3 || (!link && !address)){
        suggestion('suggestInvalid');return;
      }
      if(window.deenCloud?.suggest){
        suggestion('sending');
        try{const submitted=await window.deenCloud.suggest(name,link||address,address);
          if(submitted.ok){suggestion('sent');suggestLink.value='';suggestName.value='';suggestAddress.value='';return;}
          suggestion(submitted.error==='Connecte-toi pour envoyer la proposition.'?'signIn':'sendFailed');
        }catch(_){suggestion('sendFailed');}
        return;
      }
      // Backend not configured: save a private draft, never pretend it was submitted.
      try {
        const key='deen-mosque-suggestion-drafts-v1';
        const drafts=JSON.parse(localStorage.getItem(key)||'[]');
        drafts.push({name,location:link,address,createdAt:new Date().toISOString()});
        localStorage.setItem(key,JSON.stringify(drafts.slice(-20)));
        suggestion('draft');
      } catch(_) { suggestion('draftFailed'); }
    });
  }
  gps.addEventListener('click',()=>{manualSearch=false;locate()});
  radius.addEventListener('change', () => { if (lastPosition) search(lastPosition.lat, lastPosition.lon); });
  // The page is a single-page app. Observe its hidden state rather than
  // relying on document load or the browser hash to detect navigation.
  function cancelHiddenSearch(){
    if(!root.hidden&&!document.hidden)return;
    locationGeneration++;gpsPending=false;cityController?.abort();cityController=null;
    if(activeController){activeController.abort();activeController=null;lastSearchAt=0}
  }
  function resumeVisibleSearch(){
    if(root.hidden||document.hidden){cancelHiddenSearch();return}
    if(!manualSearch&&(!lastPosition||Date.now()-lastSearchAt>5*60*1000))locate();
  }
  const observer = new MutationObserver(resumeVisibleSearch);
  document.addEventListener('visibilitychange',resumeVisibleSearch);
  observer.observe(root, {attributes:true, attributeFilter:['hidden']});
  if (!root.hidden) locate();
  searchCity.addEventListener('click', async () => {
    const value = city.value.trim();
    if (value.length < 2) { message('cityInvalid'); return; }
    manualSearch=true;gpsPending=false;const generation=++locationGeneration;
    activeController?.abort();activeController=null;
    cityController?.abort();const controller=new AbortController();cityController=controller;
    const timeout=setTimeout(()=>controller.abort(),10000);
    message('citySearching');
    try {
      const response = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' +
        encodeURIComponent(value), {headers:{'Accept':'application/json'},signal:controller.signal});
      if (!response.ok) throw new Error('Geocoding failed');
      const places = await response.json();
      if(generation!==locationGeneration||root.hidden||document.hidden)return;
      if (!places.length) { message('cityMissing'); return; }
      await search(Number(places[0].lat),Number(places[0].lon));
    } catch (_) { if(generation===locationGeneration&&!root.hidden&&!document.hidden)message('cityFailed'); }
    finally{clearTimeout(timeout);if(cityController===controller)cityController=null}
  });
})();
