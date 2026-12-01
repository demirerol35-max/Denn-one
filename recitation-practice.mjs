import { t } from './recitation-i18n.mjs';
import { normalizeVerseText, verseWords } from './recitation-core.mjs';
(() => {
  const root = document.getElementById("self-training"), surah = document.getElementById("practice-surah"), page = document.getElementById("practice-page"), transcript = document.getElementById("practice-transcript"), status = document.getElementById("practice-status"), progress = document.getElementById("practice-progress"), results = document.getElementById("practice-results"), start = document.getElementById("practice-start"), stop = document.getElementById("practice-stop"), reset = document.getElementById("practice-reset");
  const fontSlider = document.getElementById("practice-font-size"), fontValue = document.getElementById("practice-font-value");
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let verses = [], versePageNumbers = [], items = [], paintFrame = 0, lastSavedFinal = "", recognition = null, active = false, requestedStop = false, finalText = "", confirmedText = "", sessionFinal = "", token = 0, voiceGeneration = 0, lastFollowed = -1, selectedVerse = 0, practiceStartVerse = 1, loadedPracticeSurah = "", currentPage = 0, pages = [], pageLabels = [];
  const follow = document.getElementById("practice-auto-follow");
  const norm = (s) => (s || "").normalize("NFKD").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ـ/g, "").replace(/[^\u0621-\u064A\s]/g, "").trim().replace(/\s+/g, " ");
  const words = (s) => norm(s).split(" ").filter(Boolean);
  const comparable = (a, b) => a === b || a.replace(/[ةه]$/, "ه") === b.replace(/[ةه]$/, "ه");
  const autoDetect = document.getElementById("practice-auto-detect");
  let surahIndex = null, indexLoading = null, detecting = false, detectionLocked = false;
  try {
    autoDetect.checked = localStorage.getItem("deen-practice-auto-detect") === "1";
  } catch (e) {
  }
  async function prepareDetection() {
    if (surahIndex) return surahIndex;
    if (indexLoading) return indexLoading;
    indexLoading = (async () => {
      const response = await fetch("https://api.alquran.cloud/v1/quran/quran-uthmani");
      if (!response.ok) throw Error("index");
      const data = await response.json();
      if (!Array.isArray(data.data?.surahs) || data.data.surahs.length !== 114) throw Error("index");
      surahIndex = /* @__PURE__ */ new Map();
      for (const chapter of data.data.surahs) {
        const tokens = [], locations = [];
        for (const ayah of chapter.ayahs) {
          for (const word of words(ayah.text)) {
            tokens.push(word);
            locations.push(ayah.numberInSurah);
          }
        }
        for (let j = 0; j + 4 < tokens.length; j++) {
          const key = tokens.slice(j, j + 5).join(" ");
          if (!surahIndex.has(key)) surahIndex.set(key, []);
          const hits = surahIndex.get(key);
          if (hits.length < 12) hits.push({ number: chapter.number, verse: locations[j], offset: j });
        }
      }
      return surahIndex;
    })();
    try {
      return await indexLoading;
    } finally {
      indexLoading = null;
    }
  }
  function identifySurah(text) {
    if (!surahIndex) return null;
    const heard = words(text);
    if (heard.length < 7) return null;
    const scores = /* @__PURE__ */ new Map();
    for (let i = 0; i + 4 < heard.length; i++) {
      const hits = surahIndex.get(heard.slice(i, i + 5).join(" ")) || [];
      if (hits.length > 4) continue;
      for (const hit of hits) {
        const key = hit.number + ":" + (hit.offset - i);
        const previous = scores.get(key) || { score: 0, number: hit.number, verse: hit.verse, first: i };
        previous.score += hits.length === 1 ? 2 : 1;
        if (i < previous.first) {
          previous.first = i;
          previous.verse = hit.verse;
        }
        scores.set(key, previous);
      }
    }
    const ranking = [...scores.values()].sort((a, b) => b.score - a.score);
    if (!ranking.length || ranking[0].score < 6 || ranking[0].score < (ranking[1]?.score || 0) + 3) return null;
    return { number: ranking[0].number, verse: ranking[0].verse };
  }
  autoDetect.onchange = () => {
    detectionLocked = false;
    try {
      localStorage.setItem("deen-practice-auto-detect", autoDetect.checked ? "1" : "0");
    } catch (e) {
    }
    if (autoDetect.checked) prepareDetection().catch(() => {
      status.textContent = { "fr": "Détection indisponible : connexion nécessaire. Tu peux toujours choisir la sourate manuellement.", "en": "Detection unavailable: connection required. You can still select the surah manually.", "tr": "Algılama kullanılamıyor: bağlantı gerekli. Sureyi elle seçebilirsin.", "de": "Erkennung nicht verfügbar: Verbindung erforderlich. Du kannst die Sure manuell wählen.", "ar": "التعرف غير متاح: يلزم الاتصال. يمكنك اختيار السورة يدويًا." }[localStorage.getItem("deen-app-language")] || "Détection indisponible : connexion nécessaire. Tu peux toujours choisir la sourate manuellement.";
    });
  };
  if (autoDetect.checked) prepareDetection().catch(() => {
    status.textContent = { "fr": "Index coranique indisponible. Vérifie la connexion ou sélectionne une sourate.", "en": "Quran index unavailable. Check your connection or select a surah.", "tr": "Kur’an dizini kullanılamıyor. Bağlantını kontrol et veya bir sure seç.", "de": "Koranindex nicht verfügbar. Prüfe die Verbindung oder wähle eine Sure.", "ar": "فهرس القرآن غير متاح. تحقق من الاتصال أو اختر سورة." }[localStorage.getItem("deen-app-language")] || "Index coranique indisponible. Vérifie la connexion ou sélectionne une sourate.";
  });
  const mode = () => root.querySelector('input[name="practice-mode"]:checked')?.value || "visible";
  function showPage(n) {
    currentPage = Math.max(0, Math.min(pages.length - 1, n));
    pages.forEach((p, i) => p.hidden = i !== currentPage);
    try {
      if (pages.length) localStorage.setItem("deen-practice-page-" + surah.value, String(currentPage));
    } catch (e) {
    }
    document.getElementById("practice-page-count").textContent = pageLabels[currentPage] || t("page", {n:currentPage+1,total:Math.max(1,pages.length)});
    for (const id of ["practice-prev-page", "practice-prev-page-bottom"]) document.getElementById(id).disabled = currentPage === 0;
    for (const id of ["practice-next-page", "practice-next-page-bottom"]) document.getElementById(id).disabled = currentPage >= pages.length - 1;
  }
  function render() {
    page.replaceChildren();
    root.querySelector(".practice-mushaf-head > span").hidden = Number(surah.value) === 9;
    items = [];
    pages = [];
    pageLabels = [];
    selectedVerse = 0;
    practiceStartVerse = 1;
    let current = null, count = 0, previousPage = null;
    const official = versePageNumbers.length === verses.length && versePageNumbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 604);
    verses.forEach((verse, index) => {
      const wordsOnPage = verseWords(verse), mushafPage = official ? versePageNumbers[index] : null;
      const newPage = !current || (official ? mushafPage !== previousPage : count > 0 && count + wordsOnPage.length > 85);
      if (newPage) {
        current = document.createElement("div");
        current.className = "practice-paper-page";
        page.append(current);
        pages.push(current);
        pageLabels.push(official ? "Mushaf · " + t("page", {n:mushafPage,total:604}) : t("page", {n:pages.length,total:pages.length}));
        count = 0;
      }
      previousPage = mushafPage;
      wordsOnPage.forEach((word) => {
        const span = document.createElement("span");
        span.className = "practice-word";
        span.textContent = word + " ";
        current.append(span);
        items.push({ el: span, word: norm(word), verse: index + 1, page: pages.length - 1 });
      });
      const marker = document.createElement("span");
      marker.className = "practice-verse-number";
      marker.textContent = "۞ " + (index + 1).toLocaleString("ar-EG") + " ";
      current.append(marker);
      count += wordsOnPage.length;
    });
    let savedPage = 0;
    try {
      const n = Number(localStorage.getItem("deen-practice-page-" + surah.value));
      if (Number.isInteger(n) && n >= 0 && n < pages.length) savedPage = n;
    } catch (e) {
    }
    showPage(savedPage);
    paint();
  }
  function paint() {
    if (page.dataset.tilawaActive === "true") return;
    const heard = words(transcript.value), confirmedCount = active ? words(confirmedText).length : heard.length, ref = items.map((x) => x.word), state = new Array(ref.length).fill("pending");
    let pos = Math.max(0, items.findIndex((x) => x.verse >= practiceStartVerse)), matched = 0, uncertain = 0;
    for (let h = 0; h < heard.length; h++) {
      const word = heard[h];
      let found = -1;
      const end = Math.min(ref.length, pos + 12);
      for (let j = pos; j < end; j++) {
        if (!comparable(ref[j], word)) continue;
        const nextWord = heard[h + 1];
        if (nextWord && j + 1 < ref.length && comparable(ref[j + 1], nextWord)) {
          found = j;
          break;
        }
        if (found < 0) found = j;
      }
      if (found >= 0) {
        if (found > pos) {
          const nextHeard = heard[h + 1], nextRef = ref[found + 1];
          const confirmed = h + 1 < confirmedCount && nextHeard && comparable(nextRef, nextHeard);
          for (let j = pos; j < found; j++) {
            if (confirmed) {
              state[j] = "uncertain";
              uncertain++;
            }
          }
        }
        state[found] = h < confirmedCount ? "recognized" : "interim";
        pos = found + 1;
        if (h < confirmedCount) matched++;
      }
    }
    items.forEach((item, i) => {
      const nextClass = "practice-word " + (state[i] === "recognized" ? "is-recognized" : state[i] === "uncertain" ? "is-uncertain" : state[i] === "interim" ? "is-interim" : mode() === "hidden" ? "is-hidden" : "") + (item.verse === selectedVerse ? " is-selected-verse" : "");
      if (item.el.className !== nextClass) item.el.className = nextClass;
    });
    const practiceTotal = items.length - Math.max(0, items.findIndex((x) => x.verse >= practiceStartVerse));
    progress.textContent = t("progress", {n:matched,total:practiceTotal});
    const pct = practiceTotal ? Math.round(100 * matched / practiceTotal) : 0, meter = document.getElementById("practice-meter"), fill = document.getElementById("practice-meter-fill");
    meter.setAttribute("aria-valuenow", String(pct));
    fill.style.width = pct + "%";
    const feedback = document.getElementById("practice-live-feedback");
    feedback.textContent = uncertain ? t("classicProgress", {n:uncertain}) : matched ? t("progress", {n:matched,total:practiceTotal}) : t("waiting");
    const followed = pos - 1, tracked = matched && items[followed] ? items[followed] : items.find((x) => x.verse >= practiceStartVerse);
    const verse = tracked?.verse || practiceStartVerse;
    document.getElementById("practice-current-verse").textContent = t("verse", {n:verse,total:verses.length});
    if (active && follow.checked && tracked) {
      if (tracked.page !== currentPage) showPage(tracked.page);
      if (followed !== lastFollowed) {
        lastFollowed = followed;
        const rect = tracked.el.getBoundingClientRect(), viewTop = window.innerHeight * 0.22, viewBottom = window.innerHeight * 0.72;
        if (rect.top < viewTop || rect.bottom > viewBottom) tracked.el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    } else if (!active) lastFollowed = -1;
  }
  window.deenTilawaMemorize = (from, to, enabled) => {
    page.classList.toggle("tilawa-memory-active", !!enabled);
    page.querySelectorAll(".practice-word").forEach((el) => {
      el.classList.remove("is-tilawa-preview");
      const entry = items.find((x) => x.el === el);
      const hidden = !!enabled && entry && entry.verse >= from && entry.verse <= to;
      el.classList.toggle("tilawa-memory-hidden", hidden);
      if (hidden) el.setAttribute("aria-hidden", "true"); else el.removeAttribute("aria-hidden");
    });
    if (enabled) {
      const target = items.find((x) => x.verse === from);
      if (target) showPage(target.page);
    }
  };
  window.deenTilawaMemoryReveal = (verse, word) => {
    const verseItems = items.filter((x) => x.verse === verse);
    if (Number.isInteger(word) && word >= 1 && word <= verseItems.length) { verseItems[word - 1].el.classList.remove("tilawa-memory-hidden"); verseItems[word - 1].el.removeAttribute("aria-hidden"); }
  };
  window.deenTilawaMarkMistakes = (issues) => {
    for (const item of items) item.el.classList.remove("tilawa-error", "tilawa-omission");
    for (const issue of issues) {
      const loc = issue.location || issue.expected?.word || issue.expected || {};
      if (Number(loc.surah) !== Number(surah.value)) continue;
      const v = Number(loc.ayah), w = Number(loc.word);
      if (!Number.isInteger(v) || !Number.isInteger(w) || w < 1) continue;
      const item = items.filter((x) => x.verse === v)[w - 1];
      if (!item) continue;
      if (["wrong_word","added_word"].includes(issue.errorClass)) item.el.classList.add("tilawa-error");
      else if (["omitted_word","skipped_passage"].includes(issue.errorClass)) item.el.classList.add("tilawa-omission");
    }
  };
  window.deenTilawaPassage = () => ({surah:Number(loadedPracticeSurah), counts:verses.map((_,i)=>items.filter(x=>x.verse===i+1).length), verses:[...verses]});
  window.deenTilawaWordElement = (verse, word) => items.filter(x=>x.verse===verse)[word-1]?.el;
  window.deenTilawaNextHidden = () => { const item=items.find(x=>x.el.classList.contains('tilawa-memory-hidden') && x.page===currentPage); if(!item)return null; return {surah:Number(surah.value),ayah:item.verse,word:items.filter(x=>x.verse===item.verse).indexOf(item)+1}; };
  window.deenTilawaWordCount = (chapter, verse) => String(chapter) === surah.value ? items.filter((x) => x.verse === verse).length : 0;
  window.deenTilawaGoToVerse = (chapter, verse) => {
    if (String(chapter) !== surah.value || !verses.length) return false;
    const target = items.find((x) => x.verse === verse);
    if (!target) return false;
    if (target.page !== currentPage) showPage(target.page);
    document.getElementById("practice-current-verse").textContent = t("verse", {n:verse,total:verses.length});
    return true;
  };
  window.deenTilawaPreview = (event) => {
    if (!event || String(event.surah) !== surah.value || !verses.length) return false;
    const v = Number(event.ayah), total = Number(event.total_words), idx = Number(event.word_index);
    if (!Number.isInteger(v) || v < 1 || v > verses.length || !Number.isInteger(idx) || idx < 0 || !Number.isInteger(total) || total < 1 || idx >= total) return false;
    const verseItems = items.filter((x) => x.verse === v);
    if (!verseItems.length) return false;
    const count = Math.min(idx + 1, verseItems.length);
    const targetPage = verseItems[0].page;
    if (targetPage !== currentPage && document.getElementById("practice-auto-follow")?.checked) showPage(targetPage);
    page.querySelectorAll(".practice-word.is-tilawa-preview").forEach((el) => el.classList.remove("is-tilawa-preview"));
    if (verseItems[idx] && !verseItems[idx].el.classList.contains("tilawa-memory-hidden")) verseItems[idx].el.classList.add("is-tilawa-preview");
    document.getElementById("practice-live-feedback").textContent = t("position", {ayah:v,word:idx+1});
    document.getElementById("practice-current-verse").textContent = t("verse", {n:v,total:verses.length});
    return true;
  };
  window.deenTilawaClear = () => {
    page.querySelectorAll(".practice-word.is-tilawa-preview").forEach((el) => el.classList.remove("is-tilawa-preview"));
  };
  function saveDraft() {
    try {
      const value = confirmedText.trim();
      lastSavedFinal = value;
      const key = "deen-practice-draft-" + (loadedPracticeSurah || surah.value);
      if (value) localStorage.setItem(key, JSON.stringify({ start: practiceStartVerse, text: value }));
      else localStorage.removeItem(key);
    } catch (e) {
    }
  }
  function restoreDraft() {
    try {
      const raw = localStorage.getItem("deen-practice-draft-" + surah.value);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.text !== "string" || d.text.length > 5e4 || !Number.isInteger(d.start) || d.start < 1 || d.start > verses.length) return;
      practiceStartVerse = d.start;
      selectedVerse = d.start;
      finalText = d.text;
      confirmedText = d.text;
      transcript.value = d.text;
      paint();
      const savedVerse = items.find((x) => x.verse === d.start);
      if (savedVerse) {
        showPage(savedVerse.page);
        savedVerse.el.scrollIntoView({ block: "center" });
      }
      status.textContent = ({ "fr": "Brouillon de récitation retrouvé sur cet appareil, à partir du verset ", "en": "Recitation draft recovered on this device, starting at verse ", "tr": "Bu cihazda tilavet taslağı bulundu, başlangıç ayeti: ", "de": "Rezitationsentwurf auf diesem Gerät gefunden, ab Vers ", "ar": "تم العثور على مسودة التلاوة على هذا الجهاز، بدءًا من الآية " }[localStorage.getItem("deen-app-language")] || "Brouillon de récitation retrouvé sur cet appareil, à partir du verset ") + d.start + ". Tu peux reprendre ou recommencer.";
    } catch (e) {
    }
  }
  function halt() {
    if (paintFrame) {
      cancelAnimationFrame(paintFrame);
      paintFrame = 0;
    }
    requestedStop = true;
    if (active) {
      finalText = (finalText + " " + sessionFinal).trim();
      confirmedText = finalText;
      transcript.value = finalText;
    }
    active = false;
    voiceGeneration++;
    start.disabled = !Recognition || !verses.length;
    stop.disabled = true;
    try {
      recognition?.stop();
    } catch (e) {
    }
    saveDraft();
    paint();
  }
  function readPracticeCache(n) {
    try {
      const raw = localStorage.getItem("deen-practice-surah-" + n);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return Array.isArray(data.verses) && data.verses.length && data.verses.every((v) => typeof v === "string") && Array.isArray(data.pages) && data.pages.length === data.verses.length ? data : null;
    } catch (e) {
      return null;
    }
  }
  function savePracticeCache(n, data) {
    try {
      const key = "deen-practice-surah-" + n;
      const value = JSON.stringify(data);
      if (value.length > 19e4) return;
      localStorage.setItem(key, value);
      let recent = JSON.parse(localStorage.getItem("deen-practice-cache-list") || "[]");
      if (!Array.isArray(recent)) recent = [];
      recent = [String(n), ...recent.filter((x) => x !== String(n))];
      while (recent.length > 5) {
        localStorage.removeItem("deen-practice-surah-" + recent.pop());
      }
      localStorage.setItem("deen-practice-cache-list", JSON.stringify(recent));
    } catch (e) {
    }
  }
  async function load() {
    const my = ++token;
    document.dispatchEvent(new Event("deen-practice-loading"));
    voiceGeneration++;
    halt();
    loadedPracticeSurah = surah.value;
    start.disabled = true;
    verses = [];
    versePageNumbers = [];
    items = [];
    transcript.value = "";
    finalText = "";
    confirmedText = "";
    sessionFinal = "";
    results.replaceChildren();
    page.replaceChildren();
    progress.textContent = { "fr": "Chargement…", "en": "Loading…", "tr": "Yükleniyor…", "de": "Wird geladen…", "ar": "جارٍ التحميل…" }[localStorage.getItem("deen-app-language")] || "Chargement…";
    status.textContent = { "fr": "Chargement de la sourate…", "en": "Loading surah…", "tr": "Sure yükleniyor…", "de": "Sure wird geladen…", "ar": "جارٍ تحميل السورة…" }[localStorage.getItem("deen-app-language")] || "Chargement de la sourate…";
    const selected = surah.value;
    try {
      const response = await fetch("https://api.alquran.cloud/v1/surah/" + encodeURIComponent(selected) + "/ar.alafasy");
      if (!response.ok) throw Error("réseau");
      const data = await response.json();
      if (my !== token) return;
      if (data.code !== 200 || !Array.isArray(data.data?.ayahs) || !data.data.ayahs.length) throw Error("données");
      verses = data.data.ayahs.map((v,i) => normalizeVerseText(v.text,Number(selected),i+1));
      document.getElementById("practice-jump-verse").max = String(verses.length);
      versePageNumbers = data.data.ayahs.map((v) => Number(v.page));
      savePracticeCache(selected, { verses, pages: versePageNumbers });
      render();
      start.disabled = !Recognition;
      status.textContent = t("loaded", {n:verses.length});
      restoreDraft();
      document.dispatchEvent(new Event("deen-practice-ready"));
    } catch (e) {
      if (my !== token) return;
      const cached = readPracticeCache(selected);
      if (cached) {
        verses = cached.verses.map((text,i) => normalizeVerseText(text,Number(selected),i+1));
        document.getElementById("practice-jump-verse").max = String(verses.length);
        versePageNumbers = cached.pages;
        render();
        start.disabled = !Recognition;
        status.textContent = ({ "fr": "Connexion indisponible : texte déjà consulté chargé depuis cet appareil (", "en": "Connection unavailable: previously viewed text loaded from this device (", "tr": "Bağlantı yok: daha önce görüntülenen metin cihazdan yüklendi (", "de": "Keine Verbindung: bereits gelesener Text vom Gerät geladen (", "ar": "الاتصال غير متاح: تم تحميل النص السابق من الجهاز (" }[localStorage.getItem("deen-app-language")] || "Connexion indisponible : texte déjà consulté chargé depuis cet appareil (") + verses.length + " versets). Le microphone peut nécessiter Internet.";
        restoreDraft();
      document.dispatchEvent(new Event("deen-practice-ready"));
      } else {
        status.textContent = { "fr": "Impossible de charger cette sourate. Vérifie ta connexion : aucune copie locale disponible.", "en": "Unable to load this surah. Check your connection: no local copy is available.", "tr": "Sure yüklenemedi. Bağlantını kontrol et: yerel kopya yok.", "de": "Sure konnte nicht geladen werden. Prüfe die Verbindung: keine lokale Kopie verfügbar.", "ar": "تعذر تحميل السورة. تحقق من الاتصال: لا توجد نسخة محلية." }[localStorage.getItem("deen-app-language")] || "Impossible de charger cette sourate. Vérifie ta connexion : aucune copie locale disponible.";
        progress.textContent = "Indisponible";
        start.disabled = true;
      }
    }
  }
  function populatePracticeCatalogue(list) {
    if (!Array.isArray(list) || list.length !== 114) return false;
    let previous = surah.value || "112";
    try {
      const stored = localStorage.getItem("deen-practice-selected-surah");
      if (/^(?:[1-9]|[1-9][0-9]|1(?:0[0-9]|1[0-4]))$/.test(stored || "")) previous = stored;
    } catch (e) {
    }
    surah.replaceChildren();
    list.forEach((entry, i) => {
      const o = document.createElement("option");
      o.value = String(i + 1);
      o.textContent = i + 1 + " — " + (entry.englishName || "Sourate " + (i + 1)) + (entry.name ? " · " + entry.name : "");
      surah.append(o);
    });
    surah.value = previous;
    if (!surah.value) surah.value = "112";
    return true;
  }
  async function init() {
    let saved = null;
    let lastSurah = "112";
    try {
      saved = JSON.parse(localStorage.getItem("deen-practice-catalogue") || "null");
      const candidate = localStorage.getItem("deen-practice-selected-surah");
      if (/^(?:[1-9]|[1-9][0-9]|1(?:0[0-9]|1[0-4]))$/.test(candidate || "")) lastSurah = candidate;
    } catch (e) {
    }
    if (!populatePracticeCatalogue(saved)) {
      populatePracticeCatalogue(Array.from({ length: 114 }, (_, i) => ({ englishName: i === 0 ? "Al-Fatiha" : i === 111 ? "Al-Ikhlas" : i === 113 ? "An-Nas" : "Sourate " + (i + 1) })));
    }
    surah.value = lastSurah;
    await load();
    try {
      const response = await fetch("https://api.alquran.cloud/v1/meta");
      if (!response.ok) throw Error("catalogue");
      const json = await response.json();
      const refs = json.data?.surahs?.references;
      if (!Array.isArray(refs) || refs.length !== 114 || !refs.every((x, i) => x.number === i + 1)) throw Error("catalogue");
      const catalogue = refs.map((x) => ({ englishName: x.englishName, name: x.name }));
      populatePracticeCatalogue(catalogue);
      try {
        localStorage.setItem("deen-practice-catalogue", JSON.stringify(catalogue));
      } catch (e) {
      }
    } catch (e) {
    }
  }
  document.getElementById("practice-return-reading").onclick = () => {
    follow.checked = true;
    follow.onchange();
    const highlighted = items.filter((x) => x.el.classList.contains("is-recognized"));
    const target = highlighted.length ? highlighted[highlighted.length - 1] : items.find((x) => x.verse >= practiceStartVerse);
    if (target) {
      showPage(target.page);
      target.el.scrollIntoView({ block: "center", behavior: "smooth" });
      status.textContent = { "fr": "Retour au passage de récitation. Le suivi automatique est activé.", "en": "Returned to the recitation passage. Automatic tracking is enabled.", "tr": "Tilavet bölümüne dönüldü. Otomatik takip etkin.", "de": "Zur Rezitationsstelle zurückgekehrt. Automatische Verfolgung ist aktiv.", "ar": "تم الرجوع إلى موضع التلاوة. المتابعة التلقائية مفعلة." }[localStorage.getItem("deen-app-language")] || "Retour au passage de récitation. Le suivi automatique est activé.";
    }
  };
  document.getElementById("practice-check").onclick = () => {
    const secure = window.isSecureContext, api = !!Recognition, online = navigator.onLine, storage = (() => {
      try {
        const k = "deen-practice-storage-test";
        localStorage.setItem(k, "1");
        const ok = localStorage.getItem(k) === "1";
        localStorage.removeItem(k);
        return ok;
      } catch (e) {
        return false;
      }
    })();
    const report = document.getElementById("practice-check-report");
    report.textContent = ({ "fr": "Contexte sécurisé : ", "en": "Secure context: ", "tr": "Güvenli bağlam: ", "de": "Sicherer Kontext: ", "ar": "سياق آمن: " }[localStorage.getItem("deen-app-language")] || "Contexte sécurisé : ") + (secure ? "oui" : "non") + " · Reconnaissance vocale : " + (api ? "disponible" : "indisponible") + " · Connexion : " + (online ? "active" : "hors ligne") + " · Sauvegarde locale : " + (storage ? "disponible" : "indisponible") + ". " + (!api ? "Essaie Chrome sur Android. " : !secure ? "Ouvre la page en HTTPS. " : "Tu peux lancer un essai de récitation. ") + "Ce contrôle ne teste pas la qualité de reconnaissance ni les permissions du microphone.";
  };
  const jumpInput = document.getElementById("practice-jump-verse");
  const jump = () => {
    const v = Number(jumpInput.value);
    if (!Number.isInteger(v) || v < 1 || v > verses.length) {
      status.textContent = ({ "fr": "Choisis un numéro de verset entre 1 et ", "en": "Choose a verse number between 1 and ", "tr": "1 ile şu sayı arasında bir ayet seç: ", "de": "Wähle eine Versnummer zwischen 1 und ", "ar": "اختر رقم آية بين 1 و" }[localStorage.getItem("deen-app-language")] || "Choisis un numéro de verset entre 1 et ") + verses.length + ".";
      return;
    }
    const match = items.find((x) => x.verse === v);
    if (!match) return;
    follow.checked = false;
    follow.onchange();
    selectedVerse = v;
    practiceStartVerse = v;
    transcript.value = "";
    finalText = "";
    confirmedText = "";
    sessionFinal = "";
    voiceGeneration++;
    halt();
    results.replaceChildren();
    saveDraft();
    paint();
    showPage(match.page);
    match.el.scrollIntoView({ block: "center", behavior: "smooth" });
    document.getElementById("practice-current-verse").textContent = t("verse", {n:v,total:verses.length});
    status.textContent = ({ "fr": "Entraînement prêt à partir du verset ", "en": "Practice ready starting at verse ", "tr": "Alıştırma şu ayetten itibaren hazır: ", "de": "Übung bereit ab Vers ", "ar": "التدريب جاهز بدءًا من الآية " }[localStorage.getItem("deen-app-language")] || "Entraînement prêt à partir du verset ") + v + ". Appuie sur Commencer pour réciter depuis ce passage.";
  };
  document.getElementById("practice-jump-button").onclick = jump;
  jumpInput.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      jump();
    }
  };
  for (const id of ["practice-prev-page", "practice-prev-page-bottom"]) document.getElementById(id).onclick = () => {
    follow.checked = false;
    follow.onchange();
    showPage(currentPage - 1);
  };
  for (const id of ["practice-next-page", "practice-next-page-bottom"]) document.getElementById(id).onclick = () => {
    follow.checked = false;
    follow.onchange();
    showPage(currentPage + 1);
  };
  follow.onchange = () => {
    try {
      localStorage.setItem("deen-practice-auto-follow", String(follow.checked));
    } catch (e) {
    }
    if (follow.checked) {
      const confirmed = words(transcript.value);
      if (confirmed.length) {
        const last = items.findLastIndex?.((x) => x.el.classList.contains("is-recognized")) ?? -1;
        if (last >= 0) showPage(items[last].page);
      }
    }
  };
  try {
    follow.checked = localStorage.getItem("deen-practice-auto-follow") !== "false";
  } catch (e) {
  }
  fontSlider.oninput = () => {
    page.style.fontSize = fontSlider.value + "px";
    fontValue.textContent = fontSlider.value + " px";
    try {
      localStorage.setItem("deen-practice-font-size", fontSlider.value);
    } catch (e) {
    }
  };
  try {
    const savedSize = Number(localStorage.getItem("deen-practice-font-size"));
    if (savedSize >= 24 && savedSize <= 52) fontSlider.value = String(savedSize);
  } catch (e) {
  }
  fontSlider.oninput();
  surah.onchange = () => {
    detectionLocked = false;
    try {
      localStorage.setItem("deen-practice-selected-surah", surah.value);
    } catch (e) {
    }
    load();
  };
  root.querySelectorAll('input[name="practice-mode"]').forEach((r) => r.onchange = () => {
    try {
      localStorage.setItem("deen-practice-mode", mode());
    } catch (e) {
    }
    paint();
  });
  try {
    const saved = localStorage.getItem("deen-practice-mode");
    if (saved === "hidden") root.querySelector('input[value="hidden"][name="practice-mode"]').checked = true;
  } catch (e) {
  }
  if (!Recognition) {
    start.disabled = true;
    status.textContent = t("classicUnavailable");
  }
  start.onclick = () => {
    if (!Recognition || !verses.length) return;
    if (autoDetect.checked && !surahIndex && !indexLoading) prepareDetection().catch(() => {
      status.textContent = { "fr": "Index coranique indisponible : la récitation manuelle reste possible.", "en": "Quran index unavailable: manual recitation is still possible.", "tr": "Kur’an dizini kullanılamıyor: elle tilavet hâlâ mümkün.", "de": "Koranindex nicht verfügbar: manuelle Rezitation bleibt möglich.", "ar": "فهرس القرآن غير متاح: لا تزال التلاوة اليدوية ممكنة." }[localStorage.getItem("deen-app-language")] || "Index coranique indisponible : la récitation manuelle reste possible.";
    });
    try {
      requestedStop = false;
      finalText = confirmedText.trim();
      sessionFinal = "";
      results.replaceChildren();
      paint();
      recognition = new Recognition();
      const voiceSession = ++voiceGeneration;
      recognition.lang = "ar-SA";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      const chooseAlternative = (result) => {
        if (result.length < 2 || !items.length) return result[0].transcript;
        const reference = items.map((x) => x.word), heard = words(confirmedText), tail = heard.slice(-10);
        let startAt = Math.max(0, items.findIndex((x) => x.verse >= practiceStartVerse));
        if (tail.length) {
          for (let k = startAt; k < reference.length; k++) {
            if (comparable(reference[k], tail[tail.length - 1])) {
              startAt = k + 1;
              break;
            }
          }
        }
        const candidates = Array.from(result).map((option) => {
          const candidate = words(option.transcript);
          let score = 0, at = startAt;
          for (const word of candidate) {
            let found = -1;
            for (let j = at; j < Math.min(reference.length, at + 14); j++) if (comparable(word, reference[j])) {
              found = j;
              break;
            }
            if (found >= 0) {
              score += 3 - Math.min(2, found - at);
              at = found + 1;
            }
          }
          return { text: option.transcript, score };
        });
        candidates.sort((x, y) => y.score - x.score);
        return candidates[0].score > 0 ? candidates[0].text : result[0].transcript;
      };
      recognition.onresult = (e) => {
        if (voiceSession !== voiceGeneration) return;
        let interim = "";
        let completed = "";
        for (let i = 0; i < e.results.length; i++) {
          const part = chooseAlternative(e.results[i]);
          if (e.results[i].isFinal) completed += " " + part;
          else interim += " " + part;
        }
        sessionFinal = completed.trim();
        confirmedText = (finalText + " " + sessionFinal).trim();
        if (autoDetect.checked && !detecting && !detectionLocked && sessionFinal && surahIndex) {
          const found = identifySurah(confirmedText);
          if (found && String(found.number) === surah.value && found.verse !== practiceStartVerse) {
            detectionLocked = true;
            practiceStartVerse = found.verse;
            selectedVerse = found.verse;
            const at = items.findIndex((x) => x.verse === found.verse);
            if (at >= 0) showPage(items[at].page);
            document.getElementById("practice-jump-verse").value = String(found.verse);
            status.textContent = "Passage reconnu : verset " + found.verse + ". Le suivi continue sans couper le microphone.";
            paint();
          } else if (found && String(found.number) !== surah.value) {
            detecting = true;
            detectionLocked = true;
            const heardBeforeSwitch = confirmedText;
            status.textContent = "Sourate " + found.number + ", verset " + found.verse + " reconnu : chargement…";
            surah.value = String(found.number);
            try {
              localStorage.setItem("deen-practice-selected-surah", surah.value);
            } catch (e2) {
            }
            load().then(() => {
              if (!verses.length) {
                detecting = false;
                return;
              }
              practiceStartVerse = found.verse;
              selectedVerse = found.verse;
              const idx = items.findIndex((x) => x.verse === found.verse);
              if (idx >= 0) showPage(items[idx].page);
              confirmedText = heardBeforeSwitch;
              finalText = heardBeforeSwitch;
              transcript.value = heardBeforeSwitch;
              saveDraft();
              paint();
              detecting = false;
              status.textContent = "Sourate " + found.number + ", verset " + found.verse + " : reprise automatique du microphone…";
              if (!document.hidden && Recognition && !start.disabled) {
                start.click();
                if (!active) status.textContent = { "fr": "Sourate détectée. Appuie sur Commencer pour autoriser la reprise du microphone.", "en": "Surah detected. Tap Start to allow the microphone to resume.", "tr": "Sure algılandı. Mikrofonu yeniden etkinleştirmek için Başlat’a dokun.", "de": "Sure erkannt. Tippe auf Start, um das Mikrofon erneut zu aktivieren.", "ar": "تم التعرف على السورة. اضغط على بدء للسماح بإعادة تشغيل الميكروفون." }[localStorage.getItem("deen-app-language")] || "Sourate détectée. Appuie sur Commencer pour autoriser la reprise du microphone.";
              } else status.textContent = { "fr": "Sourate détectée. Appuie sur Commencer pour poursuivre la récitation.", "en": "Surah detected. Tap Start to continue reciting.", "tr": "Sure algılandı. Tilavete devam etmek için Başlat’a dokun.", "de": "Sure erkannt. Tippe auf Start, um weiter zu rezitieren.", "ar": "تم التعرف على السورة. اضغط على بدء لمواصلة التلاوة." }[localStorage.getItem("deen-app-language")] || "Sourate détectée. Appuie sur Commencer pour poursuivre la récitation.";
            }).catch(() => {
              detecting = false;
            });
            return;
          }
        }
        transcript.value = (confirmedText + " " + interim).trim();
        if (confirmedText !== lastSavedFinal) {
          lastSavedFinal = confirmedText;
          saveDraft();
        }
        if (!paintFrame) paintFrame = requestAnimationFrame(() => {
          paintFrame = 0;
          paint();
        });
      };
      recognition.onerror = (e) => {
        if (voiceSession !== voiceGeneration) return;
        status.textContent = "Microphone : " + e.error + ". Vérifie les autorisations ou relance la dictée.";
        if (["not-allowed", "service-not-allowed", "audio-capture"].includes(e.error)) requestedStop = true;
      };
      recognition.onend = () => {
        if (recognition !== thisRecognition || voiceSession !== voiceGeneration) return;
        finalText = (finalText + " " + sessionFinal).trim();
        confirmedText = finalText;
        transcript.value = finalText;
        active = false;
        saveDraft();
        paint();
        start.disabled = !Recognition || !verses.length;
        stop.disabled = true;
        if (!requestedStop) status.textContent = "Le navigateur a interrompu la reconnaissance. Tu peux relancer le microphone.";
        else status.textContent = { "fr": "Récitation terminée. Ouvre le bilan pour comparer.", "en": "Recitation finished. Open the summary to compare.", "tr": "Tilavet tamamlandı. Karşılaştırmak için özeti aç.", "de": "Rezitation beendet. Öffne die Übersicht zum Vergleich.", "ar": "انتهت التلاوة. افتح الملخص للمقارنة." }[localStorage.getItem("deen-app-language")] || "Récitation terminée. Ouvre le bilan pour comparer.";
      };
      const thisRecognition = recognition;
      recognition.start();
      active = true;
      start.disabled = true;
      stop.disabled = false;
      status.textContent = { "fr": "Microphone actif : récite en continu, à ton rythme.", "en": "Microphone active: recite at your own pace.", "tr": "Mikrofon etkin: kendi hızında oku.", "de": "Mikrofon aktiv: rezitiere in deinem Tempo.", "ar": "الميكروفون نشط: اقرأ على وتيرتك." }[localStorage.getItem("deen-app-language")] || "Microphone actif : récite en continu, à ton rythme.";
    } catch (e) {
      halt();
      status.textContent = { "fr": "Impossible d’activer le microphone.", "en": "Unable to activate the microphone.", "tr": "Mikrofon etkinleştirilemedi.", "de": "Mikrofon konnte nicht aktiviert werden.", "ar": "تعذر تشغيل الميكروفون." }[localStorage.getItem("deen-app-language")] || "Impossible d’activer le microphone.";
    }
  };
  stop.onclick = () => {
    halt();
    status.textContent = { "fr": "Récitation arrêtée. Ouvre le bilan pour comparer.", "en": "Recitation stopped. Open the summary to compare.", "tr": "Tilavet durduruldu. Karşılaştırmak için özeti aç.", "de": "Rezitation gestoppt. Öffne die Übersicht zum Vergleich.", "ar": "توقفت التلاوة. افتح الملخص للمقارنة." }[localStorage.getItem("deen-app-language")] || "Récitation arrêtée. Ouvre le bilan pour comparer.";
  };
  reset.onclick = () => {
    detectionLocked = false;
    voiceGeneration++;
    halt();
    practiceStartVerse = 1;
    selectedVerse = 0;
    transcript.value = "";
    finalText = "";
    confirmedText = "";
    sessionFinal = "";
    results.replaceChildren();
    saveDraft();
    paint();
    status.textContent = { "fr": "Prêt pour une nouvelle récitation.", "en": "Ready for a new recitation.", "tr": "Yeni tilavete hazır.", "de": "Bereit für eine neue Rezitation.", "ar": "جاهز لتلاوة جديدة." }[localStorage.getItem("deen-app-language")] || "Prêt pour une nouvelle récitation.";
  };
  transcript.oninput = () => {
    confirmedText = transcript.value;
    finalText = confirmedText;
    sessionFinal = "";
    saveDraft();
    paint();
  };
  document.getElementById("practice-compare").onclick = () => {
    results.replaceChildren();
    const expected = items.filter((x) => x.verse >= practiceStartVerse).map((x) => x.word), heard = words(transcript.value);
    if (!expected.length || !heard.length) {
      results.textContent = { "fr": "Charge une sourate et récite ou saisis le texte.", "en": "Load a surah and recite or enter the text.", "tr": "Bir sure yükle ve oku veya metni gir.", "de": "Lade eine Sure und rezitiere oder gib den Text ein.", "ar": "حمّل سورة واتلها أو أدخل النص." }[localStorage.getItem("deen-app-language")] || "Charge une sourate et récite ou saisis le texte.";
      return;
    }
    if (expected.length * heard.length > 12e4) {
      results.textContent = { "fr": "Sourate trop longue pour une comparaison détaillée dans cette version.", "en": "Surah too long for detailed comparison in this version.", "tr": "Sure bu sürümde ayrıntılı karşılaştırma için çok uzun.", "de": "Sure zu lang für einen detaillierten Vergleich in dieser Version.", "ar": "السورة طويلة جدًا للمقارنة التفصيلية في هذا الإصدار." }[localStorage.getItem("deen-app-language")] || "Sourate trop longue pour une comparaison détaillée dans cette version.";
      return;
    }
    let prev = Array.from({ length: heard.length + 1 }, (_, i) => i);
    for (let i = 1; i <= expected.length; i++) {
      const next = [i];
      for (let j = 1; j <= heard.length; j++) next[j] = expected[i - 1] === heard[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], next[j - 1]);
      prev = next;
    }
    const p = document.createElement("p");
    p.textContent = t("compare", {n:prev[heard.length]});
    results.append(p);
  };
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.tab !== "self-training" && active) halt();
  }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && active) {
      halt();
      status.textContent = { "fr": "Microphone arrêté : application passée en arrière-plan. La transcription confirmée est conservée.", "en": "Microphone stopped: app moved to background. Confirmed transcription is retained.", "tr": "Mikrofon durduruldu: uygulama arka plana geçti. Onaylanan metin korundu.", "de": "Mikrofon gestoppt: App im Hintergrund. Bestätigte Transkription bleibt erhalten.", "ar": "توقف الميكروفون: انتقل التطبيق إلى الخلفية. تم الاحتفاظ بالنص المؤكد." }[localStorage.getItem("deen-app-language")] || "Microphone arrêté : application passée en arrière-plan. La transcription confirmée est conservée.";
    }
  });
  window.addEventListener("pagehide", () => {
    if (active) halt();
  });
  document.querySelectorAll('[data-tab="self-training"]').forEach((b) => b.addEventListener("click", () => {
    if (!verses.length) init();
  }));
  init();
})();
