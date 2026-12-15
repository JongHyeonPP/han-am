(() => {
  const C = window.CONTENT;
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem("hanam." + k)) || []; } catch { return []; } },
    set(k, v) { localStorage.setItem("hanam." + k, JSON.stringify(v)); },
    toggle(k, id) { const a = store.get(k); const i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); store.set(k, a); return i < 0; },
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byCat = id => C.sentences.filter(s => s.cat === id);
  const fmt = t => isFinite(t) ? `0:${String(Math.floor(t)).padStart(2, "0")}.${Math.floor((t % 1) * 10)}` : "0:00.0";
  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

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
  function catCard(c) {
    const list = byCat(c.id), done = store.get("done").filter(id => list.some(s => s.id === id)).length;
    const off = list.length === 0;
    return `<a class="cat" ${off ? "" : `href="#/c/${c.id}"`}>
      <span class="pic"><img src="${c.img}" alt="" loading="lazy"></span>
      <span class="vi">${esc(c.vi)}</span><span class="ko">${esc(c.ko)}</span>
      ${off ? "" : bloom(done, list.length, `${done}/${list.length} câu`, 3)}</a>`;
  }
  function home() {
    const total = C.sentences.length, done = store.get("done").length;
    app.innerHTML = `
      <section class="hero">
        <div class="hero-t"><h1>Nói tiếng Hàn <br>tự nhiên hơn</h1>
          <div class="ko-line">한국어를 더 자연스럽게</div>
          <p>Nghe giọng người Hàn, đọc theo phiên âm tiếng Việt, ghi âm và so sánh.</p>
          <label class="search">${I.search}<input type="search" placeholder="Tìm câu tiếng Hàn hoặc tiếng Việt" data-search></label>
          ${bloom(done, total, `Đã luyện ${done}/${total} câu`)}</div>
      </section>
      ${C.groups.map(g => `<section class="grp"><div class="grp-h"><span class="seal">${esc(g.seal)}</span><h2>${esc(g.vi)}</h2><small>${esc(g.ko)}</small><span class="brush"></span></div>
        <div class="cats">${C.cats.filter(c => c.group === g.id).map(catCard).join("")}</div></section>`).join("")}`;
  }
  function sentenceCard(s) {
    const fav = store.get("fav").includes(s.id), done = store.get("done").includes(s.id);
    return `<article class="s" data-id="${s.id}">
      <div class="s-top"><div class="main">
        <div class="ko">${esc(s.ko)}</div><div class="sound">${esc(s.sound)}</div>
        <div class="rd">${esc(s.read)}</div><div class="vi">${esc(s.vi)}</div></div>
        <button class="star${fav ? " on" : ""}" data-act="fav" aria-label="Yêu thích">${I.star}</button></div>
      <div class="player"><button class="play" data-act="play" aria-label="Phát">${I.play}</button>
        <div class="track"><input class="seek" type="range" min="0" max="1000" value="0" data-act="seek"><div class="time"><span class="cur">0:00.0</span><span class="dur">0:00.0</span></div></div></div>
      <div class="opts"><div class="speed"><button class="on" data-speed="normal">Bình thường</button><i>·</i><button data-speed="slow">Chậm</button></div>
        <button class="loop" data-act="loop">${I.loop}Lặp lại</button></div>
      <div class="rec"><button class="r-btn" data-act="rec">${I.mic}<span>Ghi âm</span></button><span class="mine"></span>
        <button class="done${done ? " on" : ""}" data-act="done"><i>끝</i>Đã luyện</button></div>
    </article>`;
  }
  function fillDurations() {
    document.querySelectorAll(".s").forEach(card => {
      const a = new Audio(); a.preload = "metadata";
      a.onloadedmetadata = () => { const d = $(".dur", card); if (d) d.textContent = fmt(a.duration); };
      a.src = `audio/${String(card.dataset.id).padStart(3, "0")}_${speedOf(card)}.mp3`;
    });
  }
  function catView(id) {
    const c = C.cats.find(x => x.id === id); if (!c) return home();
    app.innerHTML = `<a class="back" href="#/">${I.back}Chủ đề</a>
      <div class="page-h"><img src="${c.img}" alt=""><h1>${esc(c.vi)}<small>${esc(c.ko)}</small></h1></div><span class="brush-line"></span>
      <div class="list">${byCat(id).map(sentenceCard).join("")}</div>`;
  }
  function listView(title, ko, items, emptyMsg) {
    app.innerHTML = `<a class="back" href="#/">${I.back}Chủ đề</a><div class="page-h"><h1>${title}<small>${ko}</small></h1></div><span class="brush-line"></span>
      ${items.length ? `<div class="list">${items.map(sentenceCard).join("")}</div>` : `<p class="empty">${emptyMsg}</p>`}`;
  }
  function search(q) {
    const n = norm(q.trim());
    const items = n ? C.sentences.filter(s => [s.ko, s.sound, s.read, s.vi].some(t => norm(t).includes(n))) : [];
    listView(`Kết quả: “${esc(q)}”`, "검색 결과", items, "Không tìm thấy câu nào.");
  }
  function route() {
    stopAll();
    const h = location.hash.slice(1) || "/";
    const [, a, b] = h.split("/");
    document.body.classList.toggle("sub", !!a && a !== "");
    document.querySelectorAll("[data-nav]").forEach(el => el.classList.toggle("on", a === "fav"));
    if (a === "c") catView(b);
    else if (a === "fav") listView("Câu yêu thích", "즐겨찾기", C.sentences.filter(s => store.get("fav").includes(s.id)), "Nhấn ★ để lưu câu bạn muốn luyện lại.");
    else if (a === "search") search(decodeURIComponent(b || ""));
    else home();
    if (!new URLSearchParams(location.search).has("demo")) fillDurations();
    window.scrollTo(0, 0);
  }

  /* ---------- audio ---------- */
  const audio = new Audio();
  let cur = null; // {card, id}
  const speedOf = card => $(".speed .on", card).dataset.speed;
  function setPlayIcon(card, playing) { $(".play", card).innerHTML = playing ? I.pause : I.play; }
  function stopAll() { audio.pause(); if (cur) setPlayIcon(cur.card, false); cur = null; }
  function load(card) {
    const id = +card.dataset.id;
    audio.src = `audio/${String(id).padStart(3, "0")}_${speedOf(card)}.mp3`;
    audio.loop = $("[data-act=loop]", card).classList.contains("on");
  }
  audio.addEventListener("timeupdate", () => {
    if (!cur) return;
    const p = audio.duration ? audio.currentTime / audio.duration : 0, seek = $(".seek", cur.card);
    seek.value = p * 1000; seek.style.setProperty("--v", p * 100 + "%");
    $(".cur", cur.card).textContent = fmt(audio.currentTime);
  });
  audio.addEventListener("loadedmetadata", () => { if (cur) $(".dur", cur.card).textContent = fmt(audio.duration); });
  audio.addEventListener("ended", () => { if (cur && !audio.loop) setPlayIcon(cur.card, false); });

  /* ---------- recording ---------- */
  const mine = new Map(); // id -> object URL (kept for this visit only)
  let rec = null;
  async function toggleRec(card, btn) {
    if (rec) { rec.stop(); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { alert("Không dùng được micro. Hãy cho phép trình duyệt dùng micro."); return; }
    stopAll();
    const chunks = [], mr = new MediaRecorder(stream);
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); rec = null;
      const id = +card.dataset.id;
      if (mine.has(id)) URL.revokeObjectURL(mine.get(id));
      mine.set(id, URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })));
      btn.className = "r-btn"; btn.innerHTML = `${I.mic}<span>Ghi lại</span>`;
      $(".mine", card).innerHTML = `<button data-act="mine">${I.mine}Giọng tôi</button><button data-act="compare">${I.cmp}So sánh</button>`;
    };
    rec = mr; mr.start(); btn.className = "rec-on"; btn.textContent = "Dừng";
  }
  function playUrl(url) { return new Promise(r => { stopAll(); const a = new Audio(url); a.onended = r; a.play(); }); }

  /* ---------- events ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-act],[data-speed]"); if (!t) return;
    const card = t.closest(".s"); if (!card) return;
    const id = +card.dataset.id;
    if (t.dataset.speed) {
      $(".speed .on", card).classList.remove("on"); t.classList.add("on");
      if (!(cur && cur.card === card)) { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => $(".dur", card).textContent = fmt(a.duration); a.src = `audio/${String(id).padStart(3, "0")}_${speedOf(card)}.mp3`; }
      if (cur && cur.card === card) { const wasPlaying = !audio.paused; load(card); if (wasPlaying) audio.play(); }
      return;
    }
    switch (t.dataset.act) {
      case "play":
        if (cur && cur.card === card) { audio.paused ? audio.play() : audio.pause(); setPlayIcon(card, !audio.paused); }
        else { stopAll(); cur = { card, id }; load(card); audio.play(); setPlayIcon(card, true); }
        break;
      case "loop": t.classList.toggle("on"); if (cur && cur.card === card) audio.loop = t.classList.contains("on"); break;
      case "fav": t.classList.toggle("on", store.toggle("fav", id)); break;
      case "done": { const on = store.toggle("done", id); t.classList.toggle("on", on); break; }
      case "rec": toggleRec(card, t); break;
      case "mine": playUrl(mine.get(id)); break;
      case "compare": (async () => { await playUrl(`audio/${String(id).padStart(3, "0")}_${speedOf(card)}.mp3`); await playUrl(mine.get(id)); })(); break;
    }
  });
  document.addEventListener("input", e => {
    if (e.target.matches(".seek")) {
      const card = e.target.closest(".s");
      if (cur && cur.card === card && audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration;
      e.target.style.setProperty("--v", e.target.value / 10 + "%");
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.matches("[data-search]")) location.hash = "#/search/" + encodeURIComponent(e.target.value);
  });

  window.addEventListener("hashchange", route);
  route();

  /* ---------- static states for design screenshots (?demo) ---------- */
  if (new URLSearchParams(location.search).has("demo")) {
    const cards = document.querySelectorAll(".s");
    if (cards[0]) {
      setPlayIcon(cards[0], true); const sk = $(".seek", cards[0]); sk.value = 420; sk.style.setProperty("--v", "42%");
      $(".cur", cards[0]).textContent = "0:00.8"; $(".dur", cards[0]).textContent = "0:01.9";
      $(".star", cards[0]).classList.add("on");
    }
    cards.forEach(c => $(".dur", c).textContent === "0:00.0" && ($(".dur", c).textContent = "0:02.1"));
  }
})();
