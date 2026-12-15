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
  function catCard(c) {
    const list = byCat(c.id), done = store.get("done").filter(id => list.some(s => s.id === id)).length;
    const off = list.length === 0;
    return `<a class="cat${off ? " off" : ""}" ${off ? "" : `href="#/c/${c.id}"`}>
      <img src="${c.img}" alt="" loading="lazy">
      <div class="b"><div class="vi">${esc(c.vi)}</div><div class="ko">${esc(c.ko)}</div>
      <div class="n">${off ? "Sắp có <small>준비 중</small>" : `${done}/${list.length} câu <span class="bar"><i style="width:${list.length ? done / list.length * 100 : 0}%"></i></span>`}</div></div></a>`;
  }
  function home() {
    const total = C.sentences.length, done = store.get("done").length, favs = store.get("fav");
    const pct = total ? Math.round(done / total * 100) : 0;
    const prog = `<div class="progress"><div class="ring" style="--p:${pct}"><b>${pct}%</b></div>
      <div class="t">Đã luyện ${done}/${total} câu<small>연습한 문장</small></div></div>`;
    app.innerHTML = `
      <section class="hero"><img class="plum" src="img/plum.png" alt="">
        <div><h1>Nói tiếng Hàn<br>tự nhiên hơn<small>한국어를 더 자연스럽게</small></h1>
        <p>Nghe giọng người Hàn, đọc theo phiên âm tiếng Việt, ghi âm và so sánh.</p>
        <label class="search"><span>⌕</span><input type="search" placeholder="Tìm câu tiếng Hàn hoặc tiếng Việt" data-search></label></div>
        ${prog}
      </section>
      <div class="progress-m">${prog}</div>
      ${favs.length ? `<section class="sec"><div class="sec-h"><h2>Câu yêu thích<small>즐겨찾기</small></h2><a href="#/fav">Xem tất cả ›</a></div></section>` : ""}
      <div class="groups">${C.groups.map(g => `<section class="sec"><div class="sec-h"><h2>${esc(g.vi)}<small>${esc(g.ko)}</small></h2></div>
        <div class="rail">${C.cats.filter(c => c.group === g.id).map(catCard).join("")}</div></section>`).join("")}</div>
      ${aboutBox()}`;
  }
  function aboutBox() {
    return `<section class="about" id="about"><h2>Về Hàn Âm<small>소개</small></h2>
      <p class="ph-t">[운영자 소개 문구 자리]</p>
      <a class="ph">[연락 링크 자리]</a></section>`;
  }
  function sentenceCard(s, i) {
    const fav = store.get("fav").includes(s.id), done = store.get("done").includes(s.id);
    return `<article class="s" data-id="${s.id}">
      <div class="s-top"><span class="num">${i + 1}</span><div class="main">
        <div class="ko">${esc(s.ko)}</div><div class="sound">${esc(s.sound)}</div>
        <div class="rd">${esc(s.read)}</div><div class="vi">${esc(s.vi)}</div></div>
        <button class="star${fav ? " on" : ""}" data-act="fav" aria-label="Yêu thích">★</button></div>
      <div class="player"><button class="play" data-act="play" aria-label="Phát">▶</button>
        <div class="track"><input class="seek" type="range" min="0" max="1000" value="0" data-act="seek"><div class="time"><span class="cur">0:00.0</span><span class="dur">0:00.0</span></div></div></div>
      <div class="opts"><div class="seg"><button class="on" data-speed="normal">Bình thường</button><button data-speed="slow">Chậm</button></div>
        <button class="chip" data-act="loop">⟲ Lặp lại</button></div>
      <div class="rec"><span class="lbl">Giọng của bạn <small>내 발음</small></span>
        <button class="btn" data-act="rec">🎙 Ghi âm</button>
        <span class="mine"></span>
        <button class="done${done ? " on" : ""}" data-act="done"><i>${done ? "✓" : ""}</i>Đã luyện</button></div>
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
    app.innerHTML = `<a class="back" href="#/">‹ Chủ đề</a>
      <div class="cat-head"><img src="${c.img}" alt=""><h1>${esc(c.vi)}<small>${esc(c.ko)}</small></h1></div>
      <div class="list">${byCat(id).map(sentenceCard).join("")}</div>`;
  }
  function listView(title, ko, items, emptyMsg) {
    app.innerHTML = `<a class="back" href="#/">‹ Chủ đề</a><div class="cat-head"><h1>${title}<small>${ko}</small></h1></div>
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
    document.querySelectorAll("[data-nav]").forEach(el => el.classList.toggle("on", el.dataset.nav === (a === "fav" ? "fav" : a === "about" ? "about" : "home")));
    if (a === "c") catView(b);
    else if (a === "fav") listView("Câu yêu thích", "즐겨찾기", C.sentences.filter(s => store.get("fav").includes(s.id)), "Nhấn ★ để lưu câu bạn muốn luyện lại.");
    else if (a === "search") search(decodeURIComponent(b || ""));
    else if (a === "about") { home(); $("#about").scrollIntoView(); }
    else home();
    if (!new URLSearchParams(location.search).has("demo")) fillDurations();
    window.scrollTo(0, a === "about" ? window.scrollY : 0);
  }

  /* ---------- audio ---------- */
  const audio = new Audio();
  let cur = null; // {card, id}
  const speedOf = card => $(".seg .on", card).dataset.speed;
  function setPlayIcon(card, playing) { $(".play", card).textContent = playing ? "❚❚" : "▶"; }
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
      btn.className = "btn"; btn.textContent = "🎙 Ghi lại";
      $(".mine", card).innerHTML = `<button class="btn fill" data-act="mine">▶ Giọng tôi</button><button class="btn" data-act="compare">⇄ So sánh</button>`;
    };
    rec = mr; mr.start(); btn.className = "btn rec-on"; btn.textContent = "Dừng";
  }
  function playUrl(url) { return new Promise(r => { stopAll(); const a = new Audio(url); a.onended = r; a.play(); }); }

  /* ---------- events ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-act],[data-speed]"); if (!t) return;
    const card = t.closest(".s"); if (!card) return;
    const id = +card.dataset.id;
    if (t.dataset.speed) {
      $(".seg .on", card).classList.remove("on"); t.classList.add("on");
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
      case "done": { const on = store.toggle("done", id); t.classList.toggle("on", on); $("i", t).textContent = on ? "✓" : ""; break; }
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
      $(".cur", cards[0]).textContent = "0:00.8"; $(".dur", cards[0]).textContent = "0:01.9"; $("[data-act=loop]", cards[0]).classList.add("on");
    }
    cards.forEach(c => $(".dur", c).textContent === "0:00.0" && ($(".dur", c).textContent = "0:02.1"));
    if (cards[0]) {
      $("[data-act=rec]", cards[0]).textContent = "🎙 Ghi lại";
      $(".mine", cards[0]).innerHTML = `<button class="btn fill">▶ Giọng tôi</button><button class="btn">⇄ So sánh</button>`;
      $(".star", cards[0]).classList.add("on");
    }
  }
})();
