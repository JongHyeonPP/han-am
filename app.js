(() => {
  const C = window.CONTENT;
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const qs = new URLSearchParams(location.search);
  const demo = qs.has("demo");
  // the Android app adds window.HanAmApp; ?demo&app fakes it for design screenshots
  const NATIVE = window.HanAmApp || (demo && qs.has("app") ? { fake: true, settings: () => '{"remind":true,"time":"20:00","cell":false,"update":"wifi","version":"1.2"}' } : null);
  const mem = { done: [1, 2], fav: [] }; // ?demo (design screenshots) keeps progress here instead of localStorage
  const store = {
    get(k) { if (demo) return [...mem[k]]; try { return JSON.parse(localStorage.getItem("hanam." + k)) || []; } catch { return []; } },
    set(k, v) { if (demo) mem[k] = v; else localStorage.setItem("hanam." + k, JSON.stringify(v)); },
    toggle(k, id) { const a = store.get(k); const i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); store.set(k, a); return i < 0; },
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byCat = id => C.sentences.filter(s => s.cat === id);
  const fmt = t => isFinite(t) ? `0:${String(Math.floor(t)).padStart(2, "0")}.${Math.floor((t % 1) * 10)}` : "0:00.0";
  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
  const AV = "3249ac02"; // version of the audio folder, filled in by .githooks/stamp.js
  const src = (id, speed) => typeof id === "string" ? `audio/w/${id}_${speed}.mp3?v=${AV}` : `audio/${String(id).padStart(3, "0")}_${speed}.mp3?v=${AV}`;
  const pid = v => /^\d+$/.test(v) ? +v : v; // ids in the page: numbers for sentences, w001 for words
  // the difficult sounds come after the groups as one more tab; each contrast is one card
  const PAIRS = C.pairs || [];
  const AM = { id: "am", vi: "Âm khó", ko: "어려운 소리", seal: "음" };
  const GROUPS = PAIRS.length ? [...C.groups, AM] : C.groups;
  const wordsOf = p => p.sets.flat();
  const glyph = t => esc(t).replace(/^받침 /, "<small>받침</small>");
  const matches = q => s => [s.ko, s.sound, s.read, s.vi].some(t => norm(t).includes(q));
  // where learners send a recording for free feedback; set once the owner gives the chat link
  // where learners send recordings for free feedback: a messenger shows once its link is filled in
  // the app 1.2 and later: how new content is fetched (older apps only have the mobile-data switch)
  const UPDATES = [["wifi", "Chỉ khi có Wi-Fi"], ["cell", "Wi-Fi và dữ liệu di động"], ["off", "Không tự động tải"]];
  const FEEDBACK = [{ app: "Zalo", url: "https://zaloapp.com/qr/p/i4j8rt47stfp?src=qr" }, { app: "KakaoTalk", url: "https://open.kakao.com/o/sGqDDP1i" }].filter(x => x.url);

  /* ---------- views ---------- */
  const I = {
    search: `<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>`,
    star: `<svg viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z"/></svg>`,
    play: `<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>`,
    pause: `<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>`,
    loop: `<svg viewBox="0 0 24 24"><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5l3 3"/></svg>`,
    cont: `<svg viewBox="0 0 24 24"><path d="M4 7h10M4 12h10M4 17h6"/><path d="M16 14.5v6l5-3z"/></svg>`,
    mic: `<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>`,
    mine: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M10 8.5v7l5.5-3.5z"/></svg>`,
    cmp: `<svg viewBox="0 0 24 24"><path d="M4 8h14l-3-3M20 16H6l3 3"/></svg>`,
    send: `<svg viewBox="0 0 24 24"><path d="M20.5 3.5L10 14M20.5 3.5l-6.5 17-4-6.5-6.5-4z"/></svg>`,
    back: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>`,
    fwd: `<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>`,
    down: `<svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6"/></svg>`,
    grid: `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg>`,
    help: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.3 2.2c-.6.3-1 .8-1 1.4v.5"/><circle class="dot" cx="12" cy="16.6" r=".4"/></svg>`,
    close: `<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`,
    speaker: `<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>`,
    chat: `<svg viewBox="0 0 24 24"><path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5h-2.5z"/></svg>`,
    ring: `<svg class="ring" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28"/></svg>`,
  };
  // progress as a brush stroke whose buds open as sentences are practised
  const PET = [0, 72, 144, 216, 288].map(a => `<ellipse class="b-pet" cx="0" cy="-5.6" rx="4.3" ry="5.9" transform="rotate(${a})"/>`).join("");
  const flower = open => `<svg viewBox="-12 -12 24 24">${open
    ? PET + `<circle class="b-ctr" cx="0" cy="0" r="2.9"/>`
    : `<path class="b-cal" d="M-2.6 3.2 Q0 6.4 2.6 3.2"/><ellipse class="b-bud" cx="0" cy="-.4" rx="3.6" ry="4.4"/>`}</svg>`;
  function bloom(done, total, label, n = 5) {
    const p = total ? done / total : 0;
    return `<div class="bloom">${label ? `<span>${label}</span>` : ""}<span class="b-track"><i style="clip-path:inset(0 ${(100 - p * 100).toFixed(1)}% 0 0)"></i>${
      Array.from({ length: n }, (_, i) => `<b style="left:${(i / (n - 1) * 100).toFixed(1)}%">${flower(p > 0 && i / (n - 1) <= p + 1e-9)}</b>`).join("")}</span></div>`;
  }
  // ‹ 1 2 3 › ; attr names what the buttons turn (list rows or category pages)
  function pager(pages, page, attr) {
    if (pages < 2) return "";
    return `<button ${attr}="${page - 1}"${page ? "" : " disabled"} aria-label="Trang trước">${I.back}</button>${
      Array.from({ length: pages }, (_, k) => `<button ${attr}="${k}"${k === page ? ' class="on" aria-current="page"' : ""}>${k + 1}</button>`).join("")
    }<button ${attr}="${page + 1}"${page < pages - 1 ? "" : " disabled"} aria-label="Trang sau">${I.fwd}</button>`;
  }

  /* home: one tab per group, its topics as a 3 x 2 page of drawings */
  const PER_SHELF = 6;
  const homeHash = (gid, page) => gid === C.groups[0].id && !page ? "#/" : `#/g/${gid}${page ? "/" + (page + 1) : ""}`;
  let shelf = null; // {gid, page}
  function pairCard(p) {
    const list = wordsOf(p), done = store.get("done").filter(id => list.some(w => w.id === id)).length;
    return `<a class="cat cat-am" href="#/am/${p.id}">
      <span class="pic glyph"><span>${glyph(p.title)}</span></span>
      <span class="vi">${esc(p.vi)}</span><span class="ko">${esc(p.ko)}</span>
      ${bloom(done, list.length, `${done}/${list.length} từ`, 3)}</a>`;
  }
  function catCard(c) {
    const list = byCat(c.id), done = store.get("done").filter(id => list.some(s => s.id === id)).length;
    const off = list.length === 0;
    return `<a class="cat cat-${c.id}" ${off ? "" : `href="#/c/${c.id}"`}>
      <span class="pic${c.img ? "" : " pic-none"}">${c.img ? `<img src="${c.img}" alt="" loading="lazy">` : ""}</span>
      <span class="vi">${esc(c.vi)}</span><span class="ko">${esc(c.ko)}</span>
      ${off ? "" : bloom(done, list.length, `${done}/${list.length} câu`, 3)}</a>`;
  }
  function allMenu() {
    return `<div class="all"><button class="all-b" data-all aria-expanded="false" aria-label="Tất cả">${I.grid}<span>Tất cả</span>${I.down}</button>
      <div class="all-m" hidden>${GROUPS.map(g => `<div class="all-g" data-g="${g.id}"><button class="all-h" data-allg aria-expanded="false">${esc(g.vi)}<small>${esc(g.ko)}</small>${I.down}</button><div class="all-l">${
        g === AM ? PAIRS.map(p => `<a href="#/am/${p.id}">${esc(p.title)}</a>`).join("") :
        C.cats.filter(c => c.group === g.id).map(c => byCat(c.id).length ? `<a href="#/c/${c.id}">${esc(c.vi)}</a>` : `<span>${esc(c.vi)}</span>`).join("")}</div></div>`).join("")}</div></div>`;
  }
  // on phones the menu shows the groups folded: one group open at a time, the one on screen first
  function openGroup(gid) {
    document.querySelectorAll(".all-g").forEach(g => { const on = g.dataset.g === gid; g.classList.toggle("open", on); g.firstElementChild.setAttribute("aria-expanded", on); });
  }
  function home(gid, page) {
    const total = C.sentences.length, done = store.get("done").length;
    const g = GROUPS.find(x => x.id === gid) || GROUPS[0];
    app.innerHTML = `
      <section class="hero"><h1>Nói tiếng Hàn <br>tự nhiên hơn</h1>
        <div class="ko-line">한국어를 더 자연스럽게</div>
        <p>Nghe giọng người Hàn, đọc theo phiên âm tiếng Việt, ghi âm và so sánh.</p>
        <div class="hero-row"><label class="search">${I.search}<input type="search" placeholder="Tìm câu tiếng Hàn hoặc tiếng Việt" data-search></label>
          ${bloom(done, total, `Đã luyện ${done}/${total} câu`)}</div>
      </section>
      <div class="tabs-w"><div class="tabs" role="tablist">${GROUPS.map(x => `<button class="tab" role="tab" data-tab="${x.id}"><span class="seal">${esc(x.seal)}</span>${esc(x.vi)}</button>`).join("")}</div>
        ${GROUPS.length >= 5 ? allMenu() : ""}</div>
      <section class="shelf"><div class="cats" role="tabpanel"></div><nav class="pager"></nav></section>`;
    showShelf(g.id, page || 0, 0);
  }
  // tabs that do not fit scroll sideways; an edge fades only while there are more tabs beyond it
  function fitTabs() {
    const t = $(".tabs"); if (!t) return;
    const over = t.scrollWidth > t.clientWidth + 1;
    t.classList.toggle("fl", over && t.scrollLeft > 1);
    t.classList.toggle("fr", over && t.scrollLeft < t.scrollWidth - t.clientWidth - 1);
  }
  function showTab() { // the chosen tab to the middle of the bar, without moving the page up or down
    const t = $(".tabs"), on = $(".tab.on");
    if (t && on) t.scrollLeft = on.offsetLeft - t.offsetLeft - (t.clientWidth - on.offsetWidth) / 2;
    fitTabs();
  }
  window.addEventListener("resize", fitTabs);
  document.addEventListener("scroll", e => { if (e.target.classList && e.target.classList.contains("tabs")) fitTabs(); }, true);
  if (document.fonts) document.fonts.ready.then(showTab); // tab widths change once the title font arrives
  function showShelf(gid, page, dir) {
    const am = gid === AM.id, cats = am ? PAIRS : C.cats.filter(c => c.group === gid), pages = Math.ceil(cats.length / PER_SHELF) || 1;
    page = Math.max(0, Math.min(page, pages - 1));
    shelf = { gid, page };
    document.querySelectorAll(".tab").forEach(t => { const on = t.dataset.tab === gid; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
    showTab();
    const box = $(".cats");
    box.innerHTML = cats.slice(page * PER_SHELF, (page + 1) * PER_SHELF).map(am ? pairCard : catCard).join("");
    box.classList.remove("turn-l", "turn-r"); void box.offsetWidth; // restart the page-turn
    if (dir) box.classList.add(dir > 0 ? "turn-r" : "turn-l");
    $(".shelf .pager").innerHTML = pager(pages, page, "data-spage");
    history.replaceState(null, "", homeHash(gid, page));
  }

  // a sideways swipe on the topic cards turns the page, and past the group's last page moves to the next group
  function shelfStep(d) {
    if (!shelf) return;
    const ids = GROUPS.map(g => g.id), gi = ids.indexOf(shelf.gid);
    const n = Math.ceil((shelf.gid === AM.id ? PAIRS.length : C.cats.filter(c => c.group === shelf.gid).length) / PER_SHELF) || 1;
    const page = shelf.page + d;
    if (page >= 0 && page < n) showShelf(shelf.gid, page, d);
    else if (gi + d >= 0 && gi + d < ids.length) showShelf(ids[gi + d], d > 0 ? 0 : 1e9, d); // showShelf keeps the page inside the group
  }
  let swipe = null;
  document.addEventListener("touchstart", e => { swipe = e.touches.length === 1 && e.target.closest(".shelf") ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y; swipe = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shelfStep(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* sentence pages: list on one side, the chosen sentence on the other */
  const PER = 6;
  let view = null; // {items, base, sel, page, q, p}
  const opt = { rate: 1, loop: false, cont: false }; // kept while moving between sentences
  // playback rate: at 0.7 and below the slow recording (read at about 0.7) is the base, so slow speeds stay natural
  const RATES = [0.5, 0.7, 0.85, 1, 1.25], SLOW = 0.7;
  try { const r = demo ? 1 : +localStorage.getItem("hanam.rate"); if (RATES.includes(r)) opt.rate = r; } catch {}
  const file = () => opt.rate <= SLOW ? "slow" : "normal";
  const pr = () => opt.rate / (file() === "slow" ? SLOW : 1); // playbackRate on that file
  function setRate(r) { opt.rate = r; if (!demo) try { localStorage.setItem("hanam.rate", r); } catch {} }
  const rateSel = attr => `<label class="rate"><span>Tốc độ</span><select ${attr} aria-label="Tốc độ">${RATES.map(r => `<option value="${r}"${r === opt.rate ? " selected" : ""}>${r.toLocaleString("vi-VN")}×</option>`).join("")}</select>${I.down}</label>`;
  function study(o) {
    view = { unit: "câu", ...o, page: 0, q: "", p: 0 };
    const head = `<a class="back" href="${o.back || "#/"}">${I.back}Chủ đề</a>
      <div class="study-h">${o.img ? `<img src="${o.img}" alt="">` : ""}${o.glyph ? `<span class="sh-glyph">${glyph(o.glyph)}</span>` : ""}<h1>${o.title}<small>${o.ko}</small></h1>${o.progress ? `<div class="sh-prog">${progress()}</div>` : ""}</div>${o.top || ""}`;
    if (!o.items.length) { app.innerHTML = head + `<p class="empty">${o.empty}</p>`; view = null; return; }
    const find = `Tìm ${view.unit}`;
    app.innerHTML = head + `<div class="study"><section class="detail"></section>
      <aside class="pick"><label class="find">${I.search}<input type="search" placeholder="${find}" data-find aria-label="${find}"></label><ul class="rows"></ul><nav class="pager"></nav></aside></div>`;
    const done = store.get("done");
    const first = o.items.find(s => s.id === o.sel) || o.items.find(s => !done.includes(s.id)) || o.items[0];
    select(first.id, false);
  }
  function progress() {
    const done = store.get("done").filter(id => view.items.some(s => s.id === id)).length;
    return bloom(done, view.items.length, `Đã luyện ${done}/${view.items.length} ${view.unit}`);
  }
  function select(id, fromList, keepRun) {
    if (!keepRun) contStop();
    stopAll(); stopRec(); stopMine();
    view.sel = id; view.p = 0; takes = []; picked = null;
    if (!view.q) view.page = Math.floor(view.items.findIndex(s => s.id === id) / PER);
    renderDetail(); renderList(); loadTakes(id);
    history.replaceState(null, "", `${view.base}/${id}`);
    if (fromList && matchMedia("(max-width:859px)").matches) $(".detail").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function renderDetail() {
    const s = view.items.find(x => x.id === view.sel), i = view.items.indexOf(s), n = view.items.length;
    const fav = store.get("fav").includes(s.id), done = store.get("done").includes(s.id), U = view.unit === "từ" ? "Từ" : "Câu";
    $(".detail").innerHTML = `<article class="s" data-id="${s.id}">
      <div class="d-top"><span class="d-n">${U} ${i + 1} / ${n}</span>${view.noStar ? "" : `<button class="star${fav ? " on" : ""}" data-act="fav" aria-label="Yêu thích">${I.star}</button>`}</div>
      <div class="ko">${esc(s.ko)}</div><div class="sound">${esc(s.sound)}</div><div class="rd">${esc(s.read)}<button class="rd-help" data-act="rules">${I.help}Cách đọc</button></div><div class="vi">${esc(s.vi)}</div>
      ${s.tip ? `<p class="tip"><b>Chú ý</b>${esc(s.tip)}</p>` : ""}
      <div class="player"><button class="play" data-act="play" aria-label="Phát">${I.ring}<span class="ic">${I.play}</span></button>
        <div class="track"><div class="wave" role="slider" tabindex="0" aria-label="Vị trí" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><canvas></canvas></div>
          <input class="seek" type="range" min="0" max="1000" value="0" aria-label="Vị trí" hidden></div>
        <span class="time"><span class="cur">0:00.0</span> / <span class="dur">0:00.0</span></span>
        <span class="me-l" hidden>Bạn</span><div class="wave me" hidden aria-hidden="true"><canvas></canvas></div><span class="time me-t" hidden></span></div>
      <div class="opts">${rateSel("data-rate")}
        <span class="sep"></span><div class="modes"><button class="loop${opt.loop ? " on" : ""}" data-act="loop">${I.loop}Lặp lại</button>
        <button class="loop cont${opt.cont ? " on" : ""}" data-act="cont">${I.cont}Liên tục</button></div></div>
      <div class="rec"></div>
      <div class="d-nav"><button class="nav" data-act="prev"${i ? "" : " disabled"}>${I.back}${U} trước</button>
        <button class="done${done ? " on" : ""}" data-act="done"><i>끝</i>Đã luyện</button>
        <button class="nav next" data-act="next"${i < n - 1 ? "" : " disabled"}>${U} sau${I.fwd}</button></div>
    </article>`;
    renderRec(); loadWave();
    ro.disconnect(); ro.observe($(".detail .wave"));
  }
  function renderList() {
    const q = norm(view.q.trim()), done = store.get("done");
    const list = q ? view.items.filter(matches(q)) : view.items;
    const pages = Math.ceil(list.length / PER) || 1;
    view.page = Math.min(view.page, pages - 1);
    $(".rows").innerHTML = list.slice(view.page * PER, (view.page + 1) * PER).map(s => {
      const on = s.id === view.sel;
      return `<li><button class="row${on ? " on" : ""}" data-pick="${s.id}"${on ? ' aria-current="true"' : ""}>
        <span class="r-t"><span class="ko">${esc(s.ko)}</span><span class="vi">${esc(s.vi)}</span></span>
        ${on ? `<span class="sp">${I.speaker}</span>` : ""}<i class="mk${done.includes(s.id) ? " on" : ""}">끝</i></button></li>`;
    }).join("") || `<li class="none">Không tìm thấy ${view.unit} nào.</li>`;
    $(".pick .pager").innerHTML = pager(pages, view.page, "data-page");
  }
  function catView(id, sel) {
    const c = C.cats.find(x => x.id === id); if (!c) return home();
    study({ img: c.img, title: esc(c.vi), ko: esc(c.ko), items: byCat(id), base: `#/c/${id}`, back: homeHash(c.group, 0), sel, progress: true, empty: "Chưa có câu nào." });
  }

  /* difficult sounds: hear one word of a set and pick it, or practise every word */
  function amView(id, wid) {
    const p = PAIRS.find(x => x.id === id); if (!p) return home(AM.id);
    const practise = !!wid, first = wordsOf(p)[0].id;
    const top = `<p class="tip am-tip"><b>Mẹo</b>${esc(p.tip)}</p>
      <div class="am-mode speed" role="tablist"><a href="#/am/${p.id}" role="tab"${practise ? "" : ' class="on" aria-selected="true"'}>Nghe và chọn</a><i></i><a href="#/am/${p.id}/${first}" role="tab"${practise ? ' class="on" aria-selected="true"' : ""}>Luyện từng từ</a></div>`;
    const o = { glyph: p.title, title: esc(p.vi), ko: esc(p.ko), base: `#/am/${p.id}`, back: homeHash(AM.id, Math.floor(PAIRS.indexOf(p) / PER_SHELF)), top, unit: "từ", noStar: true };
    if (practise) { study({ ...o, items: wordsOf(p), sel: pid(wid), progress: true }); return; }
    view = null;
    app.innerHTML = `<a class="back" href="${o.back}">${I.back}Chủ đề</a>
      <div class="study-h"><span class="sh-glyph">${glyph(p.title)}</span><h1>${o.title}<small>${o.ko}</small></h1></div>${top}
      <section class="quiz detail"><p class="q-ask">Bạn nghe thấy từ nào?</p>
        <div class="q-top"><button class="play" data-q="play" aria-label="Nghe">${I.ring}<span class="ic">${I.play}</span></button>
          ${rateSel("data-qrate")}</div>
        <div class="q-ch"></div><p class="q-res" aria-live="polite"></p>
        <div class="q-nav"><span class="q-score"></span><button class="q-next" data-q="next">Từ khác${I.fwd}</button></div></section>`;
    quiz = { p, order: shuffle(p.sets.map((_, i) => i)), k: -1, right: 0, n: 0, set: null, word: null, got: null };
    quizNext(false);
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let quiz = null;
  const qAudio = new Audio();
  qAudio.addEventListener("ended", () => qPlay(false));
  qAudio.addEventListener("pause", () => qPlay(false));
  function qPlay(on) { const b = $(".quiz .play .ic"); if (b) b.innerHTML = on ? I.pause : I.play; }
  function quizSay() { if (!quiz) return; qAudio.src = src(quiz.word.id, file()); qAudio.defaultPlaybackRate = qAudio.playbackRate = pr(); qAudio.play().then(() => qPlay(true)).catch(() => {}); }
  function quizNext(say) {
    quiz.k++; if (quiz.k && quiz.k % quiz.order.length === 0) shuffle(quiz.order);
    quiz.set = quiz.p.sets[quiz.order[quiz.k % quiz.order.length]];
    quiz.word = quiz.set[Math.floor(Math.random() * quiz.set.length)]; quiz.got = null;
    $(".q-ch").innerHTML = quiz.set.map((w, i) => `<button data-qpick="${i}"><span class="ko">${esc(w.ko)}</span><span class="rd">${esc(w.read)}</span><span class="vi">${esc(w.vi)}</span></button>`).join("");
    $(".q-res").textContent = ""; $(".q-next").hidden = true; quizScore();
    if (say) quizSay();
  }
  function quizScore() { $(".q-score").textContent = quiz.n ? `Đúng ${quiz.right}/${quiz.n}` : ""; }
  function quizPick(i) {
    if (quiz.got !== null) return;
    const w = quiz.set[i], ok = w === quiz.word; quiz.got = i; quiz.n++; if (ok) quiz.right++;
    document.querySelectorAll(".q-ch button").forEach((b, k) => { b.disabled = true; if (quiz.set[k] === quiz.word) b.classList.add("right"); else if (k === i) b.classList.add("wrong"); });
    $(".q-res").innerHTML = ok ? "Đúng rồi." : `Chưa đúng. Đó là <b>${esc(quiz.word.ko)}</b>.`;
    $(".q-res").className = "q-res " + (ok ? "ok" : "no"); $(".q-next").hidden = false; quizScore();
  }

  /* information: free feedback, settings, credits */
  const mb = n => n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " MB";
  function info() {
    let set = {}; try { set = NATIVE && NATIVE.settings ? JSON.parse(NATIVE.settings()) : {}; } catch { set = {}; }
    const sw = (k, on) => `<input type="checkbox" class="sw" data-set="${k}"${on ? " checked" : ""}>`;
    const apps = FEEDBACK.map(x => x.app).join(" hoặc ");
    app.innerHTML = `<a class="back" href="#/">${I.back}Chủ đề</a>
      <div class="info">
        <div class="study-h"><h1>Thông tin<small>정보</small></h1></div>
        ${FEEDBACK.length ? `<section class="i-sec fb" id="gop-y"><h2>Góp ý phát âm miễn phí<small>무료 발음 피드백</small></h2>
          <p>Gửi bản ghi âm của bạn cho người Hàn làm trang này. Bạn sẽ được nghe góp ý về phát âm, hoàn toàn miễn phí.</p>
          <ol><li>Nhấn nút dưới đây để mở cuộc trò chuyện qua ${esc(apps)}.</li><li>Ghi âm một câu, nhấn <b>Gửi</b> rồi chọn ${esc(apps)}.</li></ol>
          <div class="i-btns">${FEEDBACK.map(x => `<a class="i-btn" href="${esc(x.url)}" target="_blank" rel="noopener">${I.chat}Mở ${esc(x.app)}</a>`).join("")}</div></section>` : ""}
        <section class="i-sec"><h2>Cài đặt<small>설정</small></h2>
          ${NATIVE ? `<div class="i-row"><label for="sw-remind">Nhắc luyện mỗi ngày</label><input type="time" data-set="time" value="${esc(set.time || "20:00")}"${set.remind ? "" : " disabled"} aria-label="Giờ nhắc">${sw("remind", set.remind).replace("<input", '<input id="sw-remind"')}</div>
          ${set.update ? `<div class="i-row i-wrap"><label for="sel-update">Tải nội dung mới</label><div class="rate"><select id="sel-update" data-set="update">${UPDATES.map(([v, t]) => `<option value="${v}"${v === set.update ? " selected" : ""}>${t}</option>`).join("")}</select>${I.down}</div></div>`
            : `<div class="i-row"><label for="sw-cell">Tải nội dung mới bằng dữ liệu di động<small>Mặc định chỉ tải khi có Wi-Fi.</small></label>${sw("cell", set.cell).replace("<input", '<input id="sw-cell"')}</div>`}` : ""}
          <div class="i-row"><span>Bản ghi âm đã lưu<small class="rec-use">…</small></span><button class="i-del" data-act="rec-clear">Xóa hết</button></div></section>
        <section class="i-sec cred"><h2>Nguồn<small>출처</small></h2>
          <ul><li>Giọng đọc AI: CLOVA Dubbing</li>
            <li>Tranh minh họa: tạo bằng AI</li>
            <li>Phông chữ: Be Vietnam Pro, Lora, Noto Sans KR, Noto Serif KR (SIL Open Font License)</li></ul>
          ${NATIVE && set.version ? `<p class="ver">Hàn Âm ${esc(set.version)}</p>` : ""}</section>
      </div>`;
    showUse();
  }
  async function showUse() { const u = await recs.usage(), el = $(".rec-use"); if (el) el.textContent = `${mb(u)} / ${mb(REC_BYTES)} · Khi đầy, bản ghi cũ nhất sẽ tự xóa.`; }

  function route() {
    contStop(); stopAll(); stopRec(); stopMine(); closeAll(); quiz = null; qAudio.pause();
    let [, a, b, c] = (location.hash.slice(1) || "/").split("/");
    document.body.classList.toggle("sub", !!a && a !== "g");
    document.querySelectorAll("[data-nav]").forEach(el => el.classList.toggle("on", el.dataset.nav === a));
    view = null; shelf = null;
    if (a === "c") catView(b, +c);
    else if (a === "fav") study({ title: "Câu yêu thích", ko: "즐겨찾기", items: C.sentences.filter(s => store.get("fav").includes(s.id)), base: "#/fav", sel: +b, empty: "Nhấn ★ để lưu câu bạn muốn luyện lại." });
    else if (a === "search") {
      let q = ""; try { q = decodeURIComponent(b || ""); } catch { q = b || ""; }
      const n = norm(q.trim());
      study({ title: `Kết quả: “${esc(q)}”`, ko: "검색 결과", items: n ? C.sentences.filter(matches(n)) : [], base: `#/search/${encodeURIComponent(q)}`, sel: +c, empty: "Không tìm thấy câu nào." });
    }
    else if (a === "info") info();
    else if (a === "am" && b) amView(b, c);
    else if (a === "g") home(b, Math.max(0, (+c || 1) - 1));
    else home();
    window.scrollTo(0, 0);
  }

  /* ---------- sound shapes: loudness every 10 ms, and where the voice starts and ends ---------- */
  const DT = 0.01;
  const decodeBuf = b => new Promise((res, rej) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 2, 44100).decodeAudioData(b, res, rej));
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
  const curUrl = () => view ? src(view.sel, file()) : "";
  const dur = () => loaded === curUrl() && isFinite(audio.duration) && audio.duration ? audio.duration : wave ? wave.dur : 0;
  function setPlay(on) { const b = $(".detail .play"); if (b && !b.classList.contains("gap")) b.querySelector(".ic").innerHTML = on ? I.pause : I.play; }
  function stopAll() { audio.pause(); loaded = ""; setPlay(false); }
  function ensure() { const u = curUrl(); if (loaded !== u) { audio.src = u; loaded = u; } audio.defaultPlaybackRate = audio.playbackRate = pr(); audio.loop = opt.loop; }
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
    if (!shapes.has(url)) shapes.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(decodeBuf).then(shapeOf));
    return shapes.get(url);
  }
  function loadWave() {
    wave = null; const id = view.sel, url = curUrl();
    paint();
    shapeOfUrl(url).then(w => { if (curUrl() !== url) return; wave = w; paint(); })
      .catch(() => { // no waveform: fall back to a plain slider
        if (curUrl() !== url) return;
        $(".detail .wave").hidden = true; $(".detail .seek").hidden = false;
        const a = new Audio(); a.preload = "metadata";
        a.onloadedmetadata = () => { if (curUrl() === url && view.sel === id) { wave = { env: null, dur: a.duration, on: 0 }; paint(); } };
        a.src = url;
      });
  }
  const ACC = "#A95043", DIM = "#D9CDB9", ME = "#5E544A", ME_DIM = "#CBC1B1";
  // one time line for both rows: my voice starts where the sample voice starts
  function line() {
    const d = realDur(), t = take();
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
    if (!view) return;
    const d = realDur();
    $(".detail .cur").textContent = fmt(view.p * d); $(".detail .dur").textContent = fmt(d);
    const sk = $(".detail .seek"); sk.value = view.p * 1000; sk.style.setProperty("--v", view.p * 100 + "%");
    const { T, off } = line(), t = take();
    const box = $(".detail .wave");
    if (!box.hidden) { box.setAttribute("aria-valuenow", Math.round(view.p * 100)); bars(box, T, 0, wave && wave.env, view.p * d, ACC, DIM, pr()); }
    const meBox = $(".detail .wave.me"), has = !!(t && t.shape);
    meBox.hidden = $(".detail .me-l").hidden = $(".detail .me-t").hidden = !has;
    $(".detail .player").classList.toggle("two", has);
    if (has) {
      // my row: only the voiced part, placed on the same time line
      const env = t.shape.env.subarray(Math.round(t.shape.a / DT), Math.round(t.shape.b / DT));
      bars(meBox, T, off, env, mineAt >= 0 ? off + mineAt : -1, ME, ME_DIM);
      $(".detail .me-t").textContent = fmt(t.shape.b - t.shape.a);
    }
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
  audio.addEventListener("ended", () => { if (!audio.loop) setPlay(false); tick(); if (cont && !cont.gap) contGap(); });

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
    if (b) { b.style.setProperty("--gap", ms + "ms"); b.classList.add("gap"); b.querySelector(".ic").innerHTML = I.mic; }
    cont.gap = setTimeout(() => {
      cont.gap = null; if (b) b.classList.remove("gap");
      if (cont.n < CONT_TIMES) { cont.n++; contPlay(); return; }
      const i = view.items.findIndex(s => s.id === view.sel);
      if (i >= view.items.length - 1) { contStop(); return; }
      cont.n = 1; select(view.items[i + 1].id, false, true); contPlay();
    }, ms);
  }
  function contStop() {
    if (!cont) return;
    clearTimeout(cont.gap); cont = null; awake(false);
    const b = $(".detail .play"); if (b) b.classList.remove("gap"); setPlay(!audio.paused && loaded === curUrl());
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
      async of(sid) { return (await all()).filter(r => r.sid === sid).sort((a, b) => b.t - a.t); },
      async add(r) {
        try { r.k = await req((await os("readwrite")).add(r)); } catch { r.k = Date.now(); memo.push(r); }
        const list = await all(), drop = new Set(list.filter(x => x.sid === r.sid).sort((a, b) => b.t - a.t).slice(REC_MAX).map(x => x.k));
        let total = list.reduce((a, x) => a + (drop.has(x.k) ? 0 : x.size), 0);
        for (const x of list.slice().sort((a, b) => a.t - b.t)) { if (total <= REC_BYTES) break; if (!drop.has(x.k) && x.k !== r.k) { drop.add(x.k); total -= x.size; } }
        for (const k of drop) await del(k);
      },
      async clear() { try { await req((await os("readwrite")).clear()); } catch { memo.length = 0; } },
      async usage() { return (await all()).reduce((a, x) => a + x.size, 0); },
    };
  })();
  let takes = [], picked = null; // recordings of the sentence on screen, newest first; the one chosen
  const take = () => takes.find(r => r.k === picked) || null;
  async function loadTakes(id) {
    const list = await recs.of(id);
    if (!view || view.sel !== id) return;
    takes = list; picked = list.length ? list[0].k : null;
    renderRec(); prepTake();
  }
  async function prepTake() { // decode the chosen recording once, for its waveform and for playing
    const t = take(); if (!t || t.buf) { paint(); return; }
    try { t.buf = await decodeBuf(await t.blob.arrayBuffer()); t.shape = shapeOf(t.buf); } catch { t.shape = null; }
    paint();
  }
  const when = (ms, sec) => {
    const d = new Date(ms), hm = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: sec ? "2-digit" : undefined });
    return d.toDateString() === new Date().toDateString() ? hm : `${d.getDate()}/${d.getMonth() + 1} ${hm}`;
  };
  const label = r => { const m = Math.floor(r.t / 60000); return when(r.t, takes.some(x => x !== r && Math.floor(x.t / 60000) === m)); };
  let rec = null; // {mr, id}
  function renderRec() {
    const box = view && $(".detail .rec"); if (!box) return;
    const t = take();
    box.innerHTML = rec && rec.id === view.sel
      ? `<button class="r-btn rec-on" data-act="rec">Dừng</button>`
      : `<button class="r-btn" data-act="rec">${I.mic}<span>${t ? "Ghi lại" : "Ghi âm"}</span></button>` +
        (t ? `<div class="mine"><button data-act="mine">${I.mine}Giọng tôi</button><button data-act="compare">${I.cmp}So sánh</button><button data-act="send">${I.send}Gửi</button></div>` +
          (takes.length > 1 ? `<div class="takes" role="group" aria-label="Các lần ghi âm">${takes.map(r => `<button data-take="${r.k}"${r.k === picked ? ' class="on" aria-pressed="true"' : ""}>${label(r)}</button>`).join("")}</div>` : "") +
          (FEEDBACK.length ? `<a class="fb-hint" href="#/info">${I.chat}Gửi cho người Hàn để được góp ý miễn phí</a>` : "") : "");
  }
  async function toggleRec() {
    if (rec) { rec.mr.stop(); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { if (!NATIVE) alert("Không dùng được micro. Hãy cho phép trình duyệt dùng micro."); return; } // the app explains it itself
    contStop(); stopAll(); stopMine();
    const id = view.sel, chunks = [];
    let mr; try { mr = new MediaRecorder(stream, { audioBitsPerSecond: 48000 }); } catch { mr = new MediaRecorder(stream); }
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); rec = null;
      const blob = new Blob(chunks, { type: mr.mimeType });
      const r = { sid: id, t: Date.now(), type: mr.mimeType, size: blob.size, blob };
      await recs.add({ ...r });
      if (view && view.sel === id) await loadTakes(id); else renderRec();
    };
    rec = { mr, id }; mr.start(); renderRec();
  }
  function stopRec() { if (rec && rec.mr.state === "recording") rec.mr.stop(); }
  // my recording plays through Web Audio, from where my voice starts to where it ends
  let actx = null, mineSrc = null, mineT0 = 0, mineAt = -1, mineRaf = 0;
  function playMine(t) {
    return new Promise(res => {
      stopAll(); stopMine();
      if (!t || !t.buf) return res();
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      actx.resume();
      const s = actx.createBufferSource(), { a, b } = t.shape;
      s.buffer = t.buf; s.connect(actx.destination);
      s.onended = () => { if (mineSrc === s) { mineSrc = null; mineAt = -1; paint(); } res(); };
      s.start(0, a, b - a); mineSrc = s; mineT0 = actx.currentTime; mineAt = 0;
      const step = () => { if (mineSrc !== s) return; mineAt = actx.currentTime - mineT0; paint(); mineRaf = requestAnimationFrame(step); };
      step();
    });
  }
  function stopMine() { cancelAnimationFrame(mineRaf); if (mineSrc) { const s = mineSrc; mineSrc = null; try { s.stop(); } catch {} } mineAt = -1; }
  function playSample() { // the sample once from the start, for comparing
    return new Promise(res => {
      stopMine(); ensure(); audio.loop = false; audio.currentTime = 0;
      const done = () => { audio.removeEventListener("ended", done); audio.removeEventListener("pause", done); audio.loop = opt.loop; res(audio.ended); };
      audio.addEventListener("ended", done); audio.addEventListener("pause", done);
      audio.play(); setPlay(true);
    });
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
    const wav = await wavOf(t), name = `HanAm_${String(s.id).padStart(3, "0")}_${s.ko.replace(/[?!.,]/g, "").trim().replace(/\s+/g, "_")}.wav`;
    const text = `${s.ko} (${s.vi})`;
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
  function closeAll() { const m = $(".all-m"); if (m && !m.hidden) { m.hidden = true; $(".all-b").setAttribute("aria-expanded", "false"); } }
  document.addEventListener("click", e => {
    const tab = e.target.closest("[data-tab]");
    if (tab && shelf) { const ids = GROUPS.map(g => g.id), d = ids.indexOf(tab.dataset.tab) - ids.indexOf(shelf.gid); if (d) showShelf(tab.dataset.tab, 0, d); return; }
    const sp = e.target.closest("[data-spage]");
    if (sp && shelf) { const p = +sp.dataset.spage; if (p !== shelf.page) showShelf(shelf.gid, p, p - shelf.page); return; }
    const all = e.target.closest("[data-all]");
    if (all) { const m = $(".all-m"); m.hidden = !m.hidden; all.setAttribute("aria-expanded", !m.hidden); if (!m.hidden && shelf) openGroup(shelf.gid); return; }
    const ag = e.target.closest("[data-allg]");
    if (ag) { const g = ag.parentElement; openGroup(g.classList.contains("open") ? "" : g.dataset.g); return; }
    if (!e.target.closest(".all-m")) closeAll();
    if (e.target.closest("[data-act=rec-clear]")) {
      if (confirm("Xóa hết bản ghi âm đã lưu trên máy này?")) recs.clear().then(showUse);
      return;
    }
    if (quiz) {
      const q = e.target.closest("[data-q], [data-qpick]"); if (!q) return;
      if (q.dataset.qpick !== undefined) quizPick(+q.dataset.qpick);
      else if (q.dataset.q === "next") quizNext(true);
      else if (!qAudio.paused) qAudio.pause(); else quizSay();
      return;
    }
    if (!view) return;
    const pick = e.target.closest("[data-pick]");
    if (pick) { if (pid(pick.dataset.pick) !== view.sel) select(pid(pick.dataset.pick), true); return; }
    const pg = e.target.closest("[data-page]");
    if (pg) { view.page = +pg.dataset.page; renderList(); return; }
    const tk = e.target.closest("[data-take]");
    if (tk) { stopMine(); picked = +tk.dataset.take; renderRec(); prepTake(); return; }
    const t = e.target.closest(".detail [data-act]"); if (!t) return;
    const id = view.sel, i = view.items.findIndex(s => s.id === id);
    switch (t.dataset.act) {
      case "play":
        if (cont) { contStop(); audio.pause(); setPlay(false); break; }
        if (loaded === curUrl() && !audio.paused) { audio.pause(); setPlay(false); }
        else if (opt.cont) { cont = { n: 1, gap: null }; contPlay(); }
        else { stopMine(); const p = view.p; if (loaded !== curUrl()) { ensure(); if (p > 0 && p < 1) seekTo(p); } audio.play(); setPlay(true); }
        break;
      case "loop":
        opt.loop = !opt.loop; if (opt.loop && opt.cont) { opt.cont = false; contStop(); }
        $(".detail .loop:not(.cont)").classList.toggle("on", opt.loop); $(".detail .cont").classList.toggle("on", opt.cont); audio.loop = opt.loop; break;
      case "cont":
        opt.cont = !opt.cont; if (opt.cont) { opt.loop = false; audio.loop = false; } else contStop();
        $(".detail .loop:not(.cont)").classList.toggle("on", opt.loop); $(".detail .cont").classList.toggle("on", opt.cont); break;
      case "fav": t.classList.toggle("on", store.toggle("fav", id)); break;
      case "done": { t.classList.toggle("on", store.toggle("done", id)); renderList(); const pr = $(".sh-prog"); if (pr) pr.innerHTML = progress(); break; }
      case "prev": if (i > 0) select(view.items[i - 1].id); break;
      case "next": if (i < view.items.length - 1) select(view.items[i + 1].id); break;
      case "rec": toggleRec(); break;
      case "rules": openRules(); break;
      case "mine": contStop(); playMine(take()); break;
      case "compare": contStop(); (async () => { const tk = take(); if (await playSample() && view && view.sel === id && take() === tk) await playMine(tk); })(); break;
      case "send": send(); break;
    }
  });
  document.addEventListener("change", e => {
    if (e.target.matches("[data-qrate]")) { setRate(+e.target.value); quizSay(); return; }
    if (e.target.matches("[data-rate]") && view) {
      const was = file(), playing = loaded && !audio.paused;
      setRate(+e.target.value);
      if (file() !== was) { stopAll(); loadWave(); if (playing) { ensure(); seekTo(view.p); audio.play(); setPlay(true); } }
      else { if (loaded) audio.defaultPlaybackRate = audio.playbackRate = pr(); paint(); }
      return;
    }
    const s = e.target.closest("[data-set]"); if (!s || !NATIVE) return;
    if (s.dataset.set === "remind") { const tm = $("[data-set=time]"); tm.disabled = !s.checked; if (NATIVE.setReminder) NATIVE.setReminder(s.checked, tm.value); }
    else if (s.dataset.set === "time") { if (NATIVE.setReminder) NATIVE.setReminder(true, s.value); }
    else if (s.dataset.set === "cell") { if (NATIVE.setCell) NATIVE.setCell(s.checked); }
    else if (s.dataset.set === "update") { if (NATIVE.setUpdate) NATIVE.setUpdate(s.value); }
  });
  // the app answers here, e.g. when notifications were not allowed
  window.hanamNative = msg => { if (msg && msg.remind === false) { const sw = $("[data-set=remind]"); if (sw) { sw.checked = false; $("[data-set=time]").disabled = true; } } };
  /* the reading rules, from the button after the Vietnamese-letter reading */
  let rulesBox = null;
  function openRules() {
    if (!rulesBox) {
      rulesBox = document.createElement("dialog");
      rulesBox.className = "rules";
      rulesBox.setAttribute("aria-labelledby", "rules-t");
      rulesBox.innerHTML = `<div class="rules-h"><h2 id="rules-t">Cách đọc phần phiên âm</h2><button data-close aria-label="Đóng">${I.close}</button></div>
        <div class="rules-b" tabindex="-1">${C.rules.map(sec => `<section><h3>${esc(sec.h)}</h3><ul>${sec.items.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}</div>`;
      // a click on the dimmed backdrop lands on the dialog itself
      rulesBox.addEventListener("click", e => { if (e.target === rulesBox || e.target.closest("[data-close]")) rulesBox.close(); });
      document.body.append(rulesBox);
    }
    const b = rulesBox.querySelector(".rules-b");
    rulesBox.showModal();
    b.scrollTop = 0; b.focus(); // focus the list, not the close button, so arrow keys scroll it
  }

  // drag on the waveform to move through the sentence
  document.addEventListener("pointerdown", e => {
    const w = e.target.closest(".detail .wave:not(.me)"); if (!w || !view) return;
    e.preventDefault(); w.focus(); w.setPointerCapture(e.pointerId);
    contStop();
    const at = ev => { const r = w.getBoundingClientRect(), d = realDur(), T = line().T || d; seekTo(d ? (ev.clientX - r.left) / r.width * T / d : 0); };
    const up = () => { w.removeEventListener("pointermove", at); w.removeEventListener("pointerup", up); w.removeEventListener("pointercancel", up); };
    at(e); w.addEventListener("pointermove", at); w.addEventListener("pointerup", up); w.addEventListener("pointercancel", up);
  });
  document.addEventListener("input", e => {
    if (e.target.matches("[data-find]") && view) { view.q = e.target.value; view.page = 0; renderList(); }
    else if (e.target.matches(".seek") && view) seekTo(e.target.value / 1000);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.matches("[data-search]")) location.hash = "#/search/" + encodeURIComponent(e.target.value);
    else if (e.target.matches(".wave") && view && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); seekTo(view.p + (e.key === "ArrowRight" ? .05 : -.05)); }
    else if (e.key === "Escape") closeAll();
  });

  // when the tabs do not fit, the mouse wheel moves along them
  document.addEventListener("wheel", e => {
    const t = e.target.closest(".tabs");
    if (!t || t.scrollWidth <= t.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    t.scrollLeft += e.deltaY; e.preventDefault();
  }, { passive: false });

  window.addEventListener("hashchange", route);
  route();

  /* ---------- static state for design screenshots (?demo) ---------- */
  if (demo && view) { view.p = .42; setPlay(true); paint(); }
})();
