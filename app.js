(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ar = (n) => Number(n).toLocaleString("ar-EG");

  /* ---------- تخزين آمن ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem("am:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("am:" + k, JSON.stringify(v)); } catch {} },
  };

  /* ---------- البيانات ---------- */
  const account = ACCOUNT_DUAS.map((d, i) => ({ ...d, id: "a" + i, kind: "account" }));
  const sourced = SOURCED.map((d) => ({ ...d, kind: "sourced" }));
  const all = [...account, ...sourced];
  const byId = Object.fromEntries(all.map((d) => [d.id, d]));

  /* ---------- رسالة قصيرة ---------- */
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 1900);
  }

  /* ---------- الوضع الليلي وحجم الخط ---------- */
  const root = document.documentElement;
  function applyTheme(t) {
    root.dataset.theme = t;
    $("#themeBtn").setAttribute("aria-pressed", t === "dark");
  }
  applyTheme(store.get("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#themeBtn").onclick = () => { const t = root.dataset.theme === "dark" ? "light" : "dark"; applyTheme(t); store.set("theme", t); };

  const sizes = [1, 1.12, 1.25];
  let fs = store.get("fs", 0);
  function applyFs() { root.style.setProperty("--fs", sizes[fs]); $("#fontBtn").setAttribute("aria-pressed", fs > 0); }
  applyFs();
  $("#fontBtn").onclick = () => { fs = (fs + 1) % sizes.length; store.set("fs", fs); applyFs(); toast(["الخط العادي", "خط أكبر", "خط كبير جدًا"][fs]); };

  /* ---------- التاريخ الهجري والمواسم ---------- */
  const now = new Date();
  let hMonth = 0, hDay = 0;
  try {
    const fmt = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" });
    $("#hijri").textContent = fmt.format(now);
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" }).formatToParts(now);
    hMonth = +parts.find((p) => p.type === "month").value;
    hDay = +parts.find((p) => p.type === "day").value;
  } catch { $("#hijri").hidden = true; }

  const banner = $("#banner");
  let season = "", msg = "";
  if (hMonth === 9) { season = "ramadan"; msg = "رمضان كريم 🌙 — اللهم بلّغنا فيه القبول، ولا تنسوها من دعواتكم"; }
  else if (hMonth === 10 && hDay <= 3) { season = "eid"; msg = "عيدكم مبارك — العيد شعور، وقلوب مطمئنة بمن نحب"; }
  else if (hMonth === 12 && hDay <= 9) { season = "hajj"; msg = hDay === 9 ? "يوم عرفة — خير الدعاء دعاء يوم عرفة، فأكثروا منه" : "أقبلت الأيام الأحب إلى الله — أكثروا فيها من التكبير والدعاء"; }
  else if (hMonth === 12 && hDay <= 13) { season = "eid"; msg = "عيدكم مبارك، وتقبّل الله منا ومنكم"; }
  if (season) root.dataset.season = season;
  if (!msg && now.getDay() === 5) msg = "جمعتكم نور 🤍 — في ساعة الاستجابة لا تنسون منيرة من دعائكم، وأكثروا من الصلاة على النبي ﷺ وقراءة سورة الكهف";
  if (msg) { banner.textContent = msg; banner.hidden = false; }

  /* ---------- المفضلة ---------- */
  let favs = new Set(store.get("favs", []));
  const saveFavs = () => store.set("favs", [...favs]);

  /* ---------- بطاقة دعاء ---------- */
  const ICON = {
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
  };
  const readTime = (t) => { const s = Math.max(5, Math.round(t.split(/\s+/).length / 2.2 / 5) * 5); return `تقرأه في ${ar(s)} ثانية`; };

  function actions(d) {
    const wrap = document.createElement("div");
    wrap.className = "card-actions";
    wrap.innerHTML = `
      <button class="act" data-a="copy" aria-label="نسخ الدعاء">${ICON.copy}<span>نسخ</span></button>
      <button class="act" data-a="share" aria-label="مشاركة كصورة">${ICON.share}<span>مشاركة</span></button>
      <button class="act" data-a="fav" aria-label="إضافة للمفضلة" aria-pressed="${favs.has(d.id)}">${ICON.heart}</button>
      <span class="read">${readTime(d.text)}</span>`;
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "copy") copy(d);
      if (b.dataset.a === "share") askShare(d);
      if (b.dataset.a === "fav") toggleFav(d, b);
    });
    return wrap;
  }
  function fillActions(el, d) { el.replaceWith(Object.assign(actions(d), { id: el.id })); }

  function card(d, opts = {}) {
    const a = document.createElement("article");
    a.className = "card" + (d.kind === "account" ? " dua" : "") + (d.text.length > 180 ? " card--wide" : "");
    const meta = d.kind === "account"
      ? `<div class="card-meta"><svg class="palm" aria-hidden="true"><use href="#palm"/></svg><span>أيام منيرة${d.date ? " · " + d.date : ""}</span></div>`
      : `<p class="source">${d.source}</p>`;
    a.innerHTML = `<p class="dua-text">${d.text}</p>${meta}`;
    a.append(actions(d));
    return a;
  }

  async function copy(d) {
    const txt = d.text + (d.source ? `\n— ${d.source}` : "") + "\n\nأيام منيرة 🤍";
    try { await navigator.clipboard.writeText(txt); toast("تم النسخ"); }
    catch { toast("ما قدرنا ننسخ، جرّب مرة ثانية"); }
  }

  function toggleFav(d, btn) {
    favs.has(d.id) ? favs.delete(d.id) : favs.add(d.id);
    saveFavs();
    btn.setAttribute("aria-pressed", favs.has(d.id));
    toast(favs.has(d.id) ? "أُضيف للمفضلة" : "انحذف من المفضلة");
    if (current === "favs") renderFavs();
  }

  /* ---------- مشاركة الدعاء كصورة ---------- */
  function palmImage(color) {
    const sym = $("#palm");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 130"><g fill="${color}">${sym.querySelector("g").innerHTML}</g></svg>`;
    return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  }
  function wrapLines(ctx, text, max) {
    const words = text.split(/\s+/), lines = []; let line = "";
    for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  }
  // نخلة الشعار الأصلية بلون معيّن
  const logoSrc = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "logo-palm.png"; });
  async function tintedLogo(color) {
    const img = await logoSrc; if (!img) return null;
    const t = document.createElement("canvas"); t.width = img.width; t.height = img.height;
    const x = t.getContext("2d"); x.drawImage(img, 0, 0);
    x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, t.width, t.height);
    return t;
  }
  // أول جملة (لين أول فاصلة أو نقاط) تنكتب بني عريض، والباقي وردي
  function splitText(t) {
    const m = t.match(/^(.+?(?:،|\.\.\.|…|:|\.))\s*(.+)$/s);
    return m && m[1].length < t.length * 0.8 ? [m[1], m[2]] : [t, ""];
  }

  // fmt: "story" (1080×1920) أو "post" (1080×1350)
  async function renderImage(d, fmt) {
    try { await document.fonts.ready; } catch {}
    const W = 1080, H = fmt === "story" ? 1920 : 1350;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const pink = all.indexOf(d) % 2 === 1;
    const C = pink
      ? { bg: "#E4C1C3", brand: "#FFF8E6", main: "#6B4226", rest: "#8A5E50", src: "#7D5E48" }
      : { bg: "#FFFDE0", brand: "#C9979A", main: "#8A5A3B", rest: "#C9979A", src: "#9A7A66" };
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
    const R = W - 100, maxW = W - 200;
    const top = fmt === "story" ? 290 : 170, bottom = fmt === "story" ? H - 280 : H - 110;

    // الاسم فوق يمين
    ctx.fillStyle = C.brand; ctx.font = '500 46px Alexandria, sans-serif';
    ctx.fillText("أيـــام مُنيـرة", R, top);

    // النص يمين، في النص عموديًا
    const [p1, p2] = splitText(d.text);
    let s1 = 64, s2 = 48, l1, l2;
    const layout = () => {
      ctx.font = `600 ${s1}px Alexandria, sans-serif`; l1 = wrapLines(ctx, p1, maxW);
      ctx.font = `500 ${s2}px Alexandria, sans-serif`; l2 = p2 ? wrapLines(ctx, p2, maxW) : [];
      return l1.length * s1 * 1.6 + l2.length * s2 * 1.75 + (l2.length ? 10 : 0);
    };
    const room = (bottom - top) - (fmt === "story" ? 520 : 380);
    while (layout() > room && s1 > 34) { s1 -= 4; s2 = Math.max(30, Math.round(s1 * 0.75)); }
    let y = (top + bottom) / 2 - layout() / 2 + s1;
    ctx.fillStyle = C.main; ctx.font = `600 ${s1}px Alexandria, sans-serif`;
    l1.forEach((l) => { ctx.fillText(l, R, y); y += s1 * 1.6; });
    if (l2.length) {
      y += 10 - s1 * 1.6 + s2 * 1.75;
      ctx.fillStyle = C.rest; ctx.font = `500 ${s2}px Alexandria, sans-serif`;
      l2.forEach((l) => { ctx.fillText(l, R, y); y += s2 * 1.75; });
      y -= s2 * 1.75;
    } else y -= s1 * 1.6;
    if (d.source) {
      ctx.fillStyle = C.src; ctx.font = '400 28px Alexandria, sans-serif';
      ctx.fillText(d.source.split(" — ")[0], R, y + 95);
    }

    // النخلة تحت يسار
    const logo = await tintedLogo(C.brand);
    if (logo) { const lw = 96, lh = lw * logo.height / logo.width; ctx.drawImage(logo, 100, bottom - lh, lw, lh); }
    return c;
  }

  async function shareImage(d, fmt) {
    toast("نجهّز الصورة…");
    const c = await renderImage(d, fmt);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    const name = `ayam-munira-${fmt}.png`;
    const file = new File([blob], name, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("انحفظت الصورة");
  }

  // نافذة الاختيار: ستوري أو بوست
  let pending = null;
  const chooser = () => $("#shareModal");
  function askShare(d) { pending = d; chooser().hidden = $("#shareBack").hidden = false; }
  function closeShare() { chooser().hidden = $("#shareBack").hidden = true; }
  $("#shareBack").onclick = $("#shareCancel").onclick = closeShare;
  $$("#shareModal [data-fmt]").forEach((b) => b.onclick = () => { closeShare(); if (pending) shareImage(pending, b.dataset.fmt); });


  /* ---------- الرئيسية ---------- */
  const dayIndex = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  const today = account[dayIndex % account.length];
  $("#todayText").textContent = today.text;
  fillActions($("#todayActions"), today);

  let lastRandom = -1;
  $("#randomBtn").onclick = () => {
    let i; do { i = Math.floor(Math.random() * all.length); } while (i === lastRandom && all.length > 1);
    lastRandom = i; const d = all[i];
    $("#randomText").textContent = d.text;
    fillActions($("#randomActions"), d);
    const rc = $("#randomCard"); rc.hidden = false; rc.style.animation = "none"; rc.offsetHeight; rc.style.animation = "fade .35s ease-out";
    rc.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  /* ---------- كيف تحس ---------- */
  let feelPool = [], feelIdx = 0;
  const fg = $("#feelGrid");
  FEELINGS.forEach((f) => {
    const b = document.createElement("button");
    b.className = "feel"; b.type = "button"; b.role = "listitem"; b.textContent = f.label;
    b.style.setProperty("--tone", f.tone); b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      $$(".feel", fg).forEach((x) => x.setAttribute("aria-pressed", x === b));
      feelPool = all.filter((d) => (d.feel || []).includes(f.key)).sort(() => Math.random() - 0.5);
      feelIdx = 0;
      $("#feelCard").style.setProperty("--tone", f.tone);
      $("#feelLabel").textContent = "لما تكون " + f.label;
      showFeel();
    };
    fg.append(b);
  });
  function showFeel() {
    const d = feelPool[feelIdx % feelPool.length];
    $("#feelText").textContent = d.text;
    $("#feelSource").textContent = d.source || "من أدعية أيام منيرة";
    fillActions($("#feelActions"), d);
    $("#feelNext").hidden = feelPool.length < 2;
    const fc = $("#feelCard"); fc.hidden = false; fc.style.animation = "none"; fc.offsetHeight; fc.style.animation = "fade .35s ease-out";
    fc.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  $("#feelNext").onclick = () => { feelIdx++; showFeel(); };

  /* ---------- قائمة الأدعية ---------- */
  const sunnah = sourced.filter((d) => d.group === "سنة").map((d) => ({ ...d, tags: ["من السنة"] }));
  const duaPool = [...account, ...sunnah];
  const tags = ["الكل", ...new Set(duaPool.flatMap((d) => d.tags || []))];
  let tag = "الكل";
  const chips = $("#chips");
  tags.forEach((t) => {
    const b = document.createElement("button");
    b.className = "chip"; b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", t === tag);
    b.onclick = () => { tag = t; $$(".chip", chips).forEach((x) => x.setAttribute("aria-pressed", x === b)); renderDuas(); };
    chips.append(b);
  });
  const norm = (s) => s.replace(/[ً-ْٰـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  function renderDuas() {
    const q = norm($("#q").value.trim());
    const list = duaPool.filter((d) => (tag === "الكل" || (d.tags || []).includes(tag)) && (!q || norm(d.text).includes(q)));
    const box = $("#duaList"); box.replaceChildren(...list.map((d) => card(d)));
    $("#duaEmpty").hidden = list.length > 0;
  }
  $("#q").addEventListener("input", renderDuas);
  renderDuas();

  $("#deceasedList").append(...sourced.filter((d) => d.group === "موتى").map((d) => card(d)));
  $("#quranList").append(...sourced.filter((d) => d.group === "قرآن").map((d) => card(d)));

  /* ---------- الأذكار ---------- */
  const azTypes = Object.keys(AZKAR);
  let azType = new Date().getHours() >= 15 ? "المساء" : "الصباح";
  let azCounts = store.get("az-" + new Date().toDateString(), {});
  azTypes.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button"; b.role = "tab"; b.textContent = "أذكار " + t;
    b.onclick = () => { azType = t; renderAzkar(); };
    $("#azkarTabs").append(b);
  });
  function renderAzkar() {
    $$("#azkarTabs button").forEach((b, i) => b.setAttribute("aria-selected", azTypes[i] === azType));
    const box = $("#azkarList"); box.replaceChildren();
    AZKAR[azType].forEach((z, i) => {
      const k = azType + i, n = azCounts[k] || 0;
      const a = document.createElement("article");
      a.className = "card zikr" + (n >= z.count ? " done" : ""); a.tabIndex = 0; a.role = "button";
      a.setAttribute("aria-label", `${z.text} — اضغط للعد`);
      a.innerHTML = `<p class="dua-text">${z.text}</p><div class="zikr-foot"><span class="source">${z.source}</span><span class="pill">${ar(Math.min(n, z.count))} / ${ar(z.count)}</span></div>`;
      const tick = () => {
        const c = (azCounts[k] || 0);
        if (c >= z.count) return;
        azCounts[k] = c + 1; store.set("az-" + new Date().toDateString(), azCounts);
        navigator.vibrate?.(azCounts[k] === z.count ? [30, 40, 30] : 12);
        $(".pill", a).textContent = `${ar(azCounts[k])} / ${ar(z.count)}`;
        if (azCounts[k] >= z.count) { a.classList.add("done"); toast("تقبّل الله"); }
      };
      a.onclick = tick; a.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tick(); } };
      box.append(a);
    });
  }
  $("#azkarReset").onclick = () => { Object.keys(azCounts).filter((k) => k.startsWith(azType)).forEach((k) => delete azCounts[k]); store.set("az-" + new Date().toDateString(), azCounts); renderAzkar(); };
  renderAzkar();

  /* ---------- المسبحة ---------- */
  const goals = [33, 100, 1000];
  let tb = store.get("tasbeeh", { word: 0, goal: 33, count: 0, all: 0, day: "", today: 0 });
  if (tb.day !== new Date().toDateString()) { tb.day = new Date().toDateString(); tb.today = 0; }
  const sel = $("#dhikr");
  TASBEEH.forEach((w, i) => sel.add(new Option(w, i)));
  sel.value = tb.word;
  sel.onchange = () => { tb.word = +sel.value; tb.count = 0; saveTb(); paintTb(); };
  goals.forEach((g) => {
    const b = document.createElement("button");
    b.type = "button"; b.role = "radio"; b.textContent = ar(g);
    b.onclick = () => { tb.goal = g; saveTb(); paintTb(); };
    $("#goals").append(b);
  });
  const saveTb = () => store.set("tasbeeh", tb);
  function paintTb() {
    $("#count").textContent = ar(tb.count);
    $("#beadWord").textContent = TASBEEH[tb.word];
    $$("#goals button").forEach((b, i) => b.setAttribute("aria-checked", goals[i] === tb.goal));
    const p = (tb.count % tb.goal) / tb.goal || (tb.count && tb.count % tb.goal === 0 ? 1 : 0);
    $("#ringFg").style.strokeDashoffset = 339.3 * (1 - p);
    $("#todayTotal").textContent = ar(tb.today); $("#allTotal").textContent = ar(tb.all);
  }
  $("#bead").onclick = () => {
    tb.count++; tb.all++; tb.today++; saveTb(); paintTb();
    if (tb.count % tb.goal === 0) {
      navigator.vibrate?.([40, 60, 40]);
      const b = $("#bead"); b.classList.remove("pulse"); b.offsetHeight; b.classList.add("pulse");
      toast(`أتممت ${ar(tb.count)} — تقبّل الله`);
    } else navigator.vibrate?.(10);
  };
  $("#resetCount").onclick = () => { tb.count = 0; saveTb(); paintTb(); toast("تم التصفير"); };
  paintTb();

  /* ---------- المفضلة ---------- */
  function renderFavs() {
    const list = [...favs].map((id) => byId[id]).filter(Boolean);
    $("#favList").replaceChildren(...list.map((d) => card(d)));
    $("#favEmpty").hidden = list.length > 0;
  }

  /* ---------- عن + التثبيت ---------- */
  $("#igLink").href = INSTAGRAM;
  let deferred;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; $("#installBtn").hidden = false; });
  $("#installBtn").onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $("#installBtn").hidden = true; };

  /* ---------- التنقل ---------- */
  const views = $$(".view").map((v) => v.dataset.view);
  let current = "";
  const sheet = $("#sheet"), back = $("#sheetBackdrop");
  const closeSheet = () => { sheet.hidden = back.hidden = true; };
  $("#moreBtn").onclick = () => { sheet.hidden = back.hidden = false; $("a", sheet).focus(); };
  back.onclick = closeSheet;
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  function route() {
    const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
    if (v === current) return;
    current = v;
    $$(".view").forEach((s) => (s.hidden = s.dataset.view !== v));
    $$(".topnav a, .sheet a, .bottomnav a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + v) || a.removeAttribute("aria-current"));
    $$(".topnav a, .sheet a, .bottomnav a").forEach((a) => { if (a.getAttribute("href") === "#" + v) a.setAttribute("aria-current", "page"); });
    const inSheet = ["feel", "azkar", "deceased", "quran", "favs", "about"].includes(v);
    $("#moreBtn").toggleAttribute("aria-current", inSheet);
    if (inSheet) $("#moreBtn").setAttribute("aria-current", "page");
    if (v === "favs") renderFavs();
    closeSheet();
    scrollTo({ top: 0 });
  }
  addEventListener("hashchange", route);
  route();

  window.AM = { store, toast, shareImage, renderImage, sourced, ar, $, $$ };
  dispatchEvent(new Event("am:ready"));

  /* ---------- العمل بدون إنترنت ---------- */
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
