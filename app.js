// Korean practice app. Korean content: data/content.js; everything in the learner's language: data/lang-<code>.js
(async () => {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const qs = new URLSearchParams(location.search);
  const demo = qs.has("demo");
  // the Android app adds window.HanAmApp; ?demo&app fakes it for design screenshots
  const NATIVE = window.HanAmApp || (demo && qs.has("app") ? { fake: true, settings: () => '{"remind":true,"time":"20:00","cell":false,"update":"wifi","version":"1.3"}' } : null);
  const mem = { done: [1, 2, 3, 4, 5, 258, 25, 26], fav: [2, 27] }; // ?demo (design screenshots) keeps progress here instead of localStorage
  const ls = {
    get(k) { if (demo) return null; try { return localStorage.getItem("hanam." + k); } catch { return null; } },
    set(k, v) { if (!demo) try { localStorage.setItem("hanam." + k, v); } catch {} },
    del(k) { if (!demo) try { localStorage.removeItem("hanam." + k); } catch {} },
  };
  const store = {
    get(k) { if (demo) return [...(mem[k] || [])]; try { return JSON.parse(ls.get(k)) || []; } catch { return []; } },
    set(k, v) { if (demo) mem[k] = v; else ls.set(k, JSON.stringify(v)); },
    toggle(k, id) { const a = store.get(k); const i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); store.set(k, a); return i < 0; },
  };

  /* ---------- language: the chosen one, else the phone's, else English ---------- */
  const C = window.CONTENT; // C.langs: for each language the size of its file and the words of the first screen, which comes before that file
  // First steps: twelve sentences in three groups. Five of them are in no topic and come apart from the others, which go by topic
  const FIRST = C.first || { groups: [], sentences: [] }, FS_ALL = FIRST.groups.flatMap(g => g.s);
  const TOPICS = C.sentences, SENTS = [...TOPICS, ...FIRST.sentences], sent = id => SENTS.find(s => s.id === id);
  const LANGS = [...document.querySelectorAll("link[data-lang]")].map(l => ({ code: l.dataset.lang, name: l.title, src: l.getAttribute("href") }));
  const EN = LANGS.find(l => l.code === "en");
  const here = () => location.hash.length > 1 ? location.hash : "#/"; // the page's address, home when there is none
  const pickLang = () => {
    for (const w of [qs.get("lang"), ls.get("lang"), ...(navigator.languages || [navigator.language || "en"])]) {
      const f = w && LANGS.find(l => l.code === w || l.code === w.split("-")[0]); if (f) return f;
    }
    return EN;
  };
  // learners from before there was a choice of language used the Vietnamese edition: they keep it
  if (!ls.get("lang") && (ls.get("done") || ls.get("fav"))) ls.set("lang", "vi");
  const lang = pickLang();
  // a new person chooses the language before anything else; a link that names one, or leads straight to a page, takes that one or the phone's
  const asks = !demo && !!C.langs && !ls.get("lang") && !qs.get("lang") && here() === "#/";
  if (!asks && !ls.get("lang")) ls.set("lang", lang.code); // from now on a practice record no longer means "from before"
  // the app from 1.6 on carries English only and downloads another language when asked to (langs, getLang); on the web and in older apps all are at hand
  const FETCHES = !!(NATIVE && NATIVE.getLang);
  const onPhone = l => { if (!FETCHES) return true; try { return JSON.parse(NATIVE.langs()).includes(l.code); } catch { return l === EN; } };
  const asked = {}; // code -> what waits for the app's answer (hanamNative)
  const fetchLang = l => new Promise((res, rej) => { asked[l.code] = ok => { delete asked[l.code]; ok ? res() : rej(new Error("not downloaded: " + l.code)); }; NATIVE.getLang(l.code); });
  // a language file sets window.LANG; each is loaded once, so switching back and forth stays in the page
  const langs = {};
  const loadLang = l => langs[l.code] ? Promise.resolve(langs[l.code]) : new Promise((res, rej) => {
    const t = document.createElement("script"); t.src = l.src; t.onerror = () => { t.remove(); rej(new Error("not loaded: " + l.code)); };
    t.onload = () => { const L = window.LANG; L && L.code === l.code ? res(langs[l.code] = L) : t.onerror(); }; // anything else that came in its place is no language
    document.head.append(t);
  });
  // a language comes by itself, so its file can be older or newer than the content and this code: English stands in for what it lacks
  const lacks = L => [["s", SENTS], ["pairs", C.pairs], ["w", C.pairs.flatMap(p => p.sets.flat())], ["groups", C.groups], ["cats", C.cats]].some(([k, l]) => l.some(x => !(L[k] || {})[x.id]));
  async function ready(l) { // the language, downloaded first when the app does not have it, and English beside it where it is needed
    if (!langs[l.code] && !onPhone(l)) await fetchLang(l);
    const en = FETCHES && l !== EN ? loadLang(EN).catch(() => {}) : null, L = await loadLang(l);
    if (l !== EN) await (en || (lacks(L) && loadLang(EN).catch(() => {})));
    return L;
  }
  let T, BRAND; // the language in use, and the app's name in it
  const word = (part, id) => (T[part] || {})[id] || ((langs.en || {})[part] || {})[id];
  const t_ = (k, v = {}) => (word("ui", k) || k).replace(/\{(\w+)\}/g, (m, n) => n in v ? v[n] : n === "brand" ? BRAND : m);
  // what is shown with a sentence; the native reading exists only where it was checked by hand
  const show = {};
  function useLang(L) { // everything in the learner's language: the page's strings, and the translations on the Korean content
    T = L; BRAND = T.ui.brand;
    document.documentElement.lang = T.code;
    document.title = `${BRAND} · ${t_("doc_title")}`;
    // sit: the situation a sentence is said in; act: the one thing to do when saying it; judge: the question about it after comparing; nl: the letters new in it (only some sentences have them)
    for (const x of SENTS) { const [tr = "", tip = "", read = ""] = word("s", x.id) || []; Object.assign(x, { tr, tip, read }); for (const k of ["sit", "act", "judge", "nl"]) x[k] = word(k, x.id) || ""; }
    for (const p of C.pairs) { [p.tr = p.ko, p.tip = ""] = word("pairs", p.id) || []; for (const w of p.sets.flat()) { const [tr = "", , read = ""] = word("w", w.id) || []; w.tr = tr; w.read = read; } }
    for (const g of C.groups) g.tr = word("groups", g.id) || g.ko;
    for (const c of C.cats) c.tr = (word("cats", c.id) || c.ko).replace(/ · /g, "\u00a0· "); // a line never starts with the dot
    Object.assign(show, { tr: ls.get("show.tr") !== "0", rom: ls.get("show.rom") ? ls.get("show.rom") === "1" : !T.read, read: T.read && ls.get("show.read") !== "0" });
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const parts = t => t.includes("·") ? t.replace(/ /g, "\u00a0").replace(/·\u00a0/g, "· ") : t; // a name with dots breaks after a dot, not inside a part
  const byCat = id => TOPICS.filter(s => s.cat === id);
  const at = s => s.cat ? `#/c/${s.cat}/${s.id}` : `#/free/${s.id}`; // a sentence's page: in its topic, or among First steps when it has none
  const fmt = t => { t = isFinite(t) ? t : 0; return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`; };
  const fmtD = t => fmt(t > 0 ? Math.max(1, Math.round(t)) : 0); // a whole length, rounded
  // for search: no Vietnamese marks, and no dots between syllables, so a romanization copied as a·ni·yo finds aniyo
  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[·‧・]/g, "").toLowerCase().normalize("NFC");
  const AV = "49610840"; // version of the audio folder, filled in by .githooks/stamp.js
  const src = (id, speed) => typeof id === "string" ? `audio/w/${id}_${speed}.mp3?v=${AV}` : `audio/${String(id).padStart(3, "0")}_${speed}.mp3?v=${AV}`;
  const pid = v => /^\d+$/.test(v) ? +v : v; // ids in the page: numbers for sentences, w001 for words
  // the recording an item plays: its own id, unless it names another (an item learned under one id can use a sound recorded for another)
  const aud = x => x.audio || x.id;
  const PAIRS = C.pairs;
  const wordsOf = p => p.sets.flat();
  const glyph = t => esc(t).replace(/^받침 /, "<small>받침</small>");
  const matches = q => s => [s.ko, s.sound, s.rom, s.read, s.tr].some(t => norm(t).includes(q));
  // every way to reach the maker, all under the name JongJong; the most used apps come first, Zalo first for Vietnamese
  const CHANNELS = {
    messenger: { app: "Messenger", url: "https://m.me/61597683183762" },
    instagram: { app: "Instagram", url: "https://ig.me/m/ask.jongjong" },
    telegram: { app: "Telegram", url: "https://t.me/ask_jongjong" },
    line: { app: "LINE", url: "https://line.me/ti/p/~ask.jongjong" },
    kakao: { get app() { return t_("kakao"); }, url: "https://open.kakao.com/o/sGqDDP1i" },
    zalo: { app: "Zalo", url: "https://zaloapp.com/qr/p/i4j8rt47stfp?src=qr" },
    email: { get app() { return t_("email"); }, url: "mailto:ask.jongjong@gmail.com" },
  };
  const ORDER = { en: "messenger instagram telegram line kakao zalo email", vi: "zalo messenger instagram telegram kakao line email" };
  const feedback = () => (ORDER[T.code] || ORDER.en).split(" ").map(k => Object.assign({ k }, CHANNELS[k]));
  const STORE_URL = ""; // the Play store page: the Share button in settings shows once this is set
  const DONATE_URL = "https://buymeacoffee.com/haneum"; // the donation page: the Support button in settings shows once this is set
  const UPDATES = ["wifi", "cell", "off"]; // how the app (1.2 and later) fetches new content

  const setShow = (k, on) => { show[k] = on; ls.set("show." + k, on ? "1" : "0"); };

  /* ---------- practice record: which sentences on which day ---------- */
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const log = {
    get() { if (demo) return { [day()]: [4, 3, 2], [day(new Date(Date.now() - 864e5))]: [1, 25] }; try { return JSON.parse(ls.get("log")) || {}; } catch { return {}; } },
    put(id, on) { const l = log.get(), k = day(), a = (l[k] || []).filter(x => x !== id); if (on) a.push(id); if (a.length) l[k] = a; else delete l[k]; ls.set("log", JSON.stringify(l)); },
  };
  const sentOnly = a => (a || []).filter(x => typeof x === "number"); // the daily count is sentences; words of the tricky sounds are not
  function setDone(id, on) { const a = store.get("done").filter(x => x !== id); if (on) a.push(id); store.set("done", a); log.put(id, on); rev = null; }
  const countDone = list => { const d = new Set(store.get("done")); return list.filter(s => d.has(s.id)).length; };
  function again(id, on) { const l = store.get("again").filter(x => x !== id); if (on) l.push(id); store.set("again", l); rev = null; } // kept for review
  // after comparing, the learner judges: "same" marks it practised, "not yet" keeps it for review, first
  function judge(id, ok) { again(id, !ok); if (ok) markDone(id); }
  // the fifth sentence of the day is the goal: true once a day
  function goalNow(id) {
    if (typeof id !== "number" || sentOnly(log.get()[day()]).length !== GOAL || ls.get("goalday") === day()) return false;
    ls.set("goalday", day()); return true;
  }
  function markDone(id) { setDone(id, true); if (goalNow(id)) goalSheet(id); }

  /* ---------- pieces ---------- */
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const gear = () => { // eight teeth round a ring
    let d = "";
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, p = (r, b) => `${(12 + r * Math.cos(b)).toFixed(2)} ${(12 + r * Math.sin(b)).toFixed(2)}`; d += `${i ? "L" : "M"}${p(7.2, a - .27)}L${p(9.6, a - .18)}L${p(9.6, a + .18)}L${p(7.2, a + .27)}`; }
    return svg(`<circle cx="12" cy="12" r="3"/><path d="${d}z"/>`);
  };
  const I = {
    search: svg(`<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>`),
    mark: svg(`<path d="M6 3.8h12v16.4l-6-4.6-6 4.6z"/>`),
    play: svg(`<path d="M8 5.5v13l11-6.5z"/>`),
    pause: svg(`<rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/>`),
    loop: svg(`<path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5l3 3"/>`),
    cont: svg(`<path d="M4 7h12M4 12h8M4 17h6"/><path d="M14.5 11.5v7l6-3.5z" fill="currentColor"/>`),
    mic: svg(`<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9.5 21h5"/>`),
    micOff: svg(`<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9.5 21h5M4 4l16 16"/>`),
    lips: svg(`<path d="M3 12.2c2.4-3.3 4.6-5 6.3-5 1.1 0 1.9.6 2.7 1.3.8-.7 1.6-1.3 2.7-1.3 1.7 0 3.9 1.7 6.3 5-2.3 3.6-5.3 5.5-9 5.5s-6.7-1.9-9-5.5z"/><path d="M3.2 12.2c3 .9 5.9 1.3 8.8 1.3s5.8-.4 8.8-1.3"/>`),
    stop: svg(`<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>`),
    cmp: svg(`<path d="M4 8.5h15l-3.5-3.5M20 15.5H5l3.5 3.5"/>`),
    share: svg(`<path d="M12 15V3.5M8 7l4-3.8L16 7M6.5 10.5H4.8v10h14.4v-10h-1.7"/>`),
    back: svg(`<path d="M15 5l-7 7 7 7"/>`),
    fwd: svg(`<path d="M9 5l7 7-7 7"/>`),
    arrow: svg(`<path d="M4.5 12h15M13.5 6l6 6-6 6"/>`),
    phones: svg(`<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3"/><rect x="3.5" y="13.5" width="4.5" height="7" rx="2"/><rect x="16" y="13.5" width="4.5" height="7" rx="2"/>`),
    cards: svg(`<rect x="3.5" y="8" width="14" height="11" rx="2" transform="rotate(-8 10.5 13.5)"/><path d="M8.5 5.2l9.6-1.3a2 2 0 0 1 2.2 1.7l1.1 8a2 2 0 0 1-1.7 2.2"/>`),
    down: svg(`<path d="M6 9.5l6 6 6-6"/>`),
    help: svg(`<circle cx="12" cy="12" r="9"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.3 2.2c-.6.3-1 .8-1 1.4v.5"/><circle class="dot" cx="12" cy="16.6" r=".5"/>`),
    close: svg(`<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`),
    eye: svg(`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>`),
    eyeOff: svg(`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>`),
    trash: svg(`<path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13M10.5 10v6M13.5 10v6"/>`),
    speaker: svg(`<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>`),
    chat: svg(`<path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5h-2.5z"/>`),
    list: svg(`<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M10.5 8.2h6M10.5 12h6M10.5 15.8h6"/><path d="M7.3 8.2h.01M7.3 12h.01M7.3 15.8h.01" stroke-width="2.2"/>`),
    bulb: svg(`<path d="M9.3 18.2h5.4M10 21h4M9.3 18c0-2-2.5-3-2.5-6a5.2 5.2 0 0 1 10.4 0c0 3-2.5 4-2.5 6M12 2v1.8M4.4 5.2l1.3 1.1M19.6 5.2l-1.3 1.1M2.6 12h1.6M19.8 12h1.6"/>`),
    globe: svg(`<circle cx="12" cy="12" r="9"/><path d="M3 12h18M4.5 7.500h15M4.5 16.500h15"/><ellipse cx="12" cy="12" rx="4.2" ry="9"/>`),
    gear: gear(),
    home: svg(`<path d="M3.5 11.500L12 4l8.5 7.500M5.8 9.800V20h4.400v-5.500h3.600V20h4.400V9.8"/>`),
    book: svg(`<path d="M12 6.500C9.8 4.8 6.8 4.5 3 4.800v13.400c3.8-.3 6.8 0 9 1.7 2.2-1.7 5.2-2 9-1.700V4.800c-3.8-.3-6.8 0-9 1.700zM12 6.500v13.4"/>`),
    chart: svg(`<path d="M3.5 20h17"/><path d="M4.5 15.5l5-5 3.5 3 6.5-6.5"/><path d="M15 7h4.5v4.5"/>`),
    quiz: svg(`<path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9a1.5 1.5 0 0 1-1.5 1.5h-7L7.5 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z"/><path d="M9.8 8.6a2.2 2.2 0 1 1 3.1 2.1c-.6.3-.9.7-.9 1.3"/><circle class="dot" cx="12" cy="14.2" r=".7"/>`),
    wave: svg(`<path d="M3 11v2M6.5 8.500v7M10 5v14M13.5 8v8M17 10v4M20.5 11v2"/>`),
    trans: svg(`<path d="M2.5 5.500h10M7.5 3v2.500M10.5 5.500c-1 4-4 6.5-7.5 8M4.8 8.500c1.5 2.5 3.5 4 5.7 5M12 21l4.7-11 4.8 11M13.7 17.500h6"/>`),
    bell: svg(`<path d="M5 17.500c1.5-1.5 1.7-3.5 1.7-6.500a5.3 5.3 0 0 1 10.6 0c0 3 .2 5 1.7 6.500zM10 20.500h4M12 3.500v2"/>`),
    dl: svg(`<path d="M12 3.500V15M8 11.200l4 4 4-4M3.5 15v5.500h17V15"/>`),
    heart: svg(`<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.300a4.3 4.3 0 0 1 7.5 2.500C19.5 15.4 12 20 12 20z"/>`),
    info: svg(`<circle cx="12" cy="12" r="9"/><path d="M12 11v5.6"/><circle class="dot" cx="12" cy="7.7" r=".5"/>`),
    shield: svg(`<path d="M12 2.800l7.5 2.700v6c0 4.7-3.2 8-7.5 9.8-4.3-1.8-7.5-5.1-7.5-9.800v-6z"/>`),
    doc: svg(`<path d="M6 3h8.500L19 7.500V21H6zM14.5 3v4.500H19M9.2 12.500h6.500M9.2 16.500h6.5"/>`),
    aa: svg(`<text x="12" y="17.5" text-anchor="middle" font-size="16" fill="currentColor" stroke="none">Aa</text>`),
    out: svg(`<path d="M11 5.5H5v13.500h13.500V13M14.5 4H20v5.500M20 4l-9 9"/>`),
    clock: svg(`<circle cx="12" cy="12" r="9"/><path d="M12 6.800V12l3.5 2.5"/>`),
    say: svg(`<path d="M12 4c5 0 9 3.2 9 7.300s-4 7.3-9 7.300c-1 0-2-.1-3-.4L4.5 20.500l1-3.800C3.9 15.3 3 13.4 3 11.3 3 7.2 7 4 12 4z"/><path d="M8.2 11.400h.01M12 11.400h.01M15.8 11.400h.01" stroke-width="2.2"/>`),
    fan: svg(`<path d="M2.5 11.500a12 12 0 0 1 19 0L12 19zM12 19L7.2 8.300M12 19V6.900M12 19l4.8-10.700M8.3 16a5 5 0 0 1 7.4 0"/>`),
    cap: svg(`<path d="M12 5L2 9.800l10 4.7 10-4.700zM6 12v4.500c3.5 2.7 8.5 2.7 12 0V12M22 9.800v6"/>`),
    work: svg(`<rect x="3" y="7.5" width="18" height="12.5" rx="2"/><path d="M8.5 7.500V4.500h7v3M3 13h18M11 12v2.200h2V12"/>`),
    check: svg(`<path d="M6.5 12.500l3.8 3.8 7.5-8.3"/>`),
    alert: svg(`<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5"/><circle class="dot" cx="12" cy="16.3" r=".6"/>`),
    retry: svg(`<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5V9H15"/>`),
    hangul: svg(`<text x="12" y="18.2" text-anchor="middle" font-size="17" font-weight="600" fill="currentColor" stroke="none">가</text>`),
    ring: `<svg class="ring" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/></svg>`,
  };
  const bar = (a, b) => `<span class="bar"><i style="width:${b ? (a / b * 100).toFixed(1) : 0}%"></i></span>`;
  const searchBox = () => `<a class="search" href="#/search">${I.search}<span>${t_("search_ph")}</span></a>`;
  // a page of its own: back arrow and title, no header and no bottom menu. any: the arrow goes to the page before, whichever it was
  const subTop = (to, text, any) => `<div class="s-top"><a class="ib" href="${to}" data-back${any ? '="1"' : ""} aria-label="${t_("back")}">${I.back}</a><h1>${text}</h1></div>`;
  const tabs = l => `<div class="tabs" role="tablist">${l.map(([href, text, on, ic]) => `<a href="${href}" role="tab" data-swap${on ? ' class="on" aria-selected="true"' : ""}>${ic || ""}${text}</a>`).join("")}</div>`;

  /* ---------- home ---------- */
  const GOAL = 5; // sentences marked practised today (judged "same" after comparing, or ticked)
  // a five-petal plum blossom as one outline, so the empty one is a clean line
  const PLUM = (() => { let d = ""; for (let i = 0; i <= 120; i++) { const t = i / 120 * 2 * Math.PI, r = 4.6 + 5.2 * Math.pow(Math.abs(Math.cos(2.5 * (t + Math.PI / 2))), .55); d += `${i ? "L" : "M"}${(12 + r * Math.cos(t)).toFixed(2)} ${(12 + r * Math.sin(t)).toFixed(2)}`; } return d + "z"; })();
  const plum = on => `<svg viewBox="0 0 24 24" class="plum${on ? " on" : ""}"><path d="${PLUM}"/>${on ? `<circle cx="12" cy="12" r="2.1"/>${[0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5 + Math.PI / 5; return `<circle class="st" cx="${(12 + 3.4 * Math.cos(a)).toFixed(2)}" cy="${(12 + 3.4 * Math.sin(a)).toFixed(2)}" r=".75"/>`; }).join("")}` : ""}</svg>`;
  // where "continue" goes: the last sentence if it is not done yet, else the next one not done in its topic, else the next topic with one left
  function nextUp(cur) {
    const done = new Set(store.get("done")); if (!done.has(cur.id)) return cur;
    const list = byCat(cur.cat), i = list.indexOf(cur), here = [...list.slice(i + 1), ...list.slice(0, i)].find(s => !done.has(s.id)); if (here) return here;
    const k = C.cats.findIndex(c => c.id === cur.cat);
    for (const c of [...C.cats.slice(k + 1), ...C.cats.slice(0, k)]) { const s = byCat(c.id).find(s => !done.has(s.id)); if (s) return s; }
    return cur;
  }
  // where to go on: First steps while that course is followed, else from the last sentence opened in a topic, else the first topic
  function goOn() {
    if (course()) return { s: sent(fsUp()), href: `#/first/${fsUp()}`, on: true };
    const last = demo ? (qs.has("new") ? 0 : 5) : +ls.get("last"), cur = TOPICS.find(x => x.id === last), s = cur ? nextUp(cur) : byCat(C.cats[0].id)[0];
    return { s, href: cur ? at(s) : `#/c/${s.cat}`, on: !!cur };
  }
  // review: five sentences, those judged "not yet" first, then the saved ones not practised today, then those practised longest ago
  let rev = null;
  function reviewSet() {
    if (rev && rev.day === day()) return rev.ids;
    const l = log.get(), today = new Set(l[day()] || []), lastOn = new Map(), has = id => !!sent(id);
    for (const k of Object.keys(l).sort()) for (const id of l[k]) lastOn.set(id, k);
    const again = store.get("again").slice().reverse().filter(has);
    const fav = store.get("fav").slice().reverse().filter(id => !today.has(id) && !again.includes(id) && has(id));
    const old = store.get("done").filter(id => typeof id === "number" && has(id) && !today.has(id) && !fav.includes(id) && !again.includes(id)).sort((a, b) => (lastOn.get(a) || "").localeCompare(lastOn.get(b) || ""));
    rev = { day: day(), ids: [...again, ...fav, ...old].slice(0, 5) };
    return rev.ids;
  }
  function home() {
    const go = goOn(), fs = course(), l = log.get();
    // a sentence a day from the everyday groups (the others often need their topic to make sense), short enough for one line;
    // in First steps one of its own: practised on an earlier day, or the first that was not
    const early = id => Object.keys(l).some(k => k < day() && l[k].includes(id));
    const pool = fs ? [...FS_ALL.filter(early), FS_ALL.find(id => !early(id))].filter(Boolean).map(sent) : TOPICS.filter(x => ["basic", "life"].includes(C.cats.find(c => c.id === x.cat).group) && x.ko.length <= 12);
    const s = demo ? sent(321) : pool[Math.floor(Date.parse(day()) / 864e5) * 37 % pool.length], sHref = fs ? `#/free/${s.id}` : at(s), on = store.get("fav").includes(s.id);
    const cat = C.cats.find(c => c.id === go.s.cat), list = cat ? byCat(cat.id) : [], nDone = countDone(list); // the topic to go on with; First steps shows its own progress on its card
    const today = Math.min(sentOnly(log.get()[day()]).length, 999), lit = Math.min(today, GOAL);
    const img = (a, id) => (a.find(x => x.id === id) || {}).img;
    const pic = (href, src, text) => `<a href="${href}"><span>${src ? `<img src="${src}" alt="">` : ""}</span><b>${text}</b></a>`;
    // quick practice: the quiz goes to the first contrast not finished yet; review, with nothing to review, to today's phrase
    const pair = PAIRS.find(p => countDone(wordsOf(p)) < wordsOf(p).length) || PAIRS[0];
    const quick = [["hangul", "#/hangul", I.hangul], ["listen", `#/am/${pair.id}`, I.quiz], ["sounds", "#/practice/sounds", I.wave], ["review", reviewSet().length ? "#/review" : sHref, I.cards]];
    view = { items: [s], base: "", sel: s.id, p: 0, mini: true };
    app.innerHTML = `
      <section class="hero"><img class="h-art" src="${$("link[data-hero]").getAttribute("href")}" alt="">
        <h1 lang="ko">안녕하세요!</h1>
        <p class="h-now">${fs ? t_("fs") : esc(parts(cat.tr))}</p>
        <div class="goal" role="img" aria-label="${t_("goal_aria", { n: today, m: GOAL })}"><span>${t_("fs_goal", { n: lit, m: GOAL })}</span>
          <span class="plums">${Array.from({ length: GOAL }, (_, i) => plum(i < lit)).join("")}</span></div>
        <div class="h-cta"><a class="btn h-go" href="${go.href}">${t_(go.on ? "continue" : "start")}${I.arrow}</a>
          ${fs ? "" : `<span class="bar h-bar" role="img" aria-label="${t_("topic_aria", { t: esc(cat.tr), n: nDone, m: list.length })}"><i style="width:${nDone / list.length * 100}%"></i></span><small class="h-n" aria-hidden="true">${t_("fs_n", { a: nDone, b: list.length })}</small>`}</div></section>
      <div class="surface">
        ${fs ? fsCard(go.s.id) : FS_ALL.length && !demo && !ls.get("first") ? fsNew() : ""}
        <h2 class="h2s">${t_("quick")}</h2>
        <div class="quick">${quick.map(([k, href, ic]) => `<a class="q-${k}" href="${href}"><span>${ic}</span>${t_("q_" + k)}</a>`).join("")}</div>
        <section class="today detail"><a class="t-txt" href="${sHref}"><small>${t_("phrase")}</small><span class="ko" lang="ko">${esc(s.ko)}</span><span class="tr">${esc(s.tr)}</span></a>
          <div class="t-act"><button class="ib mark${on ? " on" : ""}" data-act="fav" aria-label="${t_("save")}" aria-pressed="${on}">${I.mark}</button>${playBtn()}</div></section>
        <div class="h-h"><h2 class="h2s">${t_("by_topic_home")}</h2><a href="#/practice">${t_("view_all")}${I.fwd}</a></div>
        <div class="h-pics">${pic("#/c/greeting", img(C.cats, "greeting"), t_("h_greet"))}${pic("#/c/food", img(C.cats, "food"), t_("h_food"))}${pic("#/g/travel", img(C.groups, "travel"), t_("h_travel"))}</div>
      </div>`;
    loadWave();
  }


  /* ---------- practice: all groups, the difficult sounds, the topics of a group ---------- */
  function practice(sounds) {
    const all = TOPICS, n = countDone(all);
    const pairRow = p => { const w = wordsOf(p); return `<a href="#/am/${p.id}"><span class="g-am" lang="ko">${glyph(p.title)}</span><span class="g-t"><b>${esc(p.tr)}</b></span><em>${countDone(w)}/${w.length}</em>${I.fwd}</a>`; };
    const groupRow = g => `<a href="#/g/${g.id}"><span class="g-pic">${g.img ? `<img src="${g.img}" alt="">` : ""}</span><span class="g-t"><b>${esc(g.tr)}</b><small><span lang="ko">${esc(g.ko)}</span> · ${t_("n_lessons", { n: C.cats.filter(c => c.group === g.id).length })}</small></span><em>${(l => `${countDone(l)}/${l.length}`)(TOPICS.filter(s => C.cats.find(c => c.id === s.cat).group === g.id))}</em>${I.fwd}</a>`;
    app.innerHTML = `<section class="p-head"><h1>${t_("nav_practice")}</h1><p>${t_("n_practiced", { a: n, b: all.length })}</p>${bar(n, all.length)}</section>
      ${searchBox()}
      ${tabs([["#/practice", t_("by_topic"), !sounds, I.book], ["#/practice/sounds", t_("tricky"), sounds, I.wave]])}
      ${sounds || !FS_ALL.length ? "" : `<div class="g-list courses"><a href="#/first"><span class="g-pic q-listen"><span>${I.say}</span></span><span class="g-t"><b>${t_("fs")}</b><small>${t_("fs_row")}</small></span><em>${FS_ALL.length - fsLeft().length}/${FS_ALL.length}</em>${I.fwd}</a></div>`}
      <div class="g-list${sounds ? " am" : ""}">${sounds ? PAIRS.map(pairRow).join("") : C.groups.map(groupRow).join("")}</div>`;
  }
  function group(id) {
    const g = C.groups.find(x => x.id === id); if (!g) return practice();
    const cats = C.cats.filter(c => c.group === id), all = TOPICS.filter(s => cats.some(c => c.id === s.cat)), n = countDone(all);
    app.innerHTML = `<a class="back" href="#/practice" data-back>${I.back}<span>${t_("nav_practice")}</span></a>
      <section class="p-head g-head"><h1>${esc(g.tr)} <small lang="ko">${esc(g.ko)}</small></h1><p>${t_("n_practiced", { a: n, b: all.length })}</p>${bar(n, all.length)}<a class="ib" href="#/search" aria-label="${t_("search")}">${I.search}</a></section>
      <div class="cats">${cats.map(c => { const l = byCat(c.id), k = countDone(l); return `<a class="cat" href="#/c/${c.id}"><span class="pic">${c.img ? `<img src="${c.img}" alt="">` : ""}</span><b>${esc(c.tr)}</b><small lang="ko">${esc(c.ko)}</small><span class="prog"><i>${k}/${l.length}</i>${bar(k, l.length)}</span></a>`; }).join("")}</div>`;
  }

  /* ---------- lists of sentences: search, saved ---------- */
  const row = (s, href, extra = "", say = `data-say="${aud(s)}" aria-label="${t_("play")}"`) => `<li><a class="row" href="${href}"><span class="r-t"><span class="ko" lang="ko">${esc(s.ko)}</span><span class="tr">${esc(s.tr)}</span>${extra}</span></a><button class="ib say" ${say}>${I.speaker}</button></li>`;
  function search(q) {
    app.innerHTML = `${subTop("#/", t_("search"))}<label class="search">${I.search}<input type="search" enterkeyhint="search" placeholder="${t_("search_ph")}" value="${esc(q)}" data-search><button type="button" class="s-x" data-sclear aria-label="${t_("clear")}"${q ? "" : " hidden"}>${I.close}</button></label><ul class="rows"></ul>`;
    found(q); if (!q) $("[data-search]").focus();
  }
  function found(q) {
    const n = norm(q.trim()), l = n ? SENTS.filter(matches(n)) : [];
    const cats = n ? C.cats.filter(c => [c.tr, c.ko].some(t => norm(t).includes(n))) : [];
    const words = n ? PAIRS.flatMap(p => wordsOf(p).filter(matches(n)).map(w => [p, w])).filter(([, w], i, a) => a.findIndex(([, x]) => x.id === w.id) === i) : [];
    const head = (k, list) => list.length && (cats.length + words.length) ? `<li class="r-h">${t_(k)}</li>` : "";
    $(".rows").innerHTML = (head("res_topics", cats) + cats.map(c => `<li><a class="row" href="#/c/${c.id}"><span class="r-t"><span class="tr-b">${esc(c.tr)}</span><span class="tr" lang="ko">${esc(c.ko)}</span></span>${I.fwd}</a></li>`).join("")
      + head("res_sents", l) + l.map(s => row(s, at(s))).join("")
      + head("tricky", words) + words.map(([p, w]) => row(w, `#/am/${p.id}/${w.id}`)).join("")) || (n ? `<li class="none">${t_("no_result")}</li>` : "");
  }
  async function saved(mine) {
    const head = `<section class="p-head"><h1>${t_("nav_saved")}</h1></section>${tabs([["#/saved", t_("saved_sentences"), !mine], ["#/saved/rec", t_("saved_recordings"), mine]])}`;
    const none = k => `<li class="none">${t_(k)}</li>`;
    if (!mine) {
      const f = store.get("fav").slice().reverse().map(sent).filter(Boolean);
      app.innerHTML = `${head}<ul class="rows">${f.map(s => row(s, `#/fav/${s.id}`)).join("") || none("saved_empty")}</ul>`; return;
    }
    app.innerHTML = `${head}<ul class="rows"></ul>`;
    const by = new Map(); for (const r of (await recs.all()).sort((a, b) => b.t - a.t)) by.set(r.sid, [...(by.get(r.sid) || []), r]);
    const ul = $(".rows"); if (!ul || location.hash !== "#/saved/rec") return;
    ul.innerHTML = [...by].map(([id, l]) => {
      const s = sent(id), p = !s && PAIRS.find(p => wordsOf(p).some(w => w.id === id)), w = p && wordsOf(p).find(w => w.id === id);
      return s || w ? row(s || w, s ? at(s) : `#/am/${p.id}/${id}`, `<small>${when(l[0].t)} · ${l.length > 1 ? t_("n_takes", { n: l.length }) : t_("n_take1")}</small>`, `data-rec="${l[0].k}" aria-label="${t_("my_voice")}"`) : "";
    }).join("") || none("rec_empty");
  }

  /* ---------- my learning ---------- */
  const FLOWER = `<svg viewBox="-12 -12 24 24" aria-hidden="true">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-5.6" rx="4.3" ry="5.9" transform="rotate(${a})"/>`).join("")}<circle cx="0" cy="0" r="2.6"/></svg>`;
  function learning() {
    const all = TOPICS, n = countDone(all), l = log.get(), words = PAIRS.flatMap(wordsOf), now = new Date();
    const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(now.getDate() - (now.getDay() + 6) % 7 + i); return d; }); // Monday first
    const recent = [...new Set(Object.keys(l).sort().reverse().flatMap(k => l[k].slice().reverse()))].map(sent).filter(Boolean).slice(0, 5);
    const line = (href, name, list) => { const k = countDone(list); return `<a href="${href}"><b>${name}</b>${bar(k, list.length)}<i>${k}/${list.length}</i></a>`; };
    app.innerHTML = `<section class="p-head"><h1>${t_("nav_learning")}</h1><p>${t_("n_practiced", { a: n, b: all.length })}</p>${bar(n, all.length)}</section>
      <h2 class="sec">${t_("this_week")}</h2>
      <div class="week">${week.map(d => { const k = sentOnly(l[day(d)]).length ? sentOnly(l[day(d)]) : null; return `<span class="${k ? "on" : ""}${day(d) === day() ? " now" : ""}"><small>${d.toLocaleDateString(T.code, { weekday: T.code === "vi" ? "narrow" : "short" })}</small>${FLOWER}<b>${k ? k.length : ""}</b></span>`; }).join("")}</div>
      ${recent.length ? `<h2 class="sec">${t_("recent")}</h2><ul class="rows">${recent.map(s => row(s, at(s))).join("")}</ul>` : ""}
      <h2 class="sec">${t_("by_group")}</h2>
      <div class="l-g">${C.groups.map(g => { const ids = C.cats.filter(c => c.group === g.id).map(c => c.id); return line(`#/g/${g.id}`, esc(g.tr), all.filter(s => ids.includes(s.cat))); }).join("")}${line("#/practice/sounds", t_("tricky"), words)}</div>`;
  }

  /* ---------- First steps: a course of twelve sentences, kept by sentence: 1 judged after comparing, 2 finished without a recording ---------- */
  const fsRec = () => { try { return JSON.parse(ls.get("first")) || {}; } catch { return {}; } };
  const fsLeft = () => { const r = fsRec(); return FS_ALL.filter(id => !r[id]); };
  const fsNth = id => FS_ALL.indexOf(id);
  const course = () => ls.get("course") === "first" && fsLeft().length > 0; // it is followed: "continue" goes through it
  // the sentence to go on with: the one opened last or, once that has a record, the next one after it without; past the end the first one left out
  const fsUp = () => { const l = fsLeft(), i = fsNth(+ls.get("lastFirst")); return l.find(id => fsNth(id) >= i) ?? l[0]; };
  const fsDot = (ok, on) => `<span class="fd${ok ? " ok" : on ? " on" : ""}">${ok ? I.check : ""}</span>`;
  const koTr = s => `<span class="ko" lang="ko">${esc(s.ko)}</span><span class="tr">${esc(s.tr)}</span>`;
  const sayBtn = s => `<button class="ib say" data-say="${aud(s)}" aria-label="${t_("play")}">${I.speaker}</button>`;
  function fsCard(id) { // at home while the course is followed: the group of the sentence to go on with
    const r = fsRec(), k = FIRST.groups.findIndex(g => g.s.includes(id)), g = FIRST.groups[k];
    return `<section class="fs-card"><small>${t_("fs_group", { a: k + 1, b: FIRST.groups.length })}</small><b>${t_("fs_d" + (k + 1))}</b>
          <div class="fs-dots">${g.s.map(x => fsDot(r[x], x === id)).join("")}<span>${t_("fs_n", { a: g.s.filter(x => r[x]).length, b: g.s.length })}</span></div>
          <a class="fs-cur" href="#/first/${id}">${koTr(sent(id))}</a>
          <a class="fs-to" href="#/first">${t_("fs_all", { n: FS_ALL.length })}${I.fwd}</a></section>`;
  }
  // at home for those who came before the course: only a way in, gone once the list was opened
  const fsNew = () => `<section class="fs-card new"><small>${t_("fs_new")}</small><b>${t_("fs")}</b><p>${t_("fs_intro")}</p><a class="fs-to" href="#/first">${t_("fs_explore")}${I.fwd}</a></section>`;
  // the list: before the start it is only for looking and listening, and a tap opens the ordinary page; once started or finished, the guided one
  function fsList() {
    if (!ls.get("first")) ls.set("first", "{}");
    const r = fsRec(), left = fsLeft(), n = FS_ALL.length - left.length, on = course(), now = on ? fsUp() : 0, kept = on || n > 0;
    const li = id => `<li><a class="row" href="#/${on || !left.length ? "first" : "free"}/${id}">${kept ? fsDot(r[id], id === now) : ""}<span class="r-t">${koTr(sent(id))}</span>${id === now ? `<span class="pill">${t_("fs_go")}</span>` : ""}</a>${id === now ? "" : sayBtn(sent(id))}</li>`;
    app.innerHTML = `${subTop("#/", t_("fs"), true)}
      ${!left.length ? `<div class="fs-did">${fsDot(true)}<span><b>${t_("fs_did")}</b><small>${t_("fs_n", { a: n, b: n })}</small></span></div><p class="fs-in">${t_("fs_redo")}</p>`
        : kept ? `<div class="fs-sum"><span>${t_("fs_n", { a: n, b: FS_ALL.length })}</span>${bar(n, FS_ALL.length)}</div>` : `<p class="fs-in">${t_("fs_intro")}</p>`}
      ${FIRST.groups.map((g, k) => `<section class="fs-g"><h2>${k + 1}. ${t_("fs_g" + (k + 1))}${kept ? `<i>${g.s.filter(x => r[x]).length}/${g.s.length}</i>` : ""}</h2><p>${t_("fs_d" + (k + 1))}</p>
        <ul class="rows">${g.s.map(li).join("")}</ul>${g.id === "shop" ? `<p class="fs-pair">${I.say}<span>${rich(t_("fs_pair"))}</span></p>` : ""}</section>`).join("")}
      ${on ? `<button class="skip" data-fs="leave">${t_("fs_leave")}</button>` : left.length ? `<div class="dock"><div class="acts"><button class="btn" data-fs="start">${t_(n ? "fs_go" : "fs_start")}${I.arrow}</button></div></div>` : ""}`;
  }
  const fsToList = () => { if (trail[trail.length - 2] === "#/first") history.back(); else { trail.pop(); location.replace("#/first"); } };

  /* ---------- sentence practice ---------- */
  let view = null; // {items, base, sel, p, back, title, words: difficult-sound words, mini: the card on the home page, fs: a sentence of First steps, g: its guided page and the state it is in}
  const opt = { rate: 1, loop: false, cont: false }; // kept while moving between sentences
  // playback rate: 0.7 and 0.5 have their own files, slowed beforehand (WSOLA, work/.../음성_아라/make_slow_wsola.py), played as they are
  const RATES = [0.5, 0.7, 0.85, 1, 1.25], FILES = { 0.5: "half", 0.7: "slow" };
  try { const r = demo ? 1 : +localStorage.getItem("hanam.rate"); if (RATES.includes(r)) opt.rate = r; } catch {}
  const file = () => FILES[opt.rate] || "normal";
  const pr = () => FILES[opt.rate] ? 1 : opt.rate; // playbackRate on that file
  function setRate(r) { opt.rate = r; if (!demo) try { localStorage.setItem("hanam.rate", r); } catch {} }
  // a choice menu: the hidden select keeps the value and its change event, the button opens the choices in a sheet
  const sel = (attr, opts, cur, name) => { const now = opts.find(([v]) => String(v) === String(cur)) || opts[0];
    return `<span class="dd"><select ${attr} aria-label="${name}" hidden>${opts.map(([v, t]) => `<option value="${v}"${v === now[0] ? " selected" : ""}>${t}</option>`).join("")}</select><button type="button" class="dd-b" data-dd aria-haspopup="dialog" aria-label="${name}: ${now[1]}"><span>${now[1]}</span>${I.down}</button></span>`; };
  const ddShow = s => { const b = s.nextElementSibling, t = s.selectedOptions[0].text; b.firstElementChild.textContent = t; b.setAttribute("aria-label", `${s.getAttribute("aria-label")}: ${t}`); };
  let ddFor = null; // the select or time field the open sheet chooses for
  function openDd(s) { ddFor = s;
    sheet(s.getAttribute("aria-label"), `<ul class="rows">${[...s.options].map(o => `<li><button class="row${o.selected ? " on" : ""}" data-ddv="${esc(o.value)}"${o.selected ? ' aria-current="true"' : ""}><span class="r-t">${esc(o.text)}</span>${o.selected ? `<span class="ck">${I.check}</span>` : ""}</button></li>`).join("")}</ul>`); }
  const two = n => String(n).padStart(2, "0");
  function openTime(inp) { ddFor = inp; const [h, m] = inp.value.split(":").map(Number);
    const grid = (k, list, cur) => `<h3>${t_(k)}</h3><div class="tg">${list.map(v => `<button data-tm="${k}" data-v="${v}"${v === cur ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${two(v)}</button>`).join("")}</div>`;
    sheet(t_("s_remind_time"), `<div class="tp">${grid("hour", [...Array(24).keys()], h)}${grid("minute", [...Array(12).keys()].map(i => i * 5), m)}</div>`); }
  function setField(f, v) { if (f.value === v) return; f.value = v; if (f.tagName === "SELECT") ddShow(f); else f.nextElementSibling.firstElementChild.textContent = v; f.dispatchEvent(new Event("change", { bubbles: true })); }
  const rateSel = attr => sel(attr, RATES.map(r => [r, `${r.toLocaleString(T.code)}×`]), opt.rate, t_("speed"));
  const playBtn = () => `<button class="play" data-act="play" aria-label="${t_("play")}">${I.ring}<span class="ic">${I.play}</span></button>`;
  const waveBox = () => `<div class="wave" role="slider" tabindex="0" aria-label="${t_("position")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><canvas></canvas></div>
      <input class="seek" type="range" min="0" max="1000" value="0" aria-label="${t_("position")}" hidden><span class="time">0:00</span>`;
  const player = () => `<div class="player">${playBtn()}
      ${waveBox()}<span class="turn" aria-live="polite">${t_("your_turn")}</span></div>`;
  function study(o) {
    // review starts at its first sentence, where those judged "not yet" are, even when practised before; elsewhere at the first not practised yet
    const first = o.items.find(s => s.id === o.sel) || (!o.inOrder && o.items.find(s => !store.get("done").includes(s.id))) || o.items[0];
    // hints hidden: as last chosen, or hidden from the start in review. After a language switch the view goes on as it was, only its title is new
    view = relang && relang.view ? Object.assign(relang.view, { title: o.title }) : { ...o, p: 0, hide: o.hide ?? !!opt.hide };
    app.innerHTML = `<div class="s-top st"><a class="ib" href="${o.back}" data-back="1" aria-label="${t_("back")}">${I.back}</a><h1>${o.title}</h1>
        <button class="ib" data-act="hide" aria-label="${t_("hide_hints")}" aria-pressed="${view.hide}">${view.hide ? I.eyeOff : I.eye}</button><button class="ib" data-list aria-label="${t_(o.words ? "list_w" : "list")}">${I.list}</button>${o.words ? "" : `<button class="ib mark" data-act="fav" aria-label="${t_("save")}">${I.mark}</button>`}</div>${o.top || ""}${view.g ? `<ol class="steps"></ol>` : ""}
      <section class="detail"></section>
      <div class="dock"></div>`;
    select(first.id);
  }
  function select(id, keepRun, added = null) { // added: the sentence before, just kept for review, said under this one's number
    if (relang) { renderDetail(); return; } // a language switch: the same sentence, its recordings and its place
    if (!keepRun) contStop();
    stopAll(); stopRec(); stopMine(); clearTimeout(view.timer);
    Object.assign(view, { sel: id, p: 0, judge: null, added, run: null, err: null, g: view.g && "listen" }); takes = []; picked = null;
    renderDetail(); loadTakes(id);
    history.replaceState(history.state, "", `${view.base}/${id}`); trail[trail.length - 1] = location.hash;
    // First steps keeps its own place, so looking at its sentences leaves "continue" in the topics where it was
    if (view.g) ls.set("lastFirst", id); else if (!view.fs && (sent(id) || {}).cat) ls.set("last", id);
    window.scrollTo(0, 0);
  }
  // long sentences are set smaller, and no word may be wider than the screen
  function koSize(ko) { const n = ko.replace(/\s/g, "").length, w = Math.max(...ko.split(" ").map(x => x.length)); return Math.min(n < 3 && !view.words ? 64 : n < 4 && !view.words ? 56 : n <= 6 ? 52 : n <= 9 ? 44 : n <= 13 ? 39 : 36, Math.floor(330 / w)); }
  // the texts that help with a sentence: <i> romanization, Korean marked as Korean, {녕} a syllable to tap and hear (what follows it stays on its line)
  const rich = x => esc(x).replace(/&lt;(\/?i)&gt;/g, "<$1>").split(/(\{[^}]+\}[.,:]?)/).map((t, k) => {
    if (!(k % 2)) return t.replace(/[ㄱ-ㆎ가-힣]+([ ·][ㄱ-ㆎ가-힣]+)*[?!]?/g, m => `<span lang="ko">${m}</span>`);
    const [, w, end] = t.match(/\{(.+)\}(.?)/), b = `<button class="syl" lang="ko" data-say="${hgId(w)}" aria-label="${w}, ${t_("play")}">${w}${I.speaker}</button>`; return end ? `<span class="nw">${b}${end}</span>` : b;
  }).join("");
  const newLetters = ([k, text, cards]) => `<details class="nl"><summary>${I.hangul}<b>${t_("fs_nl")}</b><span lang="ko">${esc(k)}</span>${I.down}</summary>
        <div class="nl-c">${cards.map(([c, r]) => `<button data-say="${hgId(c)}"><b lang="ko">${c}</b><small>${esc(r)}</small>${I.speaker}</button>`).join("")}</div><p>${rich(text)}</p></details>`;
  const addedNote = id => `<p class="added" role="status">${I.cards}<span>${t_("fs_added", { s: `<span lang="ko">${esc(sent(id).ko)}</span>` })}</span></p>`;
  function renderDetail() {
    const s = view.items.find(x => x.id === view.sel), i = view.items.indexOf(s), fav = store.get("fav").includes(s.id);
    const mk = $(".s-top .mark"); if (mk) { mk.classList.toggle("on", fav); mk.setAttribute("aria-pressed", fav); }
    const g = view.g, act = s.act ? `<p class="act-l">${I.bulb}<span>${rich(s.act)}</span></p>` : "", note = (c, a, b) => `<div class="note ${c}" role="alert" hidden>${I.alert}<span><b>${t_(a)}</b> ${t_(b)}</span></div>`;
    const help = `<button class="rd-help" data-rules aria-label="${t_("rules_t")}">${I.help}</button>`, hid = !!view.hide, rd = !hid && show.read && s.read;
    const d = $(".detail"); d.classList.remove("has");
    d.innerHTML = `<p class="nth"><span>${t_(view.words ? "word_n" : "sentence_n", { a: i + 1, b: view.items.length })}</span></p>${view.added ? addedNote(view.added) : ""}
      <div class="say-it">${g && s.sit ? `<p class="sit">${esc(s.sit)}</p>` : ""}${/(니다|니까)[.?!]?$/.test(s.ko) && !view.words ? `<span class="badge">${t_("formal")}</span>` : ""}
      <div class="ko" lang="ko" style="--fs:${koSize(s.ko)}px">${esc(s.ko)}</div>${hid ? "" : `${show.tr ? `<div class="tr">${esc(s.tr)}</div>` : ""}${sameSound(s) ? "" : `<div class="sound" lang="ko">${soundMarked(s)}</div>`}`}
      ${rd ? `<div class="rd">${esc(s.read)}${help}</div>` : ""}${!hid && show.rom ? `<div class="rd rom"><i>${esc(s.rom_syl || s.rom)}</i>${rd ? "" : help}</div>` : ""}</div>
      ${!act ? "" : g ? `<div class="act">${act}</div>` : `<div class="act ord">${act}<details class="why"><summary><b>${t_("fs_why")}</b>${I.down}</summary><p>${esc(s.tip)}</p></details></div>`}${g && s.nl ? newLetters(s.nl) : ""}
      <div class="sounds"><div class="snd"><div class="snd-h" hidden><b>${t_("original")}</b><span class="r2"></span></div>${player()}</div>
        <div class="snd mine" hidden><div class="snd-h"><b>${t_("my_voice")}</b><span class="tk"></span></div>
          <div class="player"><button class="play me-p" data-act="mine" aria-label="${t_("my_voice")}"><span class="ic">${I.play}</span></button><div class="wave me" aria-hidden="true"><canvas></canvas></div><span class="time me-t"></span></div>${g ? note("m-err", "fs_rec_err", "fs_rec_err2") : ""}</div></div>
      ${g ? `${note("a-err", "fs_aud_err", "fs_aud_err2")}<details class="prev-r" hidden><summary>${I.mic}<b>${t_("fs_prev_rec")}</b><em></em>${I.down}</summary><ul class="rows"></ul></details>` : ""}
      <div class="opts"><span class="r1">${rateSel("data-rate")}</span>${g ? "</div>" : `<button data-act="loop" class="o-loop${opt.loop ? " on" : ""}" aria-pressed="${opt.loop}">${I.loop}${t_("repeat")}</button>
        <button data-act="cont" class="o-cont${opt.cont ? " on" : ""}" aria-pressed="${opt.cont}">${I.cont}${t_("autoplay")}</button><button data-act="send" class="o-send" hidden>${I.share}${t_("share")}</button></div>`}
      ${g ? `<details class="tip"><summary>${I.help}<b>${t_("fs_why")}</b>${I.down}</summary><p>${esc(s.tip)}</p></details><a class="freel" href="#/free/${s.id}">${t_("fs_free")}</a>`
        : s.tip && !act ? `<details class="tip" open><summary>${I.bulb}<b>${t_("tip")}</b>${I.down}</summary><p>${esc(s.tip)}</p></details>` : ""}`;
    renderRec(); loadWave(); watch();
  }
  // the sound spelling with the syllables that are said differently from how they are written in red
  // a final consonant carried over to a following ㅇ (울이 → 우리) is not marked: only syllables whose sound itself changes
  const LINK = { 1: [0, 0], 2: [0, 1], 3: [1, 9], 4: [0, 2], 5: [4, 12], 7: [0, 3], 8: [0, 5], 9: [8, 0], 10: [8, 6], 11: [8, 7], 12: [8, 9], 13: [8, 16], 14: [8, 17], 16: [0, 6], 17: [0, 7], 18: [17, 10], 19: [0, 9], 20: [0, 10], 22: [0, 12], 23: [0, 14], 24: [0, 15], 25: [0, 16], 26: [0, 17] }; // final -> [final left, initial carried]
  function linked(ko) { // the written syllables with only the carrying-over applied, word by word
    return ko.split(/\s+/).flatMap(w => {
      const n = [...w].filter(c => c >= "가" && c <= "힣").map(c => { const k = c.charCodeAt(0) - 0xAC00; return [Math.floor(k / 588), Math.floor(k % 588 / 28), k % 28]; });
      for (let i = 0; i + 1 < n.length; i++) { const m = LINK[n[i][2]]; if (m && n[i + 1][0] === 11) { n[i][2] = m[0]; n[i + 1][0] = m[1]; } }
      return n.map(([a, b, c]) => String.fromCharCode(0xAC00 + a * 588 + b * 28 + c));
    });
  }
  // the sound spelling is left out when it is the sentence itself, syllable for syllable (brackets and marks aside)
  // no red letters is not the test: 한국어를 배워요 [한구거를 배워요] has none and the carrying over still matters
  const sameSound = s => s.sound.replace(/[^가-힣]/g, "") === s.ko.replace(/[^가-힣]/g, "");
  function soundMarked(s) {
    const ko = linked(s.ko); let i = 0;
    return [...s.sound].map(c => { if (c < "가" || c > "힣") return esc(c); const same = ko[i++] === c; return same ? c : `<b class="chg">${c}</b>`; }).join("");
  }
  const watch = () => { ro.disconnect(); document.querySelectorAll(".detail .wave").forEach(w => ro.observe(w)); };
  function renderRec() { // everything that changes once there is a recording: the rows, the options, the buttons
    if (!view || view.mini) return;
    const g = view.g, has = !!onTake(), on = !!rec && rec.id === view.sel, i = view.items.findIndex(s => s.id === view.sel), done = store.get("done").includes(view.sel);
    const d = $(".detail"), tip = $(".tip"); if (tip && !g && d.classList.contains("has") !== has) tip.open = !has; // folded once there is something to compare
    d.classList.toggle("has", has);
    $(".mine").hidden = $(".snd-h").hidden = !has; if (!g) $(".o-send").hidden = !has;
    const r = $("[data-rate]").parentElement, to = $(has ? ".r2" : ".r1"); if (r.parentElement !== to) to.append(r); // one speed menu, beside the original's name or in the options
    $(".r1").hidden = has;
    if (has) $(".tk").innerHTML = sel("data-take", takes.map((x, k) => [x.k, t_("take_n", { n: takes.length - k })]), picked, t_("my_voice")) + `<button class="ib tk-del" data-act="deltake" aria-label="${t_("del_take")}">${I.trash}</button>`;
    if (g) { renderG(has, on); return; }
    $(".dock").innerHTML = `<div class="acts">${on ? `<button class="btn rec-on" data-act="rec">${I.stop}${t_("stop")}<span class="rec-t">0:00</span></button>`
        : has ? `<button class="btn line" data-act="rec">${I.mic}${t_("record_again")}</button><button class="btn" data-act="compare">${I.cmp}${t_("compare")}</button>`
        : `<button class="btn" data-act="rec">${I.mic}${t_("record")}</button>`}</div>${judgeBox(has && !on)}${has && !on ? askLink("ask_rec") : ""}${topicDone(i)}
      <div class="d-nav"><button data-act="prev"${i ? "" : " disabled"}>${I.back}${t_("prev")}</button><button class="done${done ? " on" : ""}" data-act="done" role="checkbox" aria-checked="${done}"><i>${I.check}</i>${t_("practiced")}</button><button data-act="next"${i < view.items.length - 1 ? "" : " disabled"}>${t_("next")}${I.fwd}</button></div>`;
  }
  // after comparing: did it sound the same? asked about the red letters when the sentence has some and they are on screen (hidden hints hide them)
  function judgeBox(can) {
    if (!can || view.judge !== view.sel) return "";
    const s = view.items.find(x => x.id === view.sel), red = !view.hide && soundMarked(s).includes("chg");
    return `<div class="judge"><p>${t_(red ? "j_red" : "j_q")}</p><div><button class="btn line" data-act="j0">${t_("j_not")}</button><button class="btn" data-act="j1">${t_("j_same")}</button></div></div>`;
  }
  // the last sentence of a topic with every one practised: on to the next topic that has one left
  function topicDone(i) {
    if (!view.cat || i !== view.items.length - 1 || countDone(view.items) < view.items.length) return "";
    const k = C.cats.findIndex(c => c.id === view.cat), order = [...C.cats.slice(k + 1), ...C.cats.slice(0, k)], done = new Set(store.get("done"));
    const n = order.find(c => byCat(c.id).some(s => !done.has(s.id))) || order[0];
    return `<div class="t-done"><b>${I.check}${t_("topic_done")}</b><a class="btn line" href="#/c/${n.id}">${t_("next_topic", { t: esc(n.tr) })}${I.fwd}</a></div>`;
  }

  /* ---------- First steps, guided: listen, say it, record, compare, then the question about the one thing to do ---------- */
  const SAY_MIN = 2500; // ms: even one syllable gets this long to be said back
  const G_STEP = { listen: 0, say: 1, rec: 2, cmp: 3, comparing: 3, judge: 4, done: 4 }; // the states, and how many of the four steps are ticked in each; while recording, two
  const onTake = () => !view || view.g && G_STEP[view.g] < 3 ? null : take(); // my recording when its row is on screen: a guided page starts without it, even when there are earlier ones
  let mic = null, micLeft = false; // the microphone was refused: "no", or "off" when only the phone's settings can allow it; and whether the page was left since
  function renderG(has, on) { // the steps, the one thing to press now, and what steps aside for it
    const g = view.g, i = fsNth(view.sel), s = sent(view.sel), d = $(".detail"), dock = $(".dock"), n = on ? 2 : G_STEP[g], np = n < 2, err = !!view.err, bad = has && !!take().bad;
    $(".steps").innerHTML = ["step_1", "fs_say", "step_2", "step_3"].map((k, j) => `<li${j < n ? ' class="ok"' : j === n ? ' class="on" aria-current="step"' : ""}><i>${j < n ? I.check : j + 1}</i>${t_(k)}</li>`).join("");
    // np: the original plays from the big button and its waveform only shows where it is; cpt: situation and translation make room for my row; lock: nothing else plays while recording
    for (const [c, v] of Object.entries({ np, cpt: has, lock: on })) d.classList.toggle(c, v);
    for (const el of d.querySelectorAll(".syl, .nl, .sounds, .opts, .prev-r, .freel")) el.inert = on;
    $(".wave", d).tabIndex = np ? -1 : 0; $(".seek", d).disabled = np;
    $(".opts").hidden = has; $(".sounds").hidden = err; $(".a-err").hidden = !err; $(".mine .player").hidden = bad; $(".m-err").hidden = !bad;
    const pr = $(".prev-r"); pr.hidden = has || !takes.length; $("em", pr).textContent = takes.length;
    $(".rows", pr).innerHTML = takes.map((x, k) => `<li><span class="row"><span class="r-t">${t_("take_n", { n: takes.length - k })}<small>${when(x.t)}</small></span></span><button class="ib say" data-rec="${x.k}" aria-label="${t_("my_voice")}">${I.speaker}</button><button class="ib" data-delk="${x.k}" aria-label="${t_("del_take")}">${I.trash}</button></li>`).join("");
    const btn = (attr, ic, text, line) => `<button class="btn${line ? " line" : ""}" ${attr}>${ic}${text}</button>`, acts = x => `<div class="acts">${x}</div>`;
    const main = err ? acts(btn('data-g="retry"', I.retry, t_("first_again")))
      : on ? acts(`<button class="btn rec-on" data-act="rec">${I.stop}${t_("stop")}<span class="rec-t">0:00</span></button>`)
      : g === "listen" ? acts(btn('data-act="play"', `<span class="ic">${loaded === curUrl() && !audio.paused ? I.pause : I.play}</span>`, t_("step_1")))
      : g === "say" ? `<div class="say-now" style="--ms:${view.say.ms}ms;--at:${view.say.t0 - Date.now()}ms"><span class="rg"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><circle class="fg" cx="30" cy="30" r="28"/></svg>${I.lips}</span><span role="status"><b>${t_("fs_now")}</b><small>${I.micOff}${t_("fs_norec")}</small></span><button data-g="again">${I.retry}${t_("fs_again")}</button></div>`
      : g === "rec" && mic ? `<div class="note">${I.micOff}<span><b>${t_(mic === "off" ? "fs_mic_off" : "fs_mic_no")}</b> ${t_(mic === "off" ? "fs_mic_set" : "fs_mic_say")}</span></div>${acts(btn('data-g="cont"', "", t_("fs_cont")))}<button class="skip" data-g="${mic === "off" ? "set" : "mic"}">${t_(mic === "off" ? "fs_open_set" : "fs_mic_ask")}</button>`
      : g === "rec" ? `${acts(btn('data-act="rec"', I.mic, t_("record")))}<button class="skip" data-g="cont">${t_("fs_cont")}</button>`
      : bad ? acts(btn('data-act="rec"', I.mic, t_("record_again")))
      : g === "comparing" ? acts(btn('data-g="stop"', I.stop, t_("fs_stop"), true))
      : g === "judge" ? `<div class="judge" tabindex="-1"><p>${s.judge ? rich(s.judge) : t_("j_q")}</p><div><button class="btn line" data-g="not">${t_("fs_not")}</button><button class="btn" data-g="yes">${t_("fs_yes")}</button></div></div>`
      : acts(btn('data-act="rec"', I.mic, t_("record_again"), true) + btn('data-act="compare"', I.cmp, t_("compare")));
    const held = dock.contains(document.activeElement); // the button pressed is gone: the one that takes its place gets the focus
    dock.innerHTML = `${main}<div class="d-nav"><button data-g="prev"${i ? "" : " disabled"}>${I.back}${t_("fs_prev")}</button><span></span><button data-g="skip">${t_("fs_skip")}${I.fwd}</button></div>`;
    if (held) ($(".judge", dock) || $(".btn:not(.line)", dock) || $("button", dock)).focus({ preventScroll: true });
  }
  function gTo(st) { clearTimeout(view.timer); Object.assign(view, { g: st, run: null, err: null }); renderRec(); if (st === "cmp") window.scrollTo(0, 0); }
  function gSay() { // the original was heard to its end: time to say it back, nothing recorded
    const v = view, ms = Math.max(gapMs(), SAY_MIN); v.say = { ms, t0: Date.now() }; gTo("say");
    v.timer = setTimeout(() => { if (view === v && v.g === "say") gTo("rec"); }, ms);
  }
  function gFail() { // the original does not play: its bars step aside and the big button tries again what was being done
    const cmp = view.g === "comparing"; gTo(cmp ? "cmp" : view.g); view.err = cmp ? compare : hear; renderRec();
  }
  // a sentence done: judged "yes" or "not", or gone past without a recording ("none") after listening and saying it. All three count for the day; "not" stays for review
  function gFinish(how) {
    const id = view.sel, i = fsNth(id), open = fsLeft().length, r = fsRec(), added = how === "not" ? id : null;
    r[id] = how === "none" ? r[id] || 2 : 1; ls.set("first", JSON.stringify(r));
    if (how !== "none") again(id, how === "not");
    if (how === "not") log.put(id, true); else setDone(id, true);
    const goal = goalNow(id), left = fsLeft(), next = open ? left.find(x => fsNth(x) > i) : FS_ALL[i + 1]; // a finished course is gone through again in order
    if (!next || goal) { if (how !== "none") gTo("done"); } // behind the sheet
    if (open && !left.length) { ls.del("course"); fsDone(goal, added); }
    else if (goal && (next || open)) fsGoal(next || left[0], added);
    else if (goal) goalSheet(id);
    else if (next) select(next, false, added);
    else if (open) fsLeftOut(left, added);
    else fsToList();
  }
  function gSkip() { // on to the next one without a record; this one gets none
    const left = fsLeft(), i = fsNth(view.sel), next = left.length ? left.find(x => fsNth(x) > i) : FS_ALL[i + 1];
    if (next) { select(next); return; }
    if (!left.length) { fsToList(); return; }
    stopAll(); stopRec(); stopMine(); if (view.g === "say") gTo("rec"); else if (view.g === "comparing") gTo("cmp");
    fsLeftOut(left);
  }
  function gAct(k) { // the buttons only the guided page has
    const i = fsNth(view.sel);
    if (k === "again") { view.p = 0; gTo("listen"); hear(); }
    else if (k === "cont") gFinish("none");
    else if (k === "yes" || k === "not") gFinish(k);
    else if (k === "stop") { stopAll(); stopMine(); gTo("cmp"); }
    else if (k === "retry") { const f = view.err; view.err = null; renderRec(); loadWave(); f(); }
    else if (k === "mic") toggleRec();
    else if (k === "set") NATIVE.openSettings();
    else if (k === "prev") { if (i > 0) select(FS_ALL[i - 1]); }
    else if (k === "skip") gSkip();
  }
  // its ends: all twelve done, the day's goal on the way, or the last sentence reached with some left out. One sheet, whatever comes together
  const plums5 = () => `<div class="gd"><span class="plums">${Array.from({ length: GOAL }, () => plum(true)).join("")}</span></div>`;
  const fsNextBox = (over, name, text) => `<div class="fs-next"><small>${over}</small><b>${name}</b><p>${text}</p></div>`;
  const fsEnd = (away, to, text, added) => `<div class="gd-b"><button class="btn line" data-fs="home">${t_(away)}</button><button class="btn" data-fs="${to}"${added ? ` data-added="${added}"` : ""}>${text}</button></div>`;
  function fsDone(goal, added) {
    const c = C.cats[0], g = C.groups.find(x => x.id === c.group);
    sheet(t_("fs_done"), `${goal ? `${plums5()}<p class="fs-gl">${t_("fs_done_goal", { n: GOAL })}</p>` : `<div class="fs-ok"><span>${I.check}</span><p>${t_("fs_done_n", { n: FS_ALL.length })}</p></div>`}${added ? addedNote(added) : ""}
      ${fsNextBox(t_("fs_next"), `${esc(g.tr)}: ${esc(parts(c.tr))}`, t_("fs_basics", { n: byCat(c.id).length }))}${goal ? remAsk() : ""}
      ${fsEnd(goal ? "fs_enough" : "fs_later", "topic", t_("fs_basics_go", { g: esc(g.tr) }))}`);
  }
  function fsGoal(id, added) { // id: the sentence to go on with
    const s = sent(id);
    sheet(t_("goal_done"), `${plums5()}<p class="fs-gl">${t_("fs_goal", { n: GOAL, m: GOAL })}</p>
      ${fsNextBox(t_("fs_next_in"), `<span lang="ko">${esc(s.ko)}</span>`, `${t_("sentence_n", { a: fsNth(id) + 1, b: FS_ALL.length })} · ${esc(s.tr)}`)}${remAsk()}
      ${fsEnd("fs_enough", id, t_("fs_keep"), added)}`);
  }
  function fsLeftOut(left, added) {
    const one = left.length === 1; ls.set("lastFirst", left[0]); // "later": the course goes on with the first of them
    sheet(t_(one ? "fs_left1" : "fs_left", { n: left.length }), `<ul class="rows">${left.map(id => `<li><button class="row" data-fs="${id}">${fsDot()}<span class="r-t">${koTr(sent(id))}</span></button></li>`).join("")}</ul>${added ? addedNote(added) : ""}
      ${fsEnd("fs_later", left[0], t_(one ? "fs_left_go1" : "fs_left_go", { n: left.length }))}`);
  }
  function remAsk() { // the first time a goal is reached, with reminders off in the app: an offer to remind at this hour tomorrow
    if (!NATIVE || !NATIVE.setReminder || appSet().remind || ls.get("remasked")) return "";
    ls.set("remasked", "1");
    return `<div class="gd-r"><p>${I.bell}<span>${t_("rem_q")}</span></p><div><button class="btn line" data-rem="0">${t_("rem_no")}</button><button class="btn" data-rem="1">${t_("rem_yes")}</button></div></div>`;
  }

  // the goal sheet: today's five, and on with the topic
  function goalSheet(id) {
    const list = sentOnly(log.get()[day()]).map(sent).filter(Boolean);
    sheet(t_("goal_done"), `${plums5()}
      <ul class="rows">${list.map(s => `<li><span class="row"><span class="r-t">${koTr(s)}</span></span>${sayBtn(s)}</li>`).join("")}</ul>
      ${remAsk()}
      <div class="gd-b"><button class="btn line" data-gd="home">${t_("enough")}</button><button class="btn" data-gd="${id}">${t_("more5")}</button></div>`);
  }
  function openList() {
    const r = fsRec(), done = new Set(view.g ? FS_ALL.filter(id => r[id]) : store.get("done"));
    sheet(t_(view.words ? "list_w" : "list"), `<ul class="rows">${view.items.map(s => `<li><button class="row${s.id === view.sel ? " on" : ""}" data-pick="${s.id}"><span class="r-t"><span class="ko" lang="ko">${esc(s.ko)}</span><span class="tr">${esc(s.tr)}</span></span>${done.has(s.id) ? `<span class="ck">${I.check}</span>` : ""}</button><button class="ib say" data-say="${aud(s)}" aria-label="${t_("play")}">${I.speaker}</button></li>`).join("")}</ul>`);
    const on = $(".sheet .row.on"); if (on) on.scrollIntoView({ block: "center" });
  }

  /* ---------- difficult sounds: hear one word of a set and pick it, or practise every word ---------- */
  function amView(id, wid) {
    const p = PAIRS.find(x => x.id === id); if (!p) return practice(true);
    const top = tabs([[`#/am/${p.id}`, t_("listen_choose"), !wid], [`#/am/${p.id}/${wordsOf(p)[0].id}`, t_("listen_repeat"), !!wid]]);
    if (wid) { study({ title: esc(p.tr), words: true, items: wordsOf(p), base: `#/am/${p.id}`, back: "#/practice/sounds", sel: pid(wid), top }); return; }
    app.innerHTML = `${subTop("#/practice/sounds", esc(p.tr))}${top}
      <section class="quiz"><p class="q-gl" lang="ko">${glyph(p.title)}</p><p class="q-tip">${esc(p.tip)}</p>
        <h2>${t_("q_ask")}</h2>
        <div class="q-top"><button class="play" data-q="play" aria-label="${t_("play")}"><span class="ic">${I.play}</span></button>${rateSel("data-qrate")}</div>
        <div class="q-ch"></div><p class="q-res" aria-live="polite"></p>
        <div class="q-nav"><span class="q-score"></span><button class="btn q-next" data-q="next">${t_("q_next")}${I.fwd}</button></div></section>`;
    if (relang && relang.quiz && relang.quiz.p === p) { quiz = relang.quiz; qDraw(); return; }
    // the sets missed in the last round come first
    const missed = (qMem("qmiss")[p.id] || []).filter(i => i < p.sets.length), rest = p.sets.map((_, i) => i).filter(i => !missed.includes(i));
    quiz = { p, order: [...shuffle(missed), ...shuffle(rest)], k: -1, right: 0, n: 0, set: null, word: null, got: null, miss: [] };
    quizNext(false);
  }
  const ROUND = 10; // words in a round of the quiz
  const qMem = k => { try { return JSON.parse(ls.get(k)) || {}; } catch { return {}; } };
  function quizEnd() { // the round's result: kept per contrast (the last 20), with the words missed to hear again
    const p = quiz.p, miss = qMem("qmiss"), res = qMem("qres");
    miss[p.id] = [...new Set(quiz.miss.map(m => m.si))]; ls.set("qmiss", JSON.stringify(miss));
    res[p.id] = [...(res[p.id] || []), [day(), quiz.right, ROUND]].slice(-20); ls.set("qres", JSON.stringify(res));
    quiz.done = true; qDraw(); window.scrollTo(0, 0);
  }
  function qResult() {
    const p = quiz.p, to = (quiz.miss[0] ? quiz.miss[0].word : wordsOf(p)[0]).id;
    $(".quiz").innerHTML = `<p class="q-gl" lang="ko">${glyph(p.title)}</p><h2>${t_("q_score", { a: quiz.right, b: ROUND })}</h2>
      ${quiz.miss.length ? `<h3 class="q-mh">${t_("q_missed")}</h3><ul class="rows q-miss">${quiz.miss.map((m, k) => `<li><button class="row" data-qm="${k}" aria-label="${t_("play")}: ${esc(m.word.ko)}, ${esc(m.chose.ko)}"><span class="r-t"><span class="ko" lang="ko"><b>${esc(m.word.ko)}</b><s>${esc(m.chose.ko)}</s></span><span class="tr">${esc(m.word.tr)}</span></span>${I.speaker}</button></li>`).join("")}</ul>` : ""}
      <div class="q-end"><a class="btn line" href="#/am/${p.id}/${to}">${t_("listen_repeat")}</a><button class="btn" data-q="again">${t_("q_again")}</button></div>`;
  }
  function qDraw() { // the word on screen, answered or not, or the round's result
    if (quiz.done) return qResult();
    const i = quiz.got, ok = i !== null && quiz.set[i] === quiz.word;
    $(".q-ch").innerHTML = quiz.set.map((w, k) => `<button data-qpick="${k}"${i === null ? "" : ` class="${w === quiz.word ? "right" : k === i ? "wrong" : ""}" aria-label="${t_("play")}: ${esc(w.ko)}"`}><span class="ko" lang="ko">${esc(w.ko)}</span>${show.read && w.read ? `<span class="rd">${esc(w.read)}</span>` : show.rom ? `<span class="rd">${esc(w.rom_syl || w.rom)}</span>` : ""}<span class="tr">${esc(w.tr)}</span>${i === null ? "" : `<i class="q-say">${I.speaker}</i>`}</button>`).join("");
    $(".q-ch").classList.toggle("answered", i !== null);
    $(".q-res").innerHTML = i === null ? "" : ok ? t_("q_right") : t_("q_wrong", { w: `<b lang="ko">${esc(quiz.word.ko)}</b>` });
    $(".q-res").className = "q-res" + (i === null ? "" : ok ? " ok" : " no");
    $(".q-next").innerHTML = t_(i !== null && quiz.n >= ROUND ? "next" : "q_next") + I.fwd; // the last word of the round leads to the result
    $(".q-next").hidden = i === null; quizScore();
  }
  function qSay(id) { qAudio.src = src(id, file()); qAudio.defaultPlaybackRate = qAudio.playbackRate = pr(); return qAudio.play().catch(() => {}); }
  function qPair(m) { // the right word, a short pause, the one chosen
    const me = quiz.seq = {}, then = () => { qAudio.removeEventListener("ended", then); setTimeout(() => { if (quiz && quiz.seq === me) qSay(aud(m.chose)); }, 450); };
    qAudio.addEventListener("ended", then); qSay(aud(m.word));
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let quiz = null;
  const qAudio = new Audio();
  qAudio.addEventListener("ended", () => qPlay(false));
  qAudio.addEventListener("pause", () => qPlay(false));
  function qPlay(on) { const b = $(".quiz .play .ic"); if (b) b.innerHTML = on ? I.pause : I.play; }
  function quizSay() { if (!quiz || quiz.n >= ROUND && quiz.got === null) return; quiz.seq = null; qAudio.src = src(aud(quiz.word), file()); qAudio.defaultPlaybackRate = qAudio.playbackRate = pr(); qAudio.play().then(() => qPlay(true)).catch(() => {}); }
  function quizNext(say) {
    if (quiz.n >= ROUND) return quizEnd();
    quiz.k++; if (quiz.k && quiz.k % quiz.order.length === 0) shuffle(quiz.order);
    quiz.set = quiz.p.sets[quiz.order[quiz.k % quiz.order.length]];
    quiz.word = quiz.set[Math.floor(Math.random() * quiz.set.length)]; quiz.got = null;
    qDraw(); if (say) quizSay();
  }
  function quizScore() { $(".q-score").textContent = quiz.n ? t_("q_score", { a: quiz.right, b: quiz.n }) : ""; }
  function quizPick(i) {
    if (quiz.got !== null) { quiz.seq = null; qSay(aud(quiz.set[i])); return; } // answered: hear each word to compare
    const w = quiz.set[i], ok = w === quiz.word; quiz.got = i; quiz.n++; if (ok) quiz.right++; else quiz.miss.push({ si: quiz.order[quiz.k % quiz.order.length], word: quiz.word, chose: w });
    qDraw();
  }
  const sayAudio = new Audio(); // the small play buttons in lists

  /* ---------- ask a Korean: the maker of the app, a main tab, also linked from a tip and a recording ---------- */
  const askLink = k => `<a class="ask-l" href="#/ask">${I.chat}<span>${t_(k)}</span>${I.out}</a>`;
  function ask() {
    const about = [["wave", "ask_a1"], ["say", "ask_a2"], ["fan", "ask_a3"], ["home", "ask_a4"], ["cap", "ask_a5"], ["work", "ask_a6"]];
    const tile = {
      kakao: svg(`<path d="M12 4c5 0 9 3.2 9 7.300s-4 7.3-9 7.300c-.7 0-1.3 0-2-.2L6 21l.8-3.600C4.5 16.1 3 13.9 3 11.3 3 7.2 7 4 12 4z"/>`), zalo: "Zalo", line: "LINE",
      messenger: svg(`<path d="M12 3.500c-4.800 0-8.500 3.500-8.500 8.100 0 2.500 1.100 4.600 2.900 6.100V21l2.900-1.600c.9.3 1.800.4 2.700.4 4.800 0 8.500-3.500 8.500-8.100S16.800 3.500 12 3.500z"/><path class="cut" d="M7 14l3.500-3.700 2 2L17 9.500l-3.500 3.700-2-2z"/>`),
      instagram: svg(`<rect x="4" y="4" width="16" height="16" rx="4.500"/><circle cx="12" cy="12" r="3.700"/><circle class="dot" cx="16.800" cy="7.200" r=".6"/>`),
      telegram: svg(`<path d="M20.500 4.500L3.500 11.200l5.300 1.900 2 6.100 3-3.300 4.600 3.400z"/><path d="M8.800 13.100l9.200-6.300-7.200 7.700"/>`),
      email: svg(`<rect x="3.500" y="6" width="17" height="12.500" rx="2"/><path d="M4 7l8 6 8-6"/>`),
    };
    const FEEDBACK = feedback();
    app.innerHTML = `<section class="p-head"><h1>${t_("ask")}</h1></section>
      <section class="ask-me"><img src="${$("link[data-maker]").getAttribute("href")}" alt=""><div><h2>${t_("ask_hi")}</h2><p>${t_("ask_me")}</p></div></section>
      <p class="ask-n">${I.trans}${t_("ask_lang")}</p>
      <h2>${t_("ask_about")}</h2><ul class="ask-t">${about.map(([ic, k]) => `<li>${I[ic]}${t_(k)}</li>`).join("")}</ul>
      <h2>${t_("ask_start")}</h2><p class="ask-p">${t_("ask_choose")}</p>
      <div class="box ask-b">${FEEDBACK.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener"><span class="app ${x.k}">${tile[x.k]}</span><b>${esc(x.app)}</b>${I.out}</a>`).join("")}</div>
      <p class="ask-n">${I.info}${t_("ask_minor")}</p>
      <p class="ask-n">${I.share}${t_("ask_send")}</p>
      <p class="ask-n">${I.clock}${t_("ask_wait")}</p>`;
  }

  /* ---------- Hangul: every letter, its romanization, and its sound (consonants read with ㅏ) ---------- */
  const HANGUL = [
    ["hg_c", "ㄱ g/k 가,ㄴ n 나,ㄷ d/t 다,ㄹ r/l 라,ㅁ m 마,ㅂ b/p 바,ㅅ s 사,ㅇ -/ng 아,ㅈ j 자,ㅊ ch 차,ㅋ k 카,ㅌ t 타,ㅍ p 파,ㅎ h 하"],
    ["hg_d", "ㄲ kk 까,ㄸ tt 따,ㅃ pp 빠,ㅆ ss 싸,ㅉ jj 짜"],
    ["hg_v", "ㅏ a 아,ㅑ ya 야,ㅓ eo 어,ㅕ yeo 여,ㅗ o 오,ㅛ yo 요,ㅜ u 우,ㅠ yu 유,ㅡ eu 으,ㅣ i 이"],
    ["hg_w", "ㅐ ae 애,ㅒ yae 얘,ㅔ e 에,ㅖ ye 예,ㅘ wa 와,ㅙ wae 왜,ㅚ oe 외,ㅝ wo 워,ㅞ we 웨,ㅟ wi 위,ㅢ ui 의"],
  ].map(([k, l]) => [k, l.split(",").map(x => x.split(" "))]);
  // the recording of a syllable: audio/w/hac00_normal.mp3 for 가; of more than one said together: had6cac70 for 구거 (the same rule in build_content.py)
  const hgId = x => "h" + [...x].map(c => c.charCodeAt(0).toString(16)).join("");
  function hangul() {
    app.innerHTML = `${subTop("#/", t_("hangul_t"))}<div class="hg">${HANGUL.map(([k, l]) => `<h2 class="sec">${t_(k)}</h2>
      <div class="hg-g">${l.map(([j, r, s]) => `<button data-say="${hgId(s)}" aria-label="${j} ${r}"><b lang="ko">${j}</b><small>${r}</small></button>`).join("")}</div>`).join("")}</div>`;
  }

  /* ---------- progress to a file and back: what is kept in this browser, not the recordings ---------- */
  const mine = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("hanam.")) o[k.slice(6)] = localStorage.getItem(k); } } catch {} return o; };
  // the file's form: 2 leaves out micok, which belongs to this phone (whether its microphone was explained and allowed)
  const FORMAT = 2, OWN = ["micok"];
  // what a file may put back, each value checked: ids must still exist, choices must be ones the app knows. Anything else in the file is left out
  const isDay = x => /^\d{4}-\d{2}-\d{2}$/.test(x), isSent = x => !!sent(x), isItem = x => isSent(x) || PAIRS.some(p => wordsOf(p).some(w => w.id === x));
  const idList = ok => v => { const a = JSON.parse(v); return Array.isArray(a) ? JSON.stringify([...new Set(a.filter(ok))]) : null; };
  const byKey = (ok, keep) => v => { const o = JSON.parse(v), r = {}; if (!o || typeof o !== "object" || Array.isArray(o)) return null; for (const [k, x] of Object.entries(o)) if (ok(k) && Array.isArray(x)) { const y = keep(k, x); if (y.length) r[k] = y; } return JSON.stringify(r); };
  const pairOf = id => PAIRS.find(p => p.id === id), one = (...a) => v => a.includes(v) ? v : null;
  const KEEP = {
    lang: v => LANGS.some(l => l.code === v) ? v : null,
    done: idList(isItem), fav: idList(isSent), again: idList(isSent),
    log: byKey(isDay, (k, a) => [...new Set(a.filter(isItem))]),
    last: v => (sent(+v) || {}).cat ? String(+v) : null,
    course: one("first"), lastFirst: v => FS_ALL.includes(+v) ? String(+v) : null,
    first: v => { const o = JSON.parse(v), r = {}; for (const id of FS_ALL) if (o && [1, 2].includes(o[id])) r[id] = o[id]; return JSON.stringify(r); },
    guided: one("1"), remasked: one("1"), "show.tr": one("0", "1"), "show.rom": one("0", "1"), "show.read": one("0", "1"),
    rate: v => RATES.includes(+v) ? v : null, goalday: v => isDay(v) ? v : null,
    qmiss: byKey(pairOf, (k, a) => a.filter(i => Number.isInteger(i) && i >= 0 && i < pairOf(k).sets.length)),
    qres: byKey(pairOf, (k, a) => a.filter(x => Array.isArray(x) && x.length === 3 && isDay(x[0]) && Number.isInteger(x[1]) && Number.isInteger(x[2])).slice(-20)),
  };
  const checked = data => { const o = {}; for (const [k, v] of Object.entries(data)) { if (typeof v !== "string" || !KEEP[k]) continue; try { const x = KEEP[k](v); if (x !== null) o[k] = x; } catch {} } return o; };
  function exportProgress() {
    const data = mine(); for (const k of OWN) delete data[k];
    const json = JSON.stringify({ app: "han-eum", v: FORMAT, at: new Date().toISOString(), data }), name = `HanEum_progress_${day()}.json`;
    if (NATIVE && NATIVE.saveFile) { NATIVE.saveFile(json, name); return; }
    if (NATIVE && NATIVE.share) { NATIVE.share(btoa(unescape(encodeURIComponent(json))), "application/json", name, ""); return; } // the app before 1.4
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function importProgress(f) {
    let d; try { d = JSON.parse(await f.text()); } catch { return; }
    if (!d || d.app !== "han-eum" || !Number.isInteger(d.v) || d.v < 1 || !d.data || typeof d.data !== "object") return;
    const data = checked(d.data); // a file from before form 2 may hold micok: this phone keeps its own
    askOk(t_("imp_q"), t_("imp"), () => {
      try { for (const k of Object.keys(mine())) if (!OWN.includes(k)) localStorage.removeItem("hanam." + k); for (const [k, v] of Object.entries(data)) localStorage.setItem("hanam." + k, v); } catch {}
      location.replace(location.pathname + location.search);
    });
  }

  // the app as on its first day: progress, choices and recordings go, the reminder is turned off, and the language is asked again. Downloaded files stay
  async function resetApp() {
    const set = appSet();
    if (NATIVE && NATIVE.setReminder) NATIVE.setReminder(false, "20:00");
    if (NATIVE && NATIVE.setUpdate && set.update && set.update !== "wifi") NATIVE.setUpdate("wifi");
    await recs.clear();
    for (const k of Object.keys(mine())) ls.del(k);
    location.replace(location.pathname + (demo ? location.search : "")); // without ?lang=, which would skip the first screen
  }

  /* ---------- settings ---------- */
  const mb = n => n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toLocaleString(T.code, { maximumFractionDigits: 1 }) + " MB";
  const appSet = () => { try { return NATIVE && NATIVE.settings ? JSON.parse(NATIVE.settings()) : {}; } catch { return {}; } };
  let useNow = "…"; // the last known use, shown until it is measured again
  const useText = async () => { const u = await recs.usage(), el = $(".rec-use"); useNow = `${mb(u)} / ${mb(REC_BYTES)}`; if (el) el.textContent = useNow; };
  const canShareText = () => NATIVE ? !!NATIVE.shareText : !!navigator.share; // the app shares plain text from 1.5 on
  function shareApp() {
    const text = t_("share_app_text");
    if (NATIVE && NATIVE.shareText) { NATIVE.shareText(`${text}\n${STORE_URL}`); return; }
    navigator.share({ text, url: STORE_URL }).catch(() => {});
  }
  /* ---------- how to use: what a learner wants to do, one folded card each; the first two are done in order, so their steps are numbered ---------- */
  function guide() {
    const ko = x => `<span lang="ko">${x}</span>`, open = k => t_("g_open", { x: t_(k) });
    const go = goOn().href; // the sentence to go on with
    // a card: its colour and icon, title, steps [chip, chip content, name as on the button, one line], the other buttons of that screen, where its button goes
    const cards = [
      [I.mic, "g1", [["round", I.play, t_("step_1"), t_("g1a")], ["", I.mic, t_("record"), t_("g1b")], ["", I.cmp, t_("compare"), t_("g1c")],
          ["line", I.check, `${t_("j_same")} · ${t_("j_not")}`, t_("g1d", { a: t_("j_same"), b: t_("j_not"), r: t_("q_review") }).replace("|", "<br>")]],
        [[I.eye, "hide_hints"], [I.list, "list"], [I.mark, "save"], [`<span class="dd-b">1×${I.down}</span>`, "speed"], [I.loop, "repeat"], [I.cont, "autoplay"], [I.bulb, "tip"], [I.help, "rules_t"]], go, t_("g1_go")],
      [I.wave, "g2", [["ghost", I.wave, t_("q_sounds"), t_("g2a", { x: ko(PAIRS[0].title) })], ["round", I.play, t_("listen_choose"), t_("g2b", { n: ROUND })], ["green", I.check, t_("g2c_t"), t_("g2c")], ["", I.mic, t_("listen_repeat"), t_("g2d")]],
        null, "#/practice/sounds", open("q_sounds")],
      [I.hangul, "g3", [["ghost", `<b lang="ko">ㄱ</b>`, t_("g3a_t"), t_("g3a", { x: ko("ㅏ") })], ["ghost", "<small>g/k</small>", t_("g3b_t"), t_("g3b")]], null, "#/hangul", open("hangul_t")],
      [I.cards, "q_review", [["ghost", I.cards, t_("q_review"), t_("g4a", { n: 5, b: t_("j_not") })], ["ghost", I.eyeOff, t_("g4b_t"), t_("g4b")]], null, reviewSet().length ? "#/review" : go, open("q_review")],
      [I.mark, "g5", [["ghost", I.mark, t_("save"), t_("g5a")], ["ghost", I.list, t_("nav_saved"), t_("g5b", { a: t_("saved_sentences"), b: t_("saved_recordings") })], ["ghost", I.mic, t_("s_recordings"), t_("g5c", { mb: mb(REC_BYTES) })]], null, "#/saved", open("nav_saved")],
      [I.chart, "g6", [["ghost", I.check, t_("goal"), t_("g6a", { n: GOAL, h: t_("nav_home") })], ["ghost", I.chart, t_("nav_learning"), t_("g6b")], NATIVE && ["ghost", I.bell, t_("s_remind"), t_("g6c", { s: t_("settings") })]], null, "#/learning", open("nav_learning")],
      [I.chat, "ask", [["ghost", I.chat, t_("ask_start"), t_("g7a", { apps: feedback().map(x => esc(x.app)).join(" · ") })], ["ghost", I.share, t_("share"), t_("g7b")], ["ghost", I.clock, t_("g7c_t"), t_("g7c")]], null, "#/ask", open("ask")],
      [I.aa, "g8", [["ghost", I.gear, t_("settings"), t_("g8a")], ["ghost", I.trans, t_("s_show_tr"), t_("g8b")], T.read && ["ghost", I.speaker, t_("s_show_read"), t_("g8r")], ["ghost", I.aa, t_("s_show_rom"), t_("g8c")],
          ["ghost", I.speaker, t_("s_audio"), t_("g8d")], ["ghost", I.share, t_("exp"), t_("g8e")]], null, "#/settings", open("settings")],
    ];
    app.innerHTML = `${subTop("#/settings", t_("s_guide"))}<div class="ug">${cards.map(([ic, k, steps, others, to, text], n) => `<details><summary><span class="k${n + 1}">${ic}</span><b>${t_(k)}</b>${I.down}</summary>
      <ol class="ug-s${n < 2 ? "" : " flat"}">${steps.filter(Boolean).map(([c, chip, b, line], i) => `<li><span class="ug-k ${c}">${n < 2 ? `<i>${i + 1}</i>` : ""}${chip}</span><span class="ug-t"><b>${b}</b><small>${line}</small></span></li>`).join("")}</ol>
      ${others ? `<div class="ug-o"><h3>${t_("g_other")}</h3><ul>${others.map(([c, key]) => `<li>${c}${t_(key)}</li>`).join("")}</ul></div>` : ""}
      <div class="ug-go"><a class="btn" href="${to}">${text}${I.arrow}</a></div></details>`).join("")}</div>`;
  }
  function settings(page) {
    const set = appSet(), canImport = !NATIVE || !!NATIVE.saveFile; // the app picks files from 1.4 on
    const link = (href, ic, text, val = "") => `<a href="${href}">${ic}<b>${text}</b><em${val ? ' class="rec-use"' : ""}>${val}</em>${I.fwd}</a>`;
    const tog = (k, on, ic, text) => `<label>${ic}<b>${text}</b><input type="checkbox" role="switch" class="sw" data-set="${k}"${on ? " checked" : ""}></label>`;
    const sub = (title, html) => { app.innerHTML = `${subTop("#/settings", title)}<div class="s-page">${html}</div>`; };
    if (page === "recordings") { sub(t_("s_recordings"), `<p class="big rec-use">${useNow}</p><p>${t_("s_rec_note")}</p><a class="btn line" href="#/saved/rec">${t_("saved_recordings")}</a><button class="txt" data-clear>${t_("s_rec_clear")}</button>`); useText(); return; }
    if (page === "about") {
      const inside = [t_("about_n1", { s: TOPICS.length, c: C.cats.length, g: C.groups.length }), t_("about_n2", { n: PAIRS.length }), LANGS.map(l => l.name).join(" · ")];
      sub(t_("s_about_app"), `<p>${t_("about_1")}</p><p class="ab-k">${t_("about_free")}</p><p>${t_("about_why")}</p>
        <h2>${t_("about_in")}</h2><ul class="ab-l">${inside.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
        <h2>${t_("about_how")}</h2><ol class="ab-l">${["about_h1", "about_h2", "about_h3"].map(k => `<li>${t_(k)}</li>`).join("")}</ol>`);
      return;
    }
    if (page === "guide") { guide(); return; }
    if (page === "language") { sub(t_("s_app_lang"), `<div class="box ln-b" aria-live="polite">${langRows()}</div>`); return; }
    if (page === "privacy") { sub(t_("s_privacy"), `<p>${t_("priv_1")}</p><p>${t_("priv_2")}</p>`); return; }
    if (page === "credits") { sub(t_("s_credits"), ["cred_voice", "cred_art", "cred_font"].map(k => `<p>${t_(k)}</p>`).join("")); return; }
    app.innerHTML = `${subTop("#/", t_("settings"))}<div class="set">
      <h2>${t_("s_lang_display")}</h2><div class="box"><a href="#/settings/language">${I.globe}<b>${t_("s_app_lang")}</b><em>${T.name}</em>${I.fwd}</a>
        ${tog("tr", show.tr, I.trans, t_("s_show_tr"))}${T.read ? tog("read", show.read, I.speaker, t_("s_show_read")) : ""}${tog("rom", show.rom, I.aa, t_("s_show_rom"))}</div>
      <h2>${t_("s_practice")}</h2><div class="box"><div class="it">${I.speaker}<b>${t_("s_audio")}</b>${rateSel("data-srate")}</div>
        ${NATIVE ? `${tog("remind", set.remind, I.bell, t_("s_remind"))}<div class="it sub"${set.remind ? "" : " hidden"}><b>${t_("s_remind_time")}</b><input type="time" data-set="time" value="${esc(set.time || "20:00")}" hidden><button type="button" class="dd-b" data-time aria-haspopup="dialog" aria-label="${t_("s_remind_time")}"><span>${esc(set.time || "20:00")}</span>${I.down}</button></div>` : ""}</div>
      <h2>${t_("s_storage")}</h2><div class="box">${link("#/settings/recordings", I.mic, t_("s_recordings"), useNow)}
        ${NATIVE && set.update ? `<div class="it dl">${I.dl}<b>${t_("s_downloads")}</b>${sel('data-set="update"', UPDATES.map(v => [v, t_("up_" + v)]), set.update, t_("s_downloads"))}</div>` : ""}
        <button data-exp>${I.share}<b>${t_("exp")}</b>${I.fwd}</button>${canImport ? `<button data-imp>${I.doc}<b>${t_("imp")}</b>${I.fwd}</button>` : ""}
        <button data-reset>${I.retry}<b>${t_("reset")}</b>${I.fwd}</button></div>
      ${canImport ? `<input type="file" accept=".json,application/json" data-impf hidden>` : ""}
      <h2>${t_("s_about")}</h2><div class="box">${link("#/settings/guide", I.help, t_("s_guide"))}${link("#/settings/about", I.info, t_("s_about_app"))}${STORE_URL && canShareText() ? `<button data-shareapp>${I.share}<b>${t_("s_share")}</b>${I.fwd}</button>` : ""}${DONATE_URL ? `<a href="${esc(DONATE_URL)}" target="_blank" rel="noopener">${I.heart}<b>${t_("s_support")}</b>${I.out}</a>` : ""}${link("#/settings/privacy", I.shield, t_("s_privacy"))}${link("#/settings/credits", I.doc, t_("s_credits"))}</div>
      ${NATIVE && set.version ? `<p class="ver">${BRAND} ${esc(set.version)}</p>` : ""}</div>`;
    useText();
  }

  /* ---------- languages: the list in settings, and the first screen ---------- */
  // on the right of a language, without words so that it reads in any language: the one in use, one on this phone, one to download, one on its way, one that did not arrive
  const LN = { on: `<i class="ln-o on">${I.check}</i>`, have: `<i class="ln-o"></i>`, get: `<i class="ln-g">${I.dl}</i>`, load: `<i class="ln-sp"></i>`, fail: `<i class="ln-g">${I.retry}</i>` };
  const langRow = (l, st, small, attrs) => `<button class="ln ${st}" data-ln="${l.code}" ${attrs}><span class="ln-t"><b lang="${l.code}">${l.name}</b>${small ? `<small>${small}</small>` : ""}</span>${LN[st]}</button>`;
  const langSt = {}; // code -> "load" | "fail"
  const langRows = () => LANGS.map(l => {
    const st = l.code === T.code ? "on" : langSt[l.code] || (onPhone(l) ? "have" : "get"), kb = `${((C.langs || {})[l.code] || {}).kb} KB`;
    // sizes only where languages are downloaded
    const small = st === "load" ? t_("first_load") : st === "fail" ? t_("ln_fail") : !FETCHES ? "" : st === "get" ? kb : `${t_("ln_have")} · ${kb}`;
    return langRow(l, st, small, st === "on" ? `aria-current="true"` : st === "get" ? `aria-label="${l.name}, ${kb}, ${t_("ln_get")}"` : "");
  }).join("");
  const drawLangs = () => { const b = $(".ln-b"); if (b && !first) morphKids(b, nodes(langRows())); };
  async function langTap(l) { // in settings: a language not on this phone is downloaded, on any network; one that is here becomes the app's
    if (l.code === T.code || langSt[l.code] === "load") return;
    const get = FETCHES && (langSt[l.code] === "fail" || !onPhone(l));
    langSt[l.code] = "load"; drawLangs();
    try { await (get ? fetchLang(l) : switchLang(l)); delete langSt[l.code]; } catch { langSt[l.code] = "fail"; }
    drawLangs();
  }
  // the first screen: a new person picks a language; also shown while the app downloads the chosen one, when an update no longer carries it
  let first = null; // {on: the code picked, st: "" | "load" | "fail"}; null once the app is open
  function drawFirst() { // in the language picked, with the few words that come with the content
    const W = C.langs || {}; T = { code: first.on, ui: W[first.on] || W.en || {} }; BRAND = T.ui.brand; document.documentElement.lang = T.code;
    document.body.className = "v-first";
    const failed = first.st === "fail", rows = LANGS.map(l => { const on = l.code === first.on; return langRow(l, on ? "on" : "have", "", `role="radio" aria-checked="${on}"`); }).join("");
    const go = first.st === "load" ? `<button class="btn" data-lngo aria-disabled="true">${LN.load}${t_("first_load")}</button>` : `<button class="btn" data-lngo>${failed ? I.retry + t_("first_again") : t_("first_go") + I.arrow}</button>`;
    morphKids($(".top"), nodes(`<span class="logo">${logo()}</span>`));
    morphKids(app, nodes(`<section class="lv-page"><h1 class="lv-h" id="lv-h">${t_("first_h")}</h1><div class="box ln-b" role="radiogroup" aria-labelledby="lv-h">${rows}</div>
      ${failed ? `<p class="ln-e" role="alert">${I.alert}<span>${t_("first_fail")}</span></p>` : `<p class="lv-note">${t_("first_note")}</p>`}</section>
      <div class="dock"><div class="acts">${go}</div>${failed && first.on !== "en" ? `<button class="skip" data-lnen>${t_("first_en")}</button>` : ""}</div>`));
  }
  async function firstGo(l, keep) { // the language is downloaded if need be, then the app opens in it. keep: it is the chosen one from now on
    const me = first = { on: l.code, st: "load" }; drawFirst();
    let L; try { L = await ready(l); } catch { if (first === me) { me.st = "fail"; drawFirst(); } return; }
    if (first !== me) return; // another one was picked meanwhile
    if (keep || !ls.get("lang")) ls.set("lang", l.code);
    openApp(L);
  }
  function openApp(L) { first = null; useLang(L); $(".top").innerHTML = topHtml(); $(".nav").innerHTML = navHtml(); route(); }

  /* ---------- header, bottom menu, sheets ---------- */
  const logo = () => `<img src="${$("link[data-logo]").getAttribute("href")}" alt=""><b>${BRAND}</b>`;
  const topHtml = () => `<a class="logo" href="#/">${logo()}</a><a class="ib" href="#/search" aria-label="${t_("search")}">${I.search}</a><a class="ib" href="#/settings" aria-label="${t_("settings")}">${I.gear}</a>`;
  const navHtml = () => [["", I.home, "home"], ["practice", I.book, "practice"], ["saved", I.mark, "saved"], ["learning", I.chart, "learning"], ["ask", I.chat, "ask"]].map(([h, ic, k]) => `<a href="#/${h}" data-nav="${k}">${ic}<span>${t_(k === "ask" ? k : "nav_" + k)}</span></a>`).join("");
  let box = null, after = null; // the open sheet; the phone's back button closes it first
  function sheet(title, html) {
    box = document.createElement("dialog"); box.className = "sheet"; box.setAttribute("aria-label", title);
    box.innerHTML = `<div class="sh-h"><h2>${title}</h2><button class="ib" data-close aria-label="${t_("close")}">${I.close}</button></div><div class="sh-b" tabindex="-1">${html}</div>`;
    box.addEventListener("click", e => { if (e.target === box || e.target.closest("[data-close]")) closeSheet(); });
    box.addEventListener("cancel", e => { e.preventDefault(); closeSheet(); });
    document.body.append(box); box.showModal(); $(".sh-b", box).focus();
    history.pushState({ sheet: 1 }, "");
  }
  function closeSheet(then) { if (!box) return; after = then || null; history.back(); }
  function dropSheet() { if (!box) return; box.close(); box.remove(); box = null; const f = after; after = null; if (f) f(); }
  window.addEventListener("popstate", dropSheet);
  // the phone's back button in the app (MainActivity calls this): an open sheet closes, a page goes to its parent
  // the way its own back arrow does, a main tab goes home, and home always asks before closing the app
  let quit = null;
  window.hanamBack = () => {
    if (quit) closeQuit();
    else if (box) closeSheet();
    else if (first || here() === "#/") openQuit();
    else if ($("[data-back]")) $("[data-back]").click();
    else { trail.length = 0; location.replace("#/"); }
    return "ok";
  };
  function openQuit(msg, ok) { // closing the app, or another question with the same small dialog (msg, ok)
    closeQuit(); quit = document.createElement("dialog"); quit.className = "quit";
    quit.innerHTML = `<p>${msg || t_("quit_q")}</p><div><button class="btn line" data-quit="0">${t_("cancel")}</button><button class="btn" data-quit="1">${ok || t_("close")}</button></div>`;
    quit.addEventListener("click", e => { const b = e.target.closest("[data-quit]"); if (!b && e.target !== quit) return; if (!msg && b && b.dataset.quit === "1" && NATIVE && NATIVE.exit) NATIVE.exit(); closeQuit(); });
    quit.addEventListener("cancel", e => { e.preventDefault(); closeQuit(); });
    document.body.append(quit); quit.showModal();
  }
  function askOk(msg, ok, then) {
    openQuit(msg, ok); quit.addEventListener("click", e => { const b = e.target.closest("[data-quit]"); if (b && b.dataset.quit === "1") then(); });
  }
  function closeQuit() { if (!quit) return; quit.close(); quit.remove(); quit = null; }
  const openRules = () => sheet(t_("rules_t"), (T.rules || langs.en.rules).map(sec => `<section class="rules"><h3>${esc(sec.h)}</h3><ul>${sec.items.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join(""));

  /* ---------- routes ---------- */
  const trail = []; // pages visited, so a back arrow goes back instead of adding a page
  function route() {
    if (first) return drawFirst(); // no page before the language
    contStop(); stopAll(); stopRec(); stopMine(); if (view) clearTimeout(view.timer); quiz = null; qAudio.pause(); sayAudio.pause(); dropSheet();
    const h = here();
    // a new learner (nothing practised, nothing opened) starts First steps
    if (h === "#/" && FS_ALL.length && !demo && !ls.get("guided") && !ls.get("last") && !store.get("done").length && !Object.keys(log.get()).length) {
      ls.set("guided", "1"); ls.set("course", "first"); location.replace(`#/first/${fsUp()}`); return;
    }
    if (trail[trail.length - 2] === h) trail.pop(); else if (trail[trail.length - 1] !== h) trail.push(h);
    draw(h);
    window.scrollTo(0, 0);
    if (view) paint();
  }
  function draw(h) { // the page for this address
    const [, a, b, c] = h.slice(1).split("/"), favs = a === "fav" ? store.get("fav").slice().reverse().map(sent).filter(Boolean) : [];
    view = null; let nav = "home", bare = true;
    if (a === "c" && C.cats.some(x => x.id === b)) { const k = C.cats.find(x => x.id === b); study({ title: esc(k.tr), items: byCat(b), base: `#/c/${b}`, back: `#/g/${k.group}`, sel: +c, cat: b }); }
    else if ((a === "first" || a === "free") && FS_ALL.includes(+b)) study({ title: t_("fs"), items: FS_ALL.map(sent), base: `#/${a}`, back: "#/first", sel: +b, fs: true, g: a === "first" ? "listen" : null }); // guided, or the ordinary page over the same twelve
    else if ((a === "first" || a === "free") && FS_ALL.length) fsList();
    else if (a === "review" && reviewSet().length) study({ title: t_("q_review"), items: reviewSet().map(sent), base: "#/review", back: "#/", sel: +b, hide: true, inOrder: true });
    else if (a === "hangul") hangul();
    else if (favs.length) study({ title: t_("nav_saved"), items: favs, base: "#/fav", back: "#/saved", sel: +b });
    else if (a === "am" && b) amView(b, c);
    else if (a === "search") { let q = b || ""; try { q = decodeURIComponent(q); } catch {} search(q); }
    else if (a === "settings" || a === "info") settings(b);
    else {
      bare = false;
      if (a === "practice") { nav = a; practice(b === "sounds"); }
      else if (a === "g") { nav = "practice"; group(b); }
      else if (a === "saved" || a === "fav") { nav = "saved"; saved(b === "rec"); }
      else if (a === "learning") { nav = a; learning(); }
      else if (a === "ask") { nav = a; ask(); }
      else home();
    }
    document.body.className = `v-${a === "first" ? "fs" : a || "home"}${bare ? " bare" : ""}${view && !view.mini ? " v-study" : ""}`;
    document.querySelectorAll("[data-nav]").forEach(el => { const on = el.dataset.nav === nav; el.classList.toggle("on", on); on ? el.setAttribute("aria-current", "page") : el.removeAttribute("aria-current"); });
  }

  /* ---------- another language without reloading: the page is drawn again off screen, and only what differs changes on screen ---------- */
  let relang = null; // while switching: what the new drawing goes on with (the sentence on screen, the quiz)
  function morph(a, b) { // make a look like b, keeping a's nodes where they match (pictures, drawn waveforms, playing state)
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    if (a.nodeName === "CANVAS") return;
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if (a.nodeName === "INPUT" && (a.type === "checkbox" || a.type === "radio")) a.checked = b.checked;
    morphKids(a, [...b.childNodes]);
  }
  function morphKids(a, kids) { const old = [...a.childNodes]; kids.forEach((k, i) => old[i] ? morph(old[i], k) : a.append(k)); for (let i = kids.length; i < old.length; i++) old[i].remove(); }
  const nodes = html => { const t = document.createElement("template"); t.innerHTML = html; return [...t.content.childNodes]; };
  let turning = null; // the language being switched to: the last one tapped counts
  async function switchLang(l) {
    turning = l; const L = await ready(l); if (turning !== l) return;
    ls.set("lang", l.code); useLang(L);
    const y = window.scrollY, old = [...app.childNodes];
    relang = { quiz, view: view && !view.mini ? view : null };
    try {
      morphKids($(".top"), nodes(topHtml())); morphKids($(".nav"), nodes(navHtml()));
      draw(here());
      const fresh = [...app.childNodes]; app.replaceChildren(...old); morphKids(app, fresh);
    } finally { relang = null; }
    window.scrollTo(0, y);
    if (view) { watch(); setPlay(loaded === curUrl() && !audio.paused); paint(); }
  }

  /* ---------- sound shapes: loudness every 10 ms, and where the voice starts and ends ---------- */
  const DT = 0.01;
  const decodeBuf = b => new Promise((res, rej) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 2, 44100).decodeAudioData(b, res, rej)?.catch(() => {})); // the callbacks already report a failure
  function shapeOf(buf) {
    const d = buf.getChannelData(0), F = Math.max(1, Math.round(buf.sampleRate * DT)), n = Math.max(1, Math.floor(d.length / F)), env = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * F, e = Math.min(d.length, j + F); j < e; j++) { const v = Math.abs(d[j]); if (v > m) m = v; } env[i] = m; }
    const top = env.reduce((a, v) => Math.max(a, v), 0) || 1;
    for (let i = 0; i < n; i++) env[i] /= top;
    let on = env.findIndex(v => v > .08), off = n - 1;
    if (on < 0) on = 0;
    while (off > on && env[off] <= .08) off--;
    return { env, dur: buf.duration, a: Math.max(0, on - 5) * DT, b: Math.min(n, off + 6) * DT, on: on * DT };
  }

  /* ---------- audio + waveform ---------- */
  const audio = new Audio();
  let loaded = ""; // file now in the shared audio element
  const curUrl = () => { if (!view) return ""; const s = view.items.find(x => x.id === view.sel); return src(s ? aud(s) : view.sel, file()); };
  const dur = () => loaded === curUrl() && isFinite(audio.duration) && audio.duration ? audio.duration : wave ? wave.dur : 0;
  function setPlay(on) { // the round button beside the waveform, and the big one of the guided page
    const b = $(".detail .play"), g = $(".dock [data-act=play] .ic"); if (b && !b.classList.contains("gap")) b.querySelector(".ic").innerHTML = on ? I.pause : I.play; if (g) g.innerHTML = on ? I.pause : I.play;
  }
  function stopAll() { audio.pause(); loaded = ""; setPlay(false); }
  function ensure() { const u = curUrl(); if (loaded !== u) { audio.src = u; loaded = u; } audio.defaultPlaybackRate = audio.playbackRate = pr(); audio.loop = looping(); }
  const looping = () => opt.loop && !(view && (view.mini || view.g)); // the repeat button is on the ordinary page only
  function hear() { // the original, on from where it was stopped or from its start
    stopMine(); if (view.added) { view.added = null; $(".detail .added").remove(); }
    const p = view.p; if (loaded !== curUrl()) { ensure(); if (p > 0 && p < 1) seekTo(p); } else ensure();
    audio.play().catch(() => setPlay(false)); setPlay(true);
  }
  const realDur = () => dur() / pr(); // how long it sounds at the chosen rate
  function seekTo(p) {
    view.p = Math.min(1, Math.max(0, p)); ensure();
    const set = () => { if (isFinite(audio.duration)) audio.currentTime = view.p * audio.duration; };
    audio.readyState >= 1 ? set() : audio.addEventListener("loadedmetadata", set, { once: true });
    paint();
  }
  // the real recording drawn as bars; the played part turns red
  const shapes = new Map(); // url -> promise of shape
  let wave = null; // shape of the file on screen
  function shapeOfUrl(url) {
    if (!shapes.has(url)) shapes.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(decodeBuf).then(shapeOf).catch(e => { shapes.delete(url); throw e; })); // one that did not come is asked for again
    return shapes.get(url);
  }
  function loadWave() {
    wave = null; const id = view.sel, url = curUrl();
    paint();
    shapeOfUrl(url).then(w => { if (curUrl() !== url) return; wave = w; const b = $(".detail .wave"); if (b) { b.hidden = false; $(".detail .seek").hidden = true; } paint(); })
      .catch(() => { // no waveform: fall back to a plain slider
        if (curUrl() !== url) return;
        const w = $(".detail .wave"); if (!w) return; w.hidden = true; $(".detail .seek").hidden = false;
        const a = new Audio(); a.preload = "metadata";
        a.onloadedmetadata = () => { if (curUrl() === url && view.sel === id) { wave = { env: null, dur: a.duration, on: 0 }; paint(); } };
        a.src = url;
      });
  }
  const ACC = "#B33F2C", DIM = "#B9A68F", ME = "#68794E", ME_DIM = "#B9C2A6";
  // one time line for both rows: my voice starts where the sample voice starts
  function line() {
    const d = realDur(), t = onTake();
    if (!t || !t.shape) return { T: d, off: 0 };
    const off = (wave ? wave.on / pr() : 0) - (t.shape.on - t.shape.a);
    return { T: Math.max(d, off + (t.shape.b - t.shape.a)), off };
  }
  function bars(box, T, from, env, upTo, on, off, k = 1) { // k: seconds of the file per second on the line
    const cv = box.firstElementChild, { width: w, height: h } = box.getBoundingClientRect(), r = window.devicePixelRatio || 1;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const g = cv.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    const bw = 3, gap = 2, n = Math.floor((w + gap) / (bw + gap)), x0 = (w - (n * (bw + gap) - gap)) / 2;
    const len = env ? env.length * DT : T * k;
    for (let i = 0; i < n; i++) {
      const t0 = (i / n * T - from) * k, t1 = ((i + 1) / n * T - from) * k; // time inside this sound
      if (T > 0 && (t1 <= 0 || t0 >= len)) continue; // outside the sound: no bar
      let a = 0;
      if (env) { const lo = Math.max(0, Math.floor(t0 / DT)), hi = Math.min(env.length, Math.max(lo + 1, Math.ceil(t1 / DT))); for (let j = lo; j < hi; j++) a = Math.max(a, env[j]); }
      const bh = Math.max(2, Math.pow(a, .8) * (h - 2)), x = x0 + i * (bw + gap);
      g.fillStyle = (i + .5) / n * T <= upTo ? on : off;
      g.beginPath(); g.roundRect ? g.roundRect(x, (h - bh) / 2, bw, bh, 1.5) : g.rect(x, (h - bh) / 2, bw, bh); g.fill();
    }
  }
  function paint() {
    if (!view || !$(".detail .wave")) return;
    const d = realDur(), playing = loaded === curUrl() && !audio.paused, mid = view.p > 0 && view.p < 1;
    $(".detail .time").textContent = playing || mid ? fmt(view.p * d) : fmtD(d);
    const sk = $(".detail .seek"); sk.value = view.p * 1000; sk.style.setProperty("--v", view.p * 100 + "%");
    const { T: len, off } = line(), t = onTake(), box = $(".detail .wave");
    if (!box.hidden) { box.setAttribute("aria-valuenow", Math.round(view.p * 100)); bars(box, len, 0, wave && wave.env, mid ? view.p * d : -1, ACC, DIM, pr()); }
    const me = $(".detail .wave.me"), on = mineAt >= 0;
    if (!me) return;
    $(".me-p .ic").innerHTML = on ? I.pause : I.play;
    if (!t || !t.shape) { $(".me-t").textContent = ""; return; }
    // my row: only the voiced part, placed on the same time line
    const env = t.shape.env.subarray(Math.round(t.shape.a / DT), Math.round(t.shape.b / DT));
    bars(me, len, off, env, on ? off + mineAt : 1e9, ME, ME_DIM);
    $(".me-t").textContent = on ? fmt(mineAt) : fmtD(t.shape.b - t.shape.a);
  }
  const ro = new ResizeObserver(() => paint());
  let raf = 0;
  function tick() {
    cancelAnimationFrame(raf);
    if (!view || loaded !== curUrl()) return;
    if (audio.duration) view.p = audio.currentTime / audio.duration;
    paint();
    if (!audio.paused) raf = requestAnimationFrame(tick);
  }
  ["play", "pause", "seeked", "loadedmetadata"].forEach(ev => audio.addEventListener(ev, tick));
  audio.addEventListener("ended", () => { if (!audio.loop) { setPlay(false); if (view) view.p = 0; } cancelAnimationFrame(raf); paint(); if (cont && !cont.gap) contGap(); else if (view && view.g === "listen" && loaded === curUrl()) gSay(); });
  audio.addEventListener("error", () => { if (!view || loaded !== curUrl()) return; loaded = ""; setPlay(false); if (view.g) gFail(); }); // forgotten, so that playing it again asks for it again

  /* ---------- continuous listening: each sentence twice, a pause to say it back, then the next ---------- */
  const CONT_TIMES = 2;
  const gapMs = () => Math.round((realDur() + 1) * 1000); // the sentence's length and one second more
  let cont = null; // {n: times played, gap: timer while the learner speaks}
  function contPlay() {
    if (!view) return;
    stopMine(); ensure(); audio.loop = false; audio.currentTime = 0; audio.play(); setPlay(true);
    awake(true);
  }
  function contGap() {
    const b = $(".detail .play"), ms = gapMs();
    if (b) { b.style.setProperty("--gap", ms + "ms"); b.classList.add("gap"); b.querySelector(".ic").innerHTML = I.mic; b.parentElement.classList.add("turn-on"); }
    cont.gap = setTimeout(() => {
      cont.gap = null; if (b) { b.classList.remove("gap"); b.parentElement.classList.remove("turn-on"); }
      if (cont.n < CONT_TIMES) { cont.n++; contPlay(); return; }
      const i = view.items.findIndex(s => s.id === view.sel);
      if (i >= view.items.length - 1) { contStop(); return; }
      cont.n = 1; select(view.items[i + 1].id, true); contPlay();
    }, ms);
  }
  function contStop() {
    if (!cont) return;
    clearTimeout(cont.gap); cont = null; awake(false);
    const b = $(".detail .play"); if (b) { b.classList.remove("gap"); b.parentElement.classList.remove("turn-on"); } setPlay(!audio.paused && loaded === curUrl());
  }
  let lock = null;
  function awake(on) { // keep the screen on while the sentences go by by themselves
    if (NATIVE && NATIVE.keepAwake) { NATIVE.keepAwake(!!on); return; }
    if (on && !lock && navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { lock = l; }).catch(() => {});
    if (!on && lock) { lock.release().catch(() => {}); lock = null; }
  }

  /* ---------- my recordings, kept on this device ---------- */
  const REC_MAX = 6, REC_BYTES = 50 * 1048576; // per sentence, and for all together; the oldest go first
  const recs = (() => {
    const memo = []; // ?demo, or no IndexedDB: kept for this visit only
    let dbp = null;
    const db = () => dbp || (dbp = new Promise((res, rej) => {
      if (demo || !window.indexedDB) return rej(new Error("no db"));
      const r = indexedDB.open("hanam", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("rec", { keyPath: "k", autoIncrement: true });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
    const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const os = mode => db().then(d => d.transaction("rec", mode).objectStore("rec"));
    const all = async () => { try { return await req((await os("readonly")).getAll()); } catch { return memo.slice(); } };
    const del = async k => { try { await req((await os("readwrite")).delete(k)); } catch { const i = memo.findIndex(r => r.k === k); if (i >= 0) memo.splice(i, 1); } };
    return {
      all,
      async of(sid) { return (await all()).filter(r => r.sid === sid).sort((a, b) => b.t - a.t); },
      async add(r) {
        try { r.k = await req((await os("readwrite")).add(r)); } catch { r.k = Date.now(); memo.push(r); }
        const list = await all(), drop = new Set(list.filter(x => x.sid === r.sid).sort((a, b) => b.t - a.t).slice(REC_MAX).map(x => x.k));
        let total = list.reduce((a, x) => a + (drop.has(x.k) ? 0 : x.size), 0);
        for (const x of list.slice().sort((a, b) => a.t - b.t)) { if (total <= REC_BYTES) break; if (!drop.has(x.k) && x.k !== r.k) { drop.add(x.k); total -= x.size; } }
        for (const k of drop) await del(k);
      },
      del,
      async clear() { try { await req((await os("readwrite")).clear()); } catch { memo.length = 0; } },
      async usage() { return (await all()).reduce((a, x) => a + x.size, 0); },
    };
  })();
  let takes = [], picked = null; // recordings of the sentence on screen, newest first; the one chosen
  const take = () => takes.find(r => r.k === picked) || null;
  async function loadTakes(id) {
    const list = await recs.of(id);
    if (!view || view.sel !== id) return;
    takes = list; picked = list.length ? list[0].k : null; if (view.g && !list.length && G_STEP[view.g] > 2) view.g = "rec"; // the last one deleted
    renderRec(); prepTake();
  }
  async function prepTake() { // decode the chosen recording once, for its waveform and for playing
    const t = take(); if (!t || t.buf) { paint(); return; }
    try { t.buf = await decodeBuf(await t.blob.arrayBuffer()); t.shape = shapeOf(t.buf); } catch { t.shape = null; t.bad = true; if (view && view.g) renderRec(); }
    paint();
  }
  const when = ms => {
    const d = new Date(ms), hm = d.toLocaleTimeString(T.code, { hour: "numeric", minute: "2-digit" });
    return d.toDateString() === new Date().toDateString() ? hm : `${d.toLocaleDateString(T.code, { month: "short", day: "numeric" })}, ${hm}`;
  };
  let rec = null; // {mr, id}
  async function toggleRec() {
    if (rec) { rec.mr.stop(); return; }
    const v = view, id = view.sel, was = mic; mic = null;
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { // the guided page goes on without; said in words when asked for again, and on the ordinary page (the app explains it itself)
      mic = mic || "no"; if (view === v && v.g) renderRec();
      if (!NATIVE && (!v.g || was)) alert(t_("no_mic"));
      return;
    }
    ls.set("micok", "1"); // the microphone is allowed: no need to explain it again
    // while the phone asked, the learner moved to another sentence or page, or a second tap already started recording
    if (view !== v || view.sel !== id || rec) { stream.getTracks().forEach(t => t.stop()); return; }
    contStop(); stopAll(); stopMine(); sayAudio.pause();
    const chunks = []; view.judge = null; if (v.g) { clearTimeout(v.timer); Object.assign(v, { g: "rec", run: null, err: null }); }
    let mr; try { mr = new MediaRecorder(stream, { audioBitsPerSecond: 48000 }); } catch { mr = new MediaRecorder(stream); }
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); rec = null;
      const blob = new Blob(chunks, { type: mr.mimeType });
      const r = { sid: id, t: Date.now(), type: mr.mimeType, size: blob.size, blob };
      await recs.add({ ...r }); // practised only once judged after comparing
      if (view === v && v.g && v.sel === id) { v.g = "cmp"; window.scrollTo(0, 0); }
      if (view && view.sel === id) await loadTakes(id); else renderRec();
    };
    const me = rec = { mr, id, t0: Date.now() }; mr.start(); renderRec();
    const clock = () => { if (rec !== me) return; const el = $(".rec-t"); if (el) el.textContent = fmt((Date.now() - me.t0) / 1000); setTimeout(clock, 250); };
    clock();
  }
  function stopRec() { if (rec && rec.mr.state === "recording") rec.mr.stop(); }
  // my recording plays through Web Audio, from where my voice starts to where it ends; true once it played to its end
  let actx = null, mineSrc = null, mineT0 = 0, mineAt = -1, mineRaf = 0;
  function playMine(t) {
    return new Promise(res => {
      stopAll(); stopMine();
      if (!t || !t.buf || !t.shape) return res(false);
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      actx.resume();
      const s = actx.createBufferSource(), { a, b } = t.shape;
      s.buffer = t.buf; s.connect(actx.destination);
      s.onended = () => { if (mineSrc === s) { mineSrc = null; mineAt = -1; paint(); } res(!s.cut); };
      s.start(0, a, b - a); mineSrc = s; mineT0 = actx.currentTime; mineAt = 0;
      const step = () => { if (mineSrc !== s) return; mineAt = actx.currentTime - mineT0; paint(); mineRaf = requestAnimationFrame(step); };
      step();
    });
  }
  function stopMine() { cancelAnimationFrame(mineRaf); if (mineSrc) { const s = mineSrc; mineSrc = null; s.cut = true; try { s.stop(); } catch {} } mineAt = -1; }
  function playSample() { // the sample once from the start, for comparing
    return new Promise(res => {
      stopMine(); ensure(); audio.loop = false; audio.currentTime = 0;
      const ev = ["ended", "pause", "error"], done = () => { ev.forEach(x => audio.removeEventListener(x, done)); audio.loop = looping(); res(audio.ended); };
      ev.forEach(x => audio.addEventListener(x, done));
      audio.play().catch(done); setPlay(true);
    });
  }
  async function compare() { // the sample, a short pause, my recording; the question only once both were heard to the end
    contStop(); sayAudio.pause();
    const v = view, id = v.sel, tk = take(); if (v.g) gTo("comparing");
    const run = v.run = {}, same = () => view === v && v.sel === id && v.run === run && take() === tk; // still this comparison
    if (tk && !tk.buf) await prepTake();
    let ok = same() && await playSample() && same();
    if (ok) { await new Promise(r => setTimeout(r, 450)); ok = same() && audio.paused && await playMine(tk) && same(); }
    if (!same()) return;
    if (v.g) gTo(ok ? "judge" : "cmp"); else if (ok) { v.judge = id; renderRec(); }
  }
  // the chosen recording as a small WAV file (16 kHz, mono), which messengers and phones all play
  async function wavOf(t) {
    const { a, b } = t.shape, sr = 16000, n = Math.max(1, Math.ceil((b - a) * sr));
    const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, n, sr), s = oc.createBufferSource();
    s.buffer = t.buf; s.connect(oc.destination); s.start(0, a, b - a);
    const d = (await oc.startRendering()).getChannelData(0), dv = new DataView(new ArrayBuffer(44 + d.length * 2));
    const str = (o, x) => [...x].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    str(0, "RIFF"); dv.setUint32(4, 36 + d.length * 2, true); str(8, "WAVEfmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); str(36, "data"); dv.setUint32(40, d.length * 2, true);
    for (let i = 0; i < d.length; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
    return new Blob([dv], { type: "audio/wav" });
  }
  async function send() {
    const t = take(); if (!t || !t.buf) return;
    const s = view.items.find(x => x.id === view.sel);
    const wav = await wavOf(t), name = `HanEum_${String(s.id).padStart(3, "0")}_${s.ko.replace(/[?!.,]/g, "").trim().replace(/\s+/g, "_")}.wav`;
    const text = `${s.ko} (${s.tr})`;
    if (NATIVE && NATIVE.share) {
      const b64 = await new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(",")[1]); f.readAsDataURL(wav); });
      NATIVE.share(b64, "audio/wav", name, text); return;
    }
    const f = new File([wav], name, { type: "audio/wav" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text }); } catch {} return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(wav); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ---------- events ---------- */
  document.addEventListener("click", e => {
    const on = q => e.target.closest(q);
    const bk = on("[data-back]");
    if (bk) { // a back arrow: the page before when it is the parent (in practice always), else the parent in its place
      e.preventDefault(); const to = bk.getAttribute("href");
      if (trail.length > 1 && (bk.dataset.back || trail[trail.length - 2] === to)) history.back(); else { trail.pop(); location.replace(to); }
      return;
    }
    const sw = on("a[data-swap]"); if (sw) { e.preventDefault(); if (!sw.classList.contains("on")) { trail.pop(); location.replace(sw.getAttribute("href")); } return; }
    const ln = on("[data-ln]"); if (ln) { // a language: on the first screen it is only picked, in settings downloaded or switched to
      const l = LANGS.find(x => x.code === ln.dataset.ln);
      if (!first) langTap(l); else if (l.code !== first.on) { first = { on: l.code, st: "" }; drawFirst(); }
      return;
    }
    if (on("[data-lngo]")) { if (first.st !== "load") firstGo(LANGS.find(l => l.code === first.on), true); return; }
    if (on("[data-lnen]")) { firstGo(EN); return; } // for now when another language was chosen before: that one is asked for again at the next start
    const dd = on("[data-dd]"); if (dd) return openDd(dd.previousElementSibling);
    const tb = on("[data-time]"); if (tb) return openTime(tb.previousElementSibling);
    const dv = on("[data-ddv]"); if (dv) { const f = ddFor, v = dv.dataset.ddv; closeSheet(() => setField(f, v)); return; }
    const tm = on("[data-tm]"); if (tm) { // the hour or the minute changes at once; the sheet stays open for the other
      const [h, m] = ddFor.value.split(":"), v = two(tm.dataset.v); setField(ddFor, tm.dataset.tm === "hour" ? `${v}:${m}` : `${h}:${v}`);
      for (const x of tm.parentElement.children) { x.classList.toggle("on", x === tm); x.setAttribute("aria-pressed", x === tm); } return; }
    if (on("[data-sclear]")) { const i = $("[data-search]"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.focus(); return; }
    if (on("[data-exp]")) return exportProgress();
    if (on("[data-imp]")) { const f = $("[data-impf]"); f.value = ""; f.click(); return; }
    const rm = on("[data-rem]"); if (rm) { // the reminder offered with the first goal: tomorrow at this time
      if (rm.dataset.rem === "1" && NATIVE && NATIVE.setReminder) { const d = new Date(); NATIVE.setReminder(true, `${two(d.getHours())}:${two(d.getMinutes())}`); }
      rm.closest(".gd-r").remove(); return;
    }
    const gd = on("[data-gd]"); if (gd) {
      const v = gd.dataset.gd;
      closeSheet(() => { // on in the sentence's topic; among First steps, where learning goes on
        if (v === "home") { location.hash = "#/"; return; } const cur = sent(+v), n = cur.cat && !(view && view.fs) && nextUp(cur);
        if (n && view && view.items.includes(n)) select(n.id); else location.hash = n ? at(n) : goOn().href;
      });
      return;
    }
    const fs = on("[data-fs]"); if (fs) { // First steps: its list, and the sheets at its ends
      const v = fs.dataset.fs, added = +fs.dataset.added || null;
      if (v === "start") { ls.set("course", "first"); ls.set("guided", "1"); location.hash = `#/first/${fsUp()}`; }
      else if (v === "leave") { ls.del("course"); draw(here()); window.scrollTo(0, 0); }
      else closeSheet(() => { if (v === "home" || v === "topic") location.hash = v === "home" ? "#/" : `#/c/${C.cats[0].id}`; else select(+v, false, added); });
      return;
    }
    if (on("[data-shareapp]")) { shareApp(); return; }
    if (on("[data-reset]")) { askOk(t_("reset_q"), t_("reset_ok"), resetApp); return; }
    if (on("[data-clear]")) { askOk(t_("s_rec_ask"), t_("delete"), () => recs.clear().then(useText)); return; }
    if (rec && view && view.g && on("[data-say], [data-rec]")) return; // nothing else sounds in a guided recording
    const rk = on("[data-rec]"); if (rk) { if (view) { stopAll(); stopMine(); } recs.all().then(l => { const r = l.find(x => x.k === +rk.dataset.rec); if (!r) return; URL.revokeObjectURL(sayAudio.src); sayAudio.src = URL.createObjectURL(r.blob); sayAudio.playbackRate = 1; sayAudio.play().catch(() => {}); }); return; }
    const say = on("[data-say]"); if (say) { if (view) { stopAll(); stopMine(); } sayAudio.src = src(pid(say.dataset.say), file()); sayAudio.defaultPlaybackRate = sayAudio.playbackRate = pr(); sayAudio.play().catch(() => {}); return; }
    if (quiz) {
      const q = on("[data-q], [data-qpick], [data-qm]"); if (!q) return;
      if (q.dataset.qpick !== undefined) quizPick(+q.dataset.qpick);
      else if (q.dataset.qm !== undefined) qPair(quiz.miss[+q.dataset.qm]);
      else if (q.dataset.q === "again") { qAudio.pause(); amView(quiz.p.id); window.scrollTo(0, 0); }
      else if (q.dataset.q === "next") quizNext(true);
      else if (!qAudio.paused) qAudio.pause(); else quizSay();
      return;
    }
    if (!view) return;
    const gb = on("[data-g]"); if (gb) { gAct(gb.dataset.g); return; }
    const dk = on("[data-delk]"); if (dk) { const id = view.sel; askOk(t_("del_take_q"), t_("delete"), async () => { sayAudio.pause(); await recs.del(+dk.dataset.delk); if (view && view.sel === id) loadTakes(id); }); return; }
    if (on("[data-rules]")) return openRules();
    if (on("[data-list]")) return openList();
    const pick = on("[data-pick]"); if (pick) { const id = pid(pick.dataset.pick); closeSheet(() => { if (id !== view.sel) select(id); }); return; }
    const t = on("[data-act]"); if (!t) return;
    const id = view.sel, i = view.items.findIndex(s => s.id === id);
    const modes = () => { for (const [c, v] of [[".o-loop", opt.loop], [".o-cont", opt.cont]]) { $(c).classList.toggle("on", v); $(c).setAttribute("aria-pressed", v); } };
    switch (t.dataset.act) {
      case "play":
        if (cont) { contStop(); audio.pause(); setPlay(false); break; }
        if (loaded === curUrl() && !audio.paused) { audio.pause(); setPlay(false); }
        else if (opt.cont && !view.mini && !view.g) { cont = { n: 1, gap: null }; contPlay(); }
        else { sayAudio.pause(); hear(); }
        break;
      case "hide": // in review only for this visit; elsewhere kept for the next sentences
        view.hide = !view.hide; if (view.base !== "#/review") opt.hide = view.hide;
        t.setAttribute("aria-pressed", view.hide); t.innerHTML = view.hide ? I.eyeOff : I.eye; renderDetail(); prepTake(); break;
      case "deltake": { const tk = take(); if (tk) askOk(t_("del_take_q"), t_("delete"), async () => { stopMine(); await recs.del(tk.k); if (view && view.sel === id) { if (view.g) { stopAll(); gTo("cmp"); } else view.judge = null; loadTakes(id); } }); break; }
      case "loop": opt.loop = !opt.loop; if (opt.loop && opt.cont) { opt.cont = false; contStop(); } audio.loop = opt.loop; modes(); break;
      case "cont": opt.cont = !opt.cont; if (opt.cont) { opt.loop = false; audio.loop = false; } else contStop(); modes(); break;
      case "fav": { const v = store.toggle("fav", id); rev = null; t.classList.toggle("on", v); t.setAttribute("aria-pressed", v); break; }
      case "done": if (store.get("done").includes(id)) setDone(id, false); else markDone(id); renderRec(); break;
      case "j0": case "j1": view.judge = null; judge(id, t.dataset.act === "j1"); renderRec(); break;
      case "prev": if (i > 0) select(view.items[i - 1].id); break;
      case "next": if (i < view.items.length - 1) select(view.items[i + 1].id); break;
      case "rec": // before the very first recording, what it is for, ahead of the phone's microphone question
        // marked seen once the microphone is allowed (toggleRec)
        if (!rec && !demo && !ls.get("micok")) { askOk(t_("mic_why"), t_("mic_ok"), toggleRec); break; }
        toggleRec(); break;
      case "mine": contStop(); if (mineSrc) { stopMine(); paint(); } else playMine(take()); break;
      case "compare": compare(); break;
      case "send": send(); break;
    }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.matches("[data-srate]")) { setRate(+el.value); return; }
    if (el.matches("[data-impf]")) { if (el.files[0]) importProgress(el.files[0]); return; }
    if (el.matches("[data-qrate]")) { setRate(+el.value); quizSay(); return; }
    if (el.matches("[data-take]")) { stopMine(); picked = +el.value; if (view.g) { stopAll(); gTo("cmp"); } else { view.judge = null; renderRec(); } prepTake(); return; } // another take: compare it again before judging
    if (el.matches("[data-rate]") && view) {
      const was = file(), playing = loaded && !audio.paused;
      setRate(+el.value);
      if (file() !== was) { stopAll(); loadWave(); if (playing) { ensure(); seekTo(view.p); audio.play(); setPlay(true); } }
      else { if (loaded) audio.defaultPlaybackRate = audio.playbackRate = pr(); paint(); }
      return;
    }
    const k = el.dataset.set; if (!k) return;
    if (k in show) { setShow(k, el.checked); return; }
    if (!NATIVE) return;
    if (k === "remind") { $("[data-set=time]").parentElement.hidden = !el.checked; if (NATIVE.setReminder) NATIVE.setReminder(el.checked, $("[data-set=time]").value); }
    else if (k === "time") { if (NATIVE.setReminder) NATIVE.setReminder(true, el.value); }
    else if (k === "update") { if (NATIVE.setUpdate) NATIVE.setUpdate(el.value); }
  });
  // the app answers here: notifications not allowed, a language downloaded or not, the microphone refused for good (from 1.7 on)
  window.hanamNative = msg => {
    if (!msg) return;
    if (asked[msg.lang]) asked[msg.lang](msg.ok);
    if (msg.remind === false) { const s = $("[data-set=remind]"); if (s) { s.checked = false; $("[data-set=time]").parentElement.hidden = true; } }
    if (msg.mic === false) { mic = "off"; micLeft = false; if (view && view.g) renderRec(); else askOk(`${t_("fs_mic_off")} ${t_("fs_mic_set")}`, t_("fs_open_set"), () => NATIVE.openSettings()); }
  };
  // back from the phone's settings: it can be tried again. The page is also out of sight for a moment while the phone asks, but that is before the answer "off"
  document.addEventListener("visibilitychange", () => {
    if (mic !== "off") return;
    if (document.hidden) micLeft = true; else if (micLeft) { mic = null; if (view && view.g) renderRec(); }
  });

  // drag on the waveform to move through the sentence
  document.addEventListener("pointerdown", e => {
    const w = e.target.closest(".detail .wave:not(.me)"); if (!w || !view || view.g && G_STEP[view.g] < 2) return;
    e.preventDefault(); w.focus(); w.setPointerCapture(e.pointerId);
    contStop(); if (view.g === "comparing") gAct("stop");
    const at = ev => { const r = w.getBoundingClientRect(), d = realDur(), len = line().T || d; seekTo(d ? (ev.clientX - r.left) / r.width * len / d : 0); };
    const up = () => { w.removeEventListener("pointermove", at); w.removeEventListener("pointerup", up); w.removeEventListener("pointercancel", up); };
    at(e); w.addEventListener("pointermove", at); w.addEventListener("pointerup", up); w.addEventListener("pointercancel", up);
  });
  document.addEventListener("input", e => {
    if (e.target.matches("[data-search]")) { $("[data-sclear]").hidden = !e.target.value; found(e.target.value); history.replaceState(history.state, "", "#/search/" + encodeURIComponent(e.target.value)); trail[trail.length - 1] = location.hash; }
    else if (e.target.matches(".seek") && view) seekTo(e.target.value / 1000);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.matches("[data-search]")) e.target.blur();
    else if (e.target.matches(".wave") && view && !(view.g && G_STEP[view.g] < 2) && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); seekTo(view.p + (e.key === "ArrowRight" ? .05 : -.05)); }
  });

  document.addEventListener("toggle", e => { // the guide: opening a card folds the others, and the opened one stays in view
    const d = e.target, l = d.parentElement; if (!d.open || !l || !l.classList.contains("ug")) return;
    for (const x of l.children) if (x !== d) x.open = false;
    d.scrollIntoView({ block: "nearest" });
  }, true);
  window.addEventListener("hashchange", route);

  /* ---------- start ---------- */
  if (asks) { first = { on: lang.code, st: "" }; drawFirst(); }
  else if (!onPhone(lang)) firstGo(lang);
  else {
    let L = null; try { L = await ready(lang); } catch {}
    if (L) openApp(L); else { first = { on: lang.code, st: "fail" }; drawFirst(); }
  }
})();
