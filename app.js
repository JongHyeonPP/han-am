(() => {
  const C = window.CONTENT;
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const demo = new URLSearchParams(location.search).has("demo");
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
  const AV = "f06d0f9d"; // version of the audio folder, filled in by .githooks/stamp.js
  const src = (id, speed) => `audio/${String(id).padStart(3, "0")}_${speed}.mp3?v=${AV}`;
  const matches = q => s => [s.ko, s.sound, s.read, s.vi].some(t => norm(t).includes(q));

  /* ---------- views ---------- */
  const I = {
    search: `<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>`,
    star: `<svg viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z"/></svg>`,
    play: `<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>`,
    pause: `<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>`,
    loop: `<svg viewBox="0 0 24 24"><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5l3 3"/></svg>`,
    mic: `<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>`,
    mine: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M10 8.5v7l5.5-3.5z"/></svg>`,
    cmp: `<svg viewBox="0 0 24 24"><path d="M4 8h14l-3-3M20 16H6l3 3"/></svg>`,
    back: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>`,
    fwd: `<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>`,
    down: `<svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6"/></svg>`,
    grid: `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg>`,
    help: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.3 2.2c-.6.3-1 .8-1 1.4v.5"/><circle class="dot" cx="12" cy="16.6" r=".4"/></svg>`,
    close: `<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`,
    speaker: `<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>`,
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
      <div class="all-m" hidden>${C.groups.map(g => `<div class="all-g"><b>${esc(g.vi)}<small>${esc(g.ko)}</small></b>${
        C.cats.filter(c => c.group === g.id).map(c => byCat(c.id).length ? `<a href="#/c/${c.id}">${esc(c.vi)}</a>` : `<span>${esc(c.vi)}</span>`).join("")}</div>`).join("")}</div></div>`;
  }
  function home(gid, page) {
    const total = C.sentences.length, done = store.get("done").length;
    const g = C.groups.find(x => x.id === gid) || C.groups[0];
    app.innerHTML = `
      <section class="hero"><h1>Nói tiếng Hàn <br>tự nhiên hơn</h1>
        <div class="ko-line">한국어를 더 자연스럽게</div>
        <p>Nghe giọng người Hàn, đọc theo phiên âm tiếng Việt, ghi âm và so sánh.</p>
        <div class="hero-row"><label class="search">${I.search}<input type="search" placeholder="Tìm câu tiếng Hàn hoặc tiếng Việt" data-search></label>
          ${bloom(done, total, `Đã luyện ${done}/${total} câu`)}</div>
      </section>
      <div class="tabs-w"><div class="tabs" role="tablist">${C.groups.map(x => `<button class="tab" role="tab" data-tab="${x.id}"><span class="seal">${esc(x.seal)}</span>${esc(x.vi)}</button>`).join("")}</div>
        ${C.groups.length >= 5 ? allMenu() : ""}</div>
      <section class="shelf"><div class="cats" role="tabpanel"></div><nav class="pager"></nav></section>`;
    showShelf(g.id, page || 0, 0);
  }
  // tabs that do not fit scroll sideways, with faded edges
  function fitTabs() { const t = $(".tabs"); if (t) t.classList.toggle("over", t.scrollWidth > t.clientWidth + 1); }
  window.addEventListener("resize", fitTabs);
  if (document.fonts) document.fonts.ready.then(fitTabs); // tab widths change once the title font arrives
  function showShelf(gid, page, dir) {
    const cats = C.cats.filter(c => c.group === gid), pages = Math.ceil(cats.length / PER_SHELF) || 1;
    page = Math.max(0, Math.min(page, pages - 1));
    shelf = { gid, page };
    document.querySelectorAll(".tab").forEach(t => { const on = t.dataset.tab === gid; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
    fitTabs(); const on = $(".tab.on"); if (on && $(".tabs").classList.contains("over")) on.scrollIntoView({ block: "nearest", inline: "center" });
    const box = $(".cats");
    box.innerHTML = cats.slice(page * PER_SHELF, (page + 1) * PER_SHELF).map(catCard).join("");
    box.classList.remove("turn-l", "turn-r"); void box.offsetWidth; // restart the page-turn
    if (dir) box.classList.add(dir > 0 ? "turn-r" : "turn-l");
    $(".shelf .pager").innerHTML = pager(pages, page, "data-spage");
    history.replaceState(null, "", homeHash(gid, page));
  }

  /* sentence pages: list on one side, the chosen sentence on the other */
  const PER = 6;
  let view = null; // {items, base, sel, page, q, p}
  const opt = { speed: "normal", loop: false }; // kept while moving between sentences
  function study(o) {
    view = { ...o, page: 0, q: "", p: 0 };
    const head = `<a class="back" href="${o.back || "#/"}">${I.back}Chủ đề</a>
      <div class="study-h">${o.img ? `<img src="${o.img}" alt="">` : ""}<h1>${o.title}<small>${o.ko}</small></h1>${o.progress ? `<div class="sh-prog">${progress()}</div>` : ""}</div>`;
    if (!o.items.length) { app.innerHTML = head + `<p class="empty">${o.empty}</p>`; view = null; return; }
    app.innerHTML = head + `<div class="study"><section class="detail"></section>
      <aside class="pick"><label class="find">${I.search}<input type="search" placeholder="Tìm câu" data-find aria-label="Tìm câu"></label><ul class="rows"></ul><nav class="pager"></nav></aside></div>`;
    const done = store.get("done");
    const first = o.items.find(s => s.id === o.sel) || o.items.find(s => !done.includes(s.id)) || o.items[0];
    select(first.id, false);
  }
  function progress() {
    const done = store.get("done").filter(id => view.items.some(s => s.id === id)).length;
    return bloom(done, view.items.length, `Đã luyện ${done}/${view.items.length} câu`);
  }
  function select(id, fromList) {
    stopAll(); stopRec();
    view.sel = id; view.p = 0;
    if (!view.q) view.page = Math.floor(view.items.findIndex(s => s.id === id) / PER);
    renderDetail(); renderList();
    history.replaceState(null, "", `${view.base}/${id}`);
    if (fromList && matchMedia("(max-width:859px)").matches) $(".detail").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function renderDetail() {
    const s = view.items.find(x => x.id === view.sel), i = view.items.indexOf(s), n = view.items.length;
    const fav = store.get("fav").includes(s.id), done = store.get("done").includes(s.id);
    $(".detail").innerHTML = `<article class="s" data-id="${s.id}">
      <div class="d-top"><span class="d-n">Câu ${i + 1} / ${n}</span><button class="star${fav ? " on" : ""}" data-act="fav" aria-label="Yêu thích">${I.star}</button></div>
      <div class="ko">${esc(s.ko)}</div><div class="sound">${esc(s.sound)}</div><div class="rd">${esc(s.read)}<button class="rd-help" data-act="rules">${I.help}Cách đọc</button></div><div class="vi">${esc(s.vi)}</div>
      <div class="player"><button class="play" data-act="play" aria-label="Phát">${I.play}</button>
        <div class="track"><div class="wave" role="slider" tabindex="0" aria-label="Vị trí" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><canvas></canvas></div>
          <input class="seek" type="range" min="0" max="1000" value="0" aria-label="Vị trí" hidden></div>
        <span class="time"><span class="cur">0:00.0</span> / <span class="dur">0:00.0</span></span></div>
      <div class="opts"><div class="speed"><button${opt.speed === "normal" ? ' class="on"' : ""} data-speed="normal">Bình thường</button><i></i><button${opt.speed === "slow" ? ' class="on"' : ""} data-speed="slow">Chậm</button></div>
        <span class="sep"></span><button class="loop${opt.loop ? " on" : ""}" data-act="loop">${I.loop}Lặp lại</button></div>
      <div class="rec"></div>
      <div class="d-nav"><button class="nav" data-act="prev"${i ? "" : " disabled"}>${I.back}Câu trước</button>
        <button class="done${done ? " on" : ""}" data-act="done"><i>끝</i>Đã luyện</button>
        <button class="nav next" data-act="next"${i < n - 1 ? "" : " disabled"}>Câu sau${I.fwd}</button></div>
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
    }).join("") || `<li class="none">Không tìm thấy câu nào.</li>`;
    $(".pick .pager").innerHTML = pager(pages, view.page, "data-page");
  }
  function catView(id, sel) {
    const c = C.cats.find(x => x.id === id); if (!c) return home();
    study({ img: c.img, title: esc(c.vi), ko: esc(c.ko), items: byCat(id), base: `#/c/${id}`, back: homeHash(c.group, 0), sel, progress: true, empty: "Chưa có câu nào." });
  }
  function route() {
    stopAll(); stopRec(); closeAll();
    let [, a, b, c] = (location.hash.slice(1) || "/").split("/");
    document.body.classList.toggle("sub", !!a && a !== "g");
    document.querySelectorAll("[data-nav]").forEach(el => el.classList.toggle("on", a === "fav"));
    view = null; shelf = null;
    if (a === "c") catView(b, +c);
    else if (a === "fav") study({ title: "Câu yêu thích", ko: "즐겨찾기", items: C.sentences.filter(s => store.get("fav").includes(s.id)), base: "#/fav", sel: +b, empty: "Nhấn ★ để lưu câu bạn muốn luyện lại." });
    else if (a === "search") {
      let q = ""; try { q = decodeURIComponent(b || ""); } catch { q = b || ""; }
      const n = norm(q.trim());
      study({ title: `Kết quả: “${esc(q)}”`, ko: "검색 결과", items: n ? C.sentences.filter(matches(n)) : [], base: `#/search/${encodeURIComponent(q)}`, sel: +c, empty: "Không tìm thấy câu nào." });
    }
    else if (a === "g") home(b, Math.max(0, (+c || 1) - 1));
    else home();
    window.scrollTo(0, 0);
  }

  /* ---------- audio + waveform ---------- */
  const audio = new Audio();
  let loaded = ""; // file now in the shared audio element
  const curUrl = () => view ? src(view.sel, opt.speed) : "";
  const dur = () => loaded === curUrl() && isFinite(audio.duration) && audio.duration ? audio.duration : wave ? wave.dur : 0;
  function setPlay(on) { const b = $(".detail .play"); if (b) b.innerHTML = on ? I.pause : I.play; }
  function stopAll() { audio.pause(); loaded = ""; setPlay(false); }
  function ensure() { const u = curUrl(); if (loaded !== u) { audio.src = u; loaded = u; } audio.loop = opt.loop; }
  function seekTo(p) {
    view.p = Math.min(1, Math.max(0, p)); ensure();
    const set = () => { if (isFinite(audio.duration)) audio.currentTime = view.p * audio.duration; };
    audio.readyState >= 1 ? set() : audio.addEventListener("loadedmetadata", set, { once: true });
    paint();
  }
  // peaks of the real recording, drawn as bars; the played part turns red
  const peaks = new Map();
  let wave = null; // {pk, dur} of the file on screen
  function peaksOf(url) {
    if (!peaks.has(url)) peaks.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(b => new Promise((res, rej) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 2, 44100).decodeAudioData(b, res, rej)))
      .then(buf => {
        const d = buf.getChannelData(0), N = 600, step = d.length / N, pk = new Float32Array(N);
        for (let i = 0; i < N; i++) { let m = 0; for (let j = Math.floor(i * step), e = Math.floor((i + 1) * step); j < e; j++) { const v = Math.abs(d[j]); if (v > m) m = v; } pk[i] = m; }
        const top = pk.reduce((a, v) => Math.max(a, v), 0) || 1;
        return { pk: pk.map(v => v / top), dur: buf.duration };
      }));
    return peaks.get(url);
  }
  function loadWave() {
    wave = null; const id = view.sel, url = curUrl();
    paint();
    peaksOf(url).then(w => { if (curUrl() !== url) return; wave = w; paint(); })
      .catch(() => { // no waveform: fall back to a plain slider
        if (curUrl() !== url) return;
        $(".detail .wave").hidden = true; $(".detail .seek").hidden = false;
        const a = new Audio(); a.preload = "metadata";
        a.onloadedmetadata = () => { if (curUrl() === url && view.sel === id) { wave = { pk: null, dur: a.duration }; paint(); } };
        a.src = url;
      });
  }
  const ACC = "#A95043", DIM = "#D9CDB9";
  function paint() {
    if (!view) return;
    const d = dur();
    $(".detail .cur").textContent = fmt(view.p * d); $(".detail .dur").textContent = fmt(d);
    const sk = $(".detail .seek"); sk.value = view.p * 1000; sk.style.setProperty("--v", view.p * 100 + "%");
    const box = $(".detail .wave"); if (box.hidden) return;
    box.setAttribute("aria-valuenow", Math.round(view.p * 100));
    const cv = box.firstElementChild, { width: w, height: h } = box.getBoundingClientRect(), r = window.devicePixelRatio || 1;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const g = cv.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    const bw = 3, gap = 2, n = Math.floor((w + gap) / (bw + gap)), x0 = (w - (n * (bw + gap) - gap)) / 2, px = view.p * w;
    const pk = wave && wave.pk;
    for (let i = 0; i < n; i++) {
      let a = 0;
      if (pk) { const lo = Math.floor(i / n * pk.length), hi = Math.max(lo + 1, Math.floor((i + 1) / n * pk.length)); for (let j = lo; j < hi; j++) a = Math.max(a, pk[j]); }
      const bh = Math.max(2, Math.pow(a, .8) * (h - 2)), x = x0 + i * (bw + gap);
      g.fillStyle = x + bw / 2 <= px ? ACC : DIM;
      g.beginPath(); g.roundRect ? g.roundRect(x, (h - bh) / 2, bw, bh, 1.5) : g.rect(x, (h - bh) / 2, bw, bh); g.fill();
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
  audio.addEventListener("ended", () => { if (!audio.loop) setPlay(false); tick(); });

  /* ---------- recording ---------- */
  const mine = new Map(); // id -> object URL (kept for this visit only)
  let rec = null; // {mr, id}
  function renderRec() {
    const box = view && $(".detail .rec"); if (!box) return;
    const has = mine.has(view.sel);
    box.innerHTML = rec && rec.id === view.sel
      ? `<button class="r-btn rec-on" data-act="rec">Dừng</button>`
      : `<button class="r-btn" data-act="rec">${I.mic}<span>${has ? "Ghi lại" : "Ghi âm"}</span></button>` +
        (has ? `<div class="mine"><button data-act="mine">${I.mine}Giọng tôi</button><button data-act="compare">${I.cmp}So sánh</button></div>` : "");
  }
  async function toggleRec() {
    if (rec) { rec.mr.stop(); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { alert("Không dùng được micro. Hãy cho phép trình duyệt dùng micro."); return; }
    stopAll();
    const id = view.sel, chunks = [], mr = new MediaRecorder(stream);
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); rec = null;
      if (mine.has(id)) URL.revokeObjectURL(mine.get(id));
      mine.set(id, URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })));
      renderRec();
    };
    rec = { mr, id }; mr.start(); renderRec();
  }
  function stopRec() { if (rec && rec.mr.state === "recording") rec.mr.stop(); }
  let other = null; // my recording or the comparison, played outside the shared element
  function playUrl(url) { return new Promise(r => { stopAll(); if (other) other.pause(); other = new Audio(url); other.onended = r; other.play(); }); }

  /* ---------- events ---------- */
  function closeAll() { const m = $(".all-m"); if (m && !m.hidden) { m.hidden = true; $(".all-b").setAttribute("aria-expanded", "false"); } }
  document.addEventListener("click", e => {
    const tab = e.target.closest("[data-tab]");
    if (tab && shelf) { const ids = C.groups.map(g => g.id), d = ids.indexOf(tab.dataset.tab) - ids.indexOf(shelf.gid); if (d) showShelf(tab.dataset.tab, 0, d); return; }
    const sp = e.target.closest("[data-spage]");
    if (sp && shelf) { const p = +sp.dataset.spage; if (p !== shelf.page) showShelf(shelf.gid, p, p - shelf.page); return; }
    const all = e.target.closest("[data-all]");
    if (all) { const m = $(".all-m"); m.hidden = !m.hidden; all.setAttribute("aria-expanded", !m.hidden); return; }
    if (!e.target.closest(".all-m")) closeAll();
    if (!view) return;
    const pick = e.target.closest("[data-pick]");
    if (pick) { if (+pick.dataset.pick !== view.sel) select(+pick.dataset.pick, true); return; }
    const pg = e.target.closest("[data-page]");
    if (pg) { view.page = +pg.dataset.page; renderList(); return; }
    const t = e.target.closest(".detail [data-act], .detail [data-speed]"); if (!t) return;
    const id = view.sel, i = view.items.findIndex(s => s.id === id);
    if (t.dataset.speed) {
      if (opt.speed === t.dataset.speed) return;
      const wasPlaying = loaded && !audio.paused;
      opt.speed = t.dataset.speed;
      document.querySelectorAll(".detail [data-speed]").forEach(b => b.classList.toggle("on", b === t));
      stopAll(); view.p = 0; loadWave();
      if (wasPlaying) { ensure(); audio.play(); setPlay(true); }
      return;
    }
    switch (t.dataset.act) {
      case "play":
        if (loaded === curUrl() && !audio.paused) { audio.pause(); setPlay(false); }
        else { if (other) other.pause(); const p = view.p; if (loaded !== curUrl()) { ensure(); if (p > 0 && p < 1) seekTo(p); } audio.play(); setPlay(true); }
        break;
      case "loop": opt.loop = !opt.loop; t.classList.toggle("on", opt.loop); audio.loop = opt.loop; break;
      case "fav": t.classList.toggle("on", store.toggle("fav", id)); break;
      case "done": { t.classList.toggle("on", store.toggle("done", id)); renderList(); const pr = $(".sh-prog"); if (pr) pr.innerHTML = progress(); break; }
      case "prev": if (i > 0) select(view.items[i - 1].id); break;
      case "next": if (i < view.items.length - 1) select(view.items[i + 1].id); break;
      case "rec": toggleRec(); break;
      case "rules": openRules(); break;
      case "mine": playUrl(mine.get(id)); break;
      case "compare": (async () => { await playUrl(src(id, opt.speed)); await playUrl(mine.get(id)); })(); break;
    }
  });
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
    const w = e.target.closest(".detail .wave"); if (!w || !view) return;
    e.preventDefault(); w.focus(); w.setPointerCapture(e.pointerId);
    const at = ev => { const r = w.getBoundingClientRect(); seekTo((ev.clientX - r.left) / r.width); };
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
