/* =========================================================
   أيام منيرة — الإضافات: شاشة البداية، التثبيت، التحديث،
   نخلة الورد اليومي، التذكيرات، مواقيت الصلاة والقبلة
   ========================================================= */
(() => {
  "use strict";
  const { store, toast, sourced, ar, $, $$ } = window.AM;

  /* ---------- رقم النسخة وما الجديد ----------
     عند أي تحديث: غيّر VERSION واكتب الميزات الجديدة في SLIDES، وغيّر رقم CACHE في sw.js */
  const VERSION = "1.3";
  // كل شريحة: رسم، عنوان، شرح، ووين يوديه زر «جرّبها»
  const SLIDES = [
    { icon: "🌴", title: "نخلة منيرة", text: "وردك اليومي يسقي نخلتها: أذكار الصباح والمساء، تسبيح ١٠٠، والدعاء لها يُحسب دبل. وتكبر شوي مع كل ورد لين تثمر.", go: "#wird" },
    { icon: "🕌", title: "مواقيت الصلاة والقبلة", text: "مواقيت حسب تقويم أم القرى لمدينتك، وعدّاد للصلاة القادمة، وبوصلة تدلك على القبلة.", go: "#prayer" },
    { icon: "📿", title: "أدعية جديدة من السنة", text: "١٥ دعاء صحيح من جوامع الأدعية النبوية، تلقاها في صفحة الأدعية تحت تصنيف «من السنة».", go: "#duas" },
    { icon: "🔔", title: "تذكير لطيف", text: "يذكّرك بأذكار الصباح والمساء إذا ما قرأتها، ويوم الجمعة يذكّرك تدعي لها في ساعة الاستجابة.", go: "#azkar" },
    { icon: "📸", title: "صور بمقاس الستوري", text: "زر «مشاركة» تحت أي دعاء يسوي لك صورة جاهزة لستوري الانستقرام والسناب.", go: "#duas" },
  ];

  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const dkey = (d = new Date()) => d.toDateString();
  const timeFmt = (d) => d.toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" });

  /* ================= شاشة البداية ================= */
  const splash = $("#splash");
  const firstThisSession = !sessionStorage.getItem("am:splash");
  sessionStorage.setItem("am:splash", "1");
  const splashDone = new Promise((res) => {
    if (!firstThisSession && !standalone) { splash.remove(); return res(); }
    const t0 = performance.now();
    const finish = () => setTimeout(() => {
      splash.classList.add("out");
      setTimeout(() => { splash.remove(); res(); }, 550);
    }, Math.max(0, 1900 - (performance.now() - t0)));
    document.readyState === "complete" ? finish() : addEventListener("load", finish, { once: true });
  });

  /* ================= نوافذ منبثقة ================= */
  function openModal(id) { $("#" + id + "Modal").hidden = $("#" + id + "Back").hidden = false; }
  function closeModal(id) { $("#" + id + "Modal").hidden = $("#" + id + "Back").hidden = true; }

  /* ================= تم التحديث ================= */
  const lastVer = store.get("ver", null);
  store.set("ver", VERSION);
  // الزائر القديم: عنده نسخة محفوظة، أو عنده بيانات من قبل (النسخة الأولى ما كانت تحفظ رقم)
  const oldUser = lastVer ? lastVer !== VERSION : ["favs", "tasbeeh", "theme", "fs", "wird"].some((k) => store.get(k, null) != null) || Object.keys(localStorage).some((k) => k.startsWith("am:az-"));
  const newUser = !lastVer && !oldUser;
  const showTour = oldUser || newUser;
  let slide = 0, tourMode = "new", afterTour = null;
  function paintTour() {
    $("#updTitle").textContent = tourMode === "update" ? "✨ تم تحديث التطبيق — وش الجديد" : "أهلًا في أيام منيرة 🤍";
    $("#tourTrack").style.transform = `translateX(${slide * 100}%)`;
    $$("#tourDots i").forEach((d, i) => d.classList.toggle("on", i === slide));
    $("#tourNext").textContent = slide === SLIDES.length - 1 ? "يلا نبدأ 🤍" : "التالي";
    $("#tourSkip").hidden = slide === SLIDES.length - 1;
  }
  $("#tourTrack").innerHTML = SLIDES.map((s, i) => `<div class="tour-slide">
      <div class="tour-icon">${s.icon}</div><h2>${s.title}</h2><p>${s.text}</p>
      <a class="tour-go" href="${s.go}" data-go>جرّبها ←</a></div>`).join("");
  $("#tourDots").innerHTML = SLIDES.map(() => "<i></i>").join("");
  function openTour(mode) { tourMode = mode; slide = 0; paintTour(); openModal("upd"); }
  const endTour = () => { closeModal("upd"); const f = afterTour; afterTour = null; f?.(); };
  $("#tourNext").onclick = () => { if (slide < SLIDES.length - 1) { slide++; paintTour(); } else endTour(); };
  $("#tourSkip").onclick = $("#updBack").onclick = endTour;
  $("#tourTrack").addEventListener("click", (e) => { if (e.target.closest("[data-go]")) endTour(); });
  let sx = null;
  $("#tourTrack").addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
  $("#tourTrack").addEventListener("touchend", (e) => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) < 40) return;
    slide = Math.max(0, Math.min(SLIDES.length - 1, slide + (dx > 0 ? 1 : -1))); paintTour();
  });
  $("#newsBtn").onclick = () => openTour("update");

  // لو نزلت نسخة جديدة والتطبيق مفتوح
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener("controllerchange", () => toast("تم تحديث التطبيق ✨ — افتحه من جديد"));
  }

  /* ================= شرح التثبيت ================= */
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const inApp = /instagram|fban|fbav|snapchat|tiktok|twitter/i.test(ua);
  let deferred = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; $("#installGo").hidden = false; });

  const SHARE_ICON = '<svg class="inline-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>';
  function steps() {
    if (inApp) return [
      "أنت فاتح الموقع من داخل تطبيق (انستقرام أو غيره)",
      `اضغط النقاط <b>⋯</b> فوق، واختر <b>«الفتح في المتصفح»</b>`,
      "وبعدها اتبع خطوات التثبيت اللي بتطلع لك",
    ];
    if (isIOS) return [
      `اضغط زر <b>المشاركة</b> ${SHARE_ICON} تحت في سفاري`,
      `انزل واختر <b>«إضافة إلى الشاشة الرئيسية»</b>`,
      `اضغط <b>«إضافة»</b> فوق، ويطلع لك على الشاشة 🌴`,
    ];
    return [
      `اضغط النقاط الثلاث <b>⋮</b> فوق في المتصفح`,
      `اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>`,
      `اضغط <b>«تثبيت»</b>، ويطلع لك على الشاشة 🌴`,
    ];
  }
  function showInstall() {
    $("#installSteps").innerHTML = steps().map((s) => `<li><span>${s}</span></li>`).join("");
    $("#installGo").hidden = !deferred;
    openModal("install");
  }
  $("#installLater").onclick = $("#installBack").onclick = () => { closeModal("install"); store.set("installSeen", true); };
  $("#installGo").onclick = async () => {
    if (!deferred) return;
    deferred.prompt(); await deferred.userChoice; deferred = null; closeModal("install");
  };
  if (!standalone) {
    const chip = $("#installChip"); chip.hidden = false; chip.onclick = showInstall;
    const ib = $("#installBtn"); ib.hidden = false; ib.onclick = showInstall;
  }

  // ترتيب الظهور بعد شاشة البداية: التحديث أولًا، ثم شرح التثبيت لأول زيارة
  splashDone.then(() => {
    const install = () => { if (!standalone && !store.get("installSeen", false)) setTimeout(showInstall, 500); };
    if (showTour) { afterTour = install; openTour(oldUser ? "update" : "new"); }
    else install();
  });

  /* ================= نخلة الورد اليومي ================= */
  const STAGES = [
    { at: 0, name: "بذرة", msg: "بذرة صغيرة مدفونة بحب… اسقها بوردك" },
    { at: 6, name: "نبتة", msg: "طلعت أول ورقة خضراء 🌱" },
    { at: 20, name: "فسيلة", msg: "صارت فسيلة، كمّل ولا توقف" },
    { at: 50, name: "نخلة صغيرة", msg: "نخلة صغيرة ترتفع يوم بعد يوم" },
    { at: 100, name: "نخلة باسقة", msg: "ما شاء الله، نخلة باسقة 🌴" },
    { at: 180, name: "نخلة مثمرة", msg: "أثمرت! نسأل الله أن يكون أجرها نورًا لمنيرة" },
  ];
  const MAX_DAY = 5;
  const TASKS = [
    { key: "m", label: "أذكار الصباح", pts: 1, href: "#azkar", hint: "من صفحة الأذكار" },
    { key: "e", label: "أذكار المساء", pts: 1, href: "#azkar", hint: "من صفحة الأذكار" },
    { key: "t", label: "تسبيح ١٠٠ بالمسبحة", pts: 1, href: "#tasbeeh", hint: "من المسبحة" },
    { key: "d", label: "الدعاء لمنيرة", pts: 2, href: "#muniraCard", hint: "سقياه دبل 💧💧" },
  ];

  let wird = store.get("wird", { days: {}, stage: 0 });

  function todayStatus() {
    const az = store.get("az-" + dkey(), {});
    const azDone = (t) => (AZKAR[t] || []).every((z, i) => (az[t + i] || 0) >= z.count);
    const tb = store.get("tasbeeh", {});
    const d = (wird.days[dkey()] || {}).d;
    return { m: azDone("الصباح"), e: azDone("المساء"), t: tb.day === dkey() && tb.today >= 100, d: !!d };
  }
  const ptsOf = (s) => TASKS.reduce((n, t) => n + (s[t.key] ? t.pts : 0), 0);

  function sync() {
    const s = todayStatus();
    wird.days[dkey()] = { ...s, p: ptsOf(s) };
    if (!wird.days[dkey()].p && !s.d) delete wird.days[dkey()];
    store.set("wird", wird);
  }
  const total = () => Object.values(wird.days).reduce((n, d) => n + (d.p || 0), 0);
  const stageOf = (p) => STAGES.reduce((i, s, k) => (p >= s.at ? k : i), 0);
  function dayOffset(n) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; }
  function streak() {
    let n = 0, i = (wird.days[dkey()]?.p ? 0 : 1);
    while (wird.days[dkey(dayOffset(i))]?.p) { n++; i++; }
    return n;
  }
  function wilted() {
    if (wird.days[dkey()]?.p) return false;
    const keys = Object.keys(wird.days);
    if (!keys.length) return false;
    return !wird.days[dkey(dayOffset(1))]?.p; // ما سقاها أمس ولا اليوم
  }

  /* رسم النخلة حسب المرحلة */
  // النخلة تكبر شوي مع كل سقيا: الجذع يطول، السعف يكبر ويزيد، والتمر يطلع آخر شي
  const FULL = 180;
  function palmSVG(p) {
    const leaf = "var(--leaf)", trunk = "var(--trunk)";
    const ground = `<ellipse cx="60" cy="150" rx="46" ry="7" fill="var(--soil)"/>`;
    if (p <= 0) return `<svg viewBox="0 0 120 160" class="pg">${ground}<ellipse cx="60" cy="146" rx="7" ry="5" fill="${trunk}"/></svg>`;
    const f = Math.min(1, Math.sqrt(p / FULL));
    const h = 6 + 90 * f, top = 148 - h;
    const sc = 0.2 + 0.85 * f;
    const n = Math.min(7, 2 + Math.floor(f * 9));
    let stem;
    if (h < 22) stem = `<path d="M60 148V${top}" stroke="${leaf}" stroke-width="${2 + f * 6}" stroke-linecap="round"/>`;
    else {
      const w = 2.5 + 4 * f, base = w + 3 + 4 * f;
      stem = `<path d="M${60 - w} ${top}h${w * 2}c1 ${h * .5} 2 ${h * .8} ${base - w} ${h}h-${base * 2}c${base - w} -${h * .2} ${base - w - 1} -${h * .5} ${base - w} -${h}z" fill="${trunk}"/>`;
      for (let y = top + 8; y < 145; y += 7) stem += `<path d="M${60 - w - (y - top) / 40} ${y}h${w * 2 + (y - top) / 20}" stroke="var(--trunk-line)" stroke-width="1.1"/>`;
    }
    const F = [
      "M0 0C-10-10-26-10-38 0c12-4 26-3 38 2z", "M0 0C10-10 26-10 38 0c-12-4-26-3-38 2z",
      "M0-1C-4-12-2-24 4-30c-2 10-2 20-2 29z",
      "M0 1C-12-2-28 6-36 20c10-9 24-14 36-17z", "M0 1C12-2 28 6 36 20c-10-9-24-14-36-17z",
      "M0 2C-8 4-18 16-20 30c6-12 12-20 20-26z", "M0 2C8 4 18 16 20 30c-6-12-12-20-20-26z",
    ];
    const fronds = F.slice(0, n).map((d) => `<path class="fr" d="${d}" fill="${leaf}"/>`).join("");
    const nd = p >= 140 ? Math.min(7, 1 + Math.floor((p - 140) / 6)) : 0;
    const dates = [0, -6, 6, -9, 9, -3, 3].slice(0, nd).map((x, i) => `<circle cx="${x}" cy="${8 + (i % 3) * 4}" r="3.2" fill="var(--date)"/>`).join("");
    return `<svg viewBox="0 0 120 160" class="pg">${ground}${stem}<g transform="translate(60 ${top + 1}) scale(${sc})">${fronds}${dates}</g></svg>`;
  }

  // تحريك النخلة من حجمها السابق لحجمها الجديد
  let animT = null;
  function drawPalm(p, w) {
    const svg = palmSVG(p);
    for (const id of ["grovePalm", "wirdMiniPalm"]) { const el = $("#" + id); el.innerHTML = svg; el.classList.toggle("wilt", w); }
  }
  function growTo(p, w) {
    const from = Math.min(store.get("wirdShown", p), p);
    store.set("wirdShown", p);
    cancelAnimationFrame(animT);
    if (from === p) return drawPalm(p, w);
    for (const id of ["grovePalm", "wirdMiniPalm"]) {
      const el = $("#" + id).parentElement, drop = document.createElement("span");
      drop.className = "drop"; drop.textContent = `+${ar(p - from)} 💧`; el.append(drop);
      setTimeout(() => drop.remove(), 1800);
    }
    const t0 = performance.now(), D = 1600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
      drawPalm(from + (p - from) * e, w);
      if (k < 1) animT = requestAnimationFrame(step);
    };
    animT = requestAnimationFrame(step);
  }


  const muniraDuas = sourced.filter((d) => d.group === "موتى");
  const muniraDua = muniraDuas[Math.floor(Date.now() / 864e5) % muniraDuas.length];
  $("#muniraText").textContent = muniraDua.text;
  $("#muniraSource").textContent = muniraDua.source || "";
  $("#muniraBtn").onclick = () => {
    const day = wird.days[dkey()] || {};
    if (day.d) return;
    wird.days[dkey()] = { ...day, d: true };
    store.set("wird", wird);
    navigator.vibrate?.([20, 40, 20]);
    toast("جزاك الله خير 🤍 سقيت النخلة مرتين");
    renderWird();
  };

  function renderWird() {
    sync();
    const p = total(), st = stageOf(p), w = wilted(), s = todayStatus();
    if (st > (wird.stage || 0)) {
      wird.stage = st; store.set("wird", wird);
      setTimeout(() => toast(`🌴 كبرت النخلة! صارت ${STAGES[st].name}`), 300);
    }
    const next = STAGES[st + 1];
    const pct = next ? (p - STAGES[st].at) / (next.at - STAGES[st].at) : 1;
    const todayP = ptsOf(s);

    // الصفحة الكاملة
    growTo(p, w);
    $("#groveStage").textContent = STAGES[st].name;
    $("#groveMsg").textContent = w ? "النخلة عطشانة شوي… اشتقنا لك 🤍 سوّ وردك وترجع تخضر" : STAGES[st].msg;
    $("#groveBar").style.width = Math.round(pct * 100) + "%";
    $("#groveNext").textContent = next ? `باقي ${ar(next.at - p)} سقيا وتصير ${next.name}` : "وصلت لأعلى مرحلة — الله يتقبل 🤍";
    $("#streak").textContent = ar(streak());
    $("#points").textContent = ar(p);
    $("#todayScore").textContent = `${ar(todayP)} / ${ar(MAX_DAY)} 💧`;
    $("#tasks").replaceChildren(...TASKS.map((t) => {
      const a = document.createElement("a");
      a.className = "task" + (s[t.key] ? " done" : ""); a.href = t.href;
      a.innerHTML = `<span class="check" aria-hidden="true">${s[t.key] ? "✓" : ""}</span>
        <span class="task-body"><span class="task-title">${t.label}</span><span class="tile-sub">${s[t.key] ? "تم، تقبّل الله" : t.hint}</span></span>
        <span class="task-pts">${"💧".repeat(t.pts)}</span>`;
      if (t.href === "#muniraCard") a.onclick = (e) => { e.preventDefault(); $("#muniraCard").scrollIntoView({ behavior: "smooth", block: "center" }); };
      return a;
    }));
    const mb = $("#muniraBtn"); mb.disabled = s.d; mb.textContent = s.d ? "دعيت لها اليوم ✓" : "دعيت لها 🤍";
    // آخر ٧ أيام
    const names = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
    $("#week").replaceChildren(...[6, 5, 4, 3, 2, 1, 0].map((i) => {
      const d = dayOffset(i), v = wird.days[dkey(d)]?.p || 0;
      const el = document.createElement("div"); el.className = "wday" + (v ? " on" : "") + (i === 0 ? " today" : "");
      el.innerHTML = `<i style="--h:${Math.min(1, v / MAX_DAY)}"></i><span>${names[d.getDay()]}</span>`;
      el.title = `${ar(v)} سقيا`;
      return el;
    }));

    // النسخة المصغرة في الرئيسية
    $("#wirdMiniSub").textContent = w ? "عطشانة… اسقها اليوم 💧" : `${STAGES[st].name} · ورد اليوم ${ar(todayP)}/${ar(MAX_DAY)}${streak() ? " · 🔥" + ar(streak()) : ""}`;
    $("#wirdMiniBar").style.width = Math.round((todayP / MAX_DAY) * 100) + "%";
  }
  renderWird();
  addEventListener("hashchange", () => { renderWird(); renderReminder(); });
  addEventListener("visibilitychange", () => { if (!document.hidden) { renderWird(); renderReminder(); } });
  let rt; document.addEventListener("click", () => { clearTimeout(rt); rt = setTimeout(renderWird, 250); }, true);

  /* ================= التذكيرات داخل التطبيق ================= */
  function renderReminder() {
    const r = $("#reminder"), h = new Date().getHours(), s = todayStatus();
    let txt = "", href = "#azkar";
    if (new Date().getDay() === 5 && !s.d) { txt = "🤍 اليوم جمعة — ادعُ لمنيرة في ساعة الاستجابة، واسقِ نخلتها"; href = "#wird"; }
    else if (h >= 4 && h < 12 && !s.m) txt = "☀️ لا تنسى أذكار الصباح — اضغط هنا";
    else if (h >= 15 && h < 23 && !s.e) txt = "🌙 حان وقت أذكار المساء — اضغط هنا";
    r.hidden = !txt; r.textContent = txt; r.href = href;
  }
  renderReminder();

  /* ================= مواقيت الصلاة (أم القرى) ================= */
  const CITIES = [
    ["الرياض", 24.7136, 46.6753], ["مكة المكرمة", 21.4225, 39.8262], ["المدينة المنورة", 24.4672, 39.6111],
    ["جدة", 21.4858, 39.1925], ["الدمام", 26.4207, 50.0888], ["الخبر", 26.2172, 50.1971],
    ["الأحساء", 25.3830, 49.5860], ["الطائف", 21.2703, 40.4158], ["بريدة", 26.3592, 43.9818],
    ["عنيزة", 26.0844, 43.9935], ["حائل", 27.5114, 41.7208], ["تبوك", 28.3835, 36.5662],
    ["أبها", 18.2164, 42.5053], ["خميس مشيط", 18.3000, 42.7333], ["جازان", 16.8892, 42.5511],
    ["نجران", 17.4917, 44.1322], ["الباحة", 20.0129, 41.4677], ["الجوف (سكاكا)", 29.9697, 40.2064],
    ["عرعر", 30.9753, 41.0381], ["ينبع", 24.0895, 38.0618], ["الجبيل", 27.0046, 49.6460],
    ["حفر الباطن", 28.4328, 45.9708], ["الخرج", 24.1556, 47.3347], ["القريات", 31.3317, 37.3428],
  ];
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  function sunPos(jd) {
    const D = jd - 2451545.0;
    const g = (357.529 + 0.98560028 * D) % 360, q = (280.459 + 0.98564736 * D) % 360;
    const L = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360;
    const e = 23.439 - 0.00000036 * D;
    const RA = (Math.atan2(Math.cos(e * rad) * Math.sin(L * rad), Math.cos(L * rad)) * deg) / 15;
    const decl = Math.asin(Math.sin(e * rad) * Math.sin(L * rad)) * deg;
    let eqt = q / 15 - ((RA % 24) + 24) % 24; eqt = ((eqt + 12) % 24 + 24) % 24 - 12;
    return { decl, eqt };
  }
  function prayerTimes(date, lat, lng) {
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    const jdFix = Date.UTC(y, m - 1, d) / 864e5 + 2440587.5;
    const J = jdFix - lng / 360;
    const noon = (t) => 12 - sunPos(J + t).eqt;
    const ha = (angle, t) => {
      const { decl } = sunPos(J + t);
      const v = (-Math.sin(angle * rad) - Math.sin(decl * rad) * Math.sin(lat * rad)) / (Math.cos(decl * rad) * Math.cos(lat * rad));
      return Math.acos(Math.min(1, Math.max(-1, v))) * deg / 15;
    };
    const asrAngle = (t) => { const { decl } = sunPos(J + t); return -Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * rad))) * deg; };
    const dh = noon(0.5);
    const fajr = dh - ha(18.5, 0.2), sunrise = dh - ha(0.833, 0.25);
    const asr = dh + ha(asrAngle(0.6), 0.6), maghrib = dh + ha(0.833, 0.75);
    const ramadan = (() => { try { return +new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric" }).format(date) === 9; } catch { return false; } })();
    const isha = maghrib + (ramadan ? 2 : 1.5);
    const toDate = (h) => { const t = Date.UTC(y, m - 1, d) + (h - lng / 15) * 3600e3; return new Date(Math.round(t / 60e3) * 60e3); };
    return [
      ["الفجر", toDate(fajr)], ["الشروق", toDate(sunrise)], ["الظهر", toDate(dh + 1 / 60)],
      ["العصر", toDate(asr)], ["المغرب", toDate(maghrib + 1 / 60)], ["العشاء", toDate(isha)],
    ];
  }

  let place = store.get("place", { name: "الرياض", lat: 24.7136, lng: 46.6753 });
  const sel = $("#citySel");
  sel.add(new Option("اختر مدينتك", ""));
  CITIES.forEach(([n]) => sel.add(new Option(n, n)));
  sel.value = CITIES.some((c) => c[0] === place.name) ? place.name : "";
  sel.onchange = () => {
    const c = CITIES.find((x) => x[0] === sel.value); if (!c) return;
    setPlace({ name: c[0], lat: c[1], lng: c[2] });
  };
  $("#locBtn").onclick = () => {
    if (!navigator.geolocation) return toast("جهازك ما يدعم تحديد الموقع");
    toast("نحدد موقعك…");
    navigator.geolocation.getCurrentPosition(
      (p) => { sel.value = ""; setPlace({ name: "موقعك الحالي", lat: p.coords.latitude, lng: p.coords.longitude }); toast("تم تحديد موقعك 📍"); },
      () => toast("ما قدرنا نحدد الموقع — اختر مدينتك من القائمة"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 36e5 }
    );
  };
  function setPlace(p) { place = p; store.set("place", p); renderPrayer(); renderQibla(); }

  function nextPrayer() {
    const now = new Date();
    let list = prayerTimes(now, place.lat, place.lng).filter(([n]) => n !== "الشروق");
    let nx = list.find(([, t]) => t > now);
    if (!nx) { const tm = new Date(now); tm.setDate(tm.getDate() + 1); nx = prayerTimes(tm, place.lat, place.lng)[0]; }
    return nx;
  }
  function leftText(t) {
    const mins = Math.max(0, Math.round((t - new Date()) / 60e3)), h = Math.floor(mins / 60), m = mins % 60;
    return "بعد " + (h ? (h === 1 ? "" : ar(h) + " ") + "ساعة" + (m ? " و" : "") : "") + (m || !h ? ar(m) + " دقيقة" : "");
  }
  function renderPrayer() {
    $("#placeLabel").textContent = `${place.name} · حسب تقويم أم القرى`;
    const now = new Date(), list = prayerTimes(now, place.lat, place.lng), [nn, nt] = nextPrayer();
    $("#ptimes").replaceChildren(...list.map(([n, t]) => {
      const el = document.createElement("div");
      el.className = "ptime" + (n === nn && t.toDateString() === nt.toDateString() ? " next" : "") + (t < now ? " past" : "");
      el.innerHTML = `<span>${n}</span><b>${timeFmt(t)}</b>`;
      return el;
    }));
    $("#npName").textContent = `${nn} · ${timeFmt(nt)}`;
    $("#npLeft").textContent = leftText(nt);
    const ps = $("#prayerStrip"); ps.hidden = false;
    ps.innerHTML = `<span>🕌 ${nn} ${timeFmt(nt)}</span><span class="ps-left">${leftText(nt)}</span>`;
  }
  renderPrayer();
  setInterval(() => { renderPrayer(); renderReminder(); }, 30e3);

  /* ================= القبلة ================= */
  const KAABA = [21.422487, 39.826206];
  function qiblaBearing(lat, lng) {
    const p1 = lat * rad, p2 = KAABA[0] * rad, dl = (KAABA[1] - lng) * rad;
    return (Math.atan2(Math.sin(dl), Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl)) * deg + 360) % 360;
  }
  let qb = 0, heading = null;
  function renderQibla() {
    qb = qiblaBearing(place.lat, place.lng);
    $("#qiblaDeg").textContent = `القبلة على ${ar(Math.round(qb))}° من الشمال`;
    paintCompass();
  }
  function paintCompass() {
    const h = heading ?? 0;
    $("#dial").style.transform = `rotate(${-h}deg)`;
    $("#needle").style.transform = `rotate(${qb}deg)`;
    const diff = Math.abs((((qb - h) % 360) + 540) % 360 - 180);
    const on = heading != null && diff < 5;
    $("#compass").classList.toggle("aligned", on);
    if (on && !paintCompass.was) navigator.vibrate?.(40);
    paintCompass.was = on;
  }
  function onOrient(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
    else if (e.absolute && e.alpha != null) h = 360 - e.alpha;
    if (h == null) return;
    heading = (h + 360) % 360; paintCompass();
  }
  $("#compassBtn").onclick = async () => {
    try {
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== "granted") return toast("نحتاج إذن الحساسات عشان البوصلة");
      }
      addEventListener("deviceorientationabsolute", onOrient);
      addEventListener("deviceorientation", onOrient);
      $("#compassBtn").hidden = true;
      setTimeout(() => { if (heading == null) toast("جهازك ما يدعم البوصلة — استخدم الدرجة المكتوبة"); }, 2500);
    } catch { toast("ما قدرنا نشغّل البوصلة"); }
  };
  renderQibla();
})();
