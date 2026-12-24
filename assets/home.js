/* The main page: type (or say, or shuffle) a job and get its boarding pass. */
(function () {
  "use strict";
  const { $, el, calm, sign, fx } = window.T, J = window.JOBS;
  const input = $("#job"), sug = $("#sug"), msg = $("#askmsg"), quick = $("#quick");
  const ground = $("#ground"), result = $("#result");
  const gs = window.gsap && !calm ? window.gsap : null;
  let sel = -1, busy = false, current = null, spinning = 0;

  const word = d => d === "a" ? "Arriving" : "Departing";
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const refit = () => { if (window.T.fitHeadline) window.T.fitHeadline(); };

  /* ---------- suggestions ---------- */
  function close() { sug.hidden = true; input.setAttribute("aria-expanded", "false"); sel = -1; }
  function drop() {
    msg.textContent = ""; sel = -1; sug.innerHTML = "";
    const hits = input.value.trim().length > 1 ? J.search(input.value, 5, true) : [];
    if (!hits.length) { close(); return; }
    hits.forEach(({ e }) => {
      const li = el("li", { role: "option" }), b = el("button", { type: "button" }), a = el("span"), s = el("small", { class: e.job.dir });
      a.textContent = e.label; s.textContent = word(e.job.dir); b.append(a, s);
      b.onclick = () => { input.value = e.label; close(); show(e.job, e.label); };
      li.append(b); sug.append(li);
    });
    sug.hidden = false; input.setAttribute("aria-expanded", "true");
  }
  input.addEventListener("input", () => { fx.tick(2100, .01, .025); drop(); });
  input.addEventListener("keydown", e => {
    const bs = [...sug.querySelectorAll("button")];
    if (e.key === "Escape") close();
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !sug.hidden && bs.length) {
      e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length;
      bs.forEach((b, i) => b.classList.toggle("sel", i === sel));
    }
  });
  document.addEventListener("click", e => { if (!e.target.closest(".field")) close(); });

  /* a placeholder that types example jobs until you start */
  if (!calm) {
    const names = ["pilot", "chef", "farmer", "lawyer", "plumber", "designer", "accountant", "electrician"];
    let n = 0, i = 0, dir = 1;
    (function type() {
      let wait = dir > 0 ? 90 : 40;
      if (document.activeElement !== input && !input.value && !document.hidden) {
        i += dir;
        input.placeholder = i > 0 ? "Try “" + names[n].slice(0, i) + "”" : "Type your job";
        if (dir > 0 && i >= names[n].length) { dir = -1; wait = 1500; }
        else if (dir < 0 && i <= 0) { dir = 1; n = (n + 1) % names.length; wait = 900; }
      }
      setTimeout(type, wait);
    })();
    input.addEventListener("focus", () => input.placeholder = "Type your job");
  }

  /* ---------- chips under the box: examples, "which one?" or "what do you do?" ---------- */
  function chips(list) {
    quick.innerHTML = "";
    list.forEach(([label, fn, cls]) => { const b = el("button", { type: "button", class: cls || "" }); b.textContent = label; b.onclick = fn; quick.append(b); });
    if (gs) gs.from(quick.children, { y: 14, opacity: 0, duration: .4, stagger: .04, ease: "back.out(2)", clearProps: "all" });
    setTimeout(() => fx.magnet([...quick.children], .2), 800);
  }
  const examples = () => chips(["Nurse", "Teacher", "Driver", "Cashier", "Software developer"]
    .map(n => [n, () => { input.value = n; submit(n); }])
    .concat([["Surprise me ↻", surprise, "surprise"]]));

  /* slot machine: the box spins through jobs, slows down and lands */
  function surprise() {
    if (busy || spinning) return;
    const all = J.list(), pick = () => all[(Math.random() * all.length) | 0].label;
    close(); msg.textContent = "";
    let n = calm ? 1 : 22;
    (function spin() {
      const name = pick(); input.value = name; fx.tick(900 + n * 40, .02);
      if (--n > 0) spinning = setTimeout(spin, 40 + Math.pow(22 - n, 2) * .55);
      else spinning = setTimeout(() => { spinning = 0; submit(name); }, calm ? 0 : 320);
    })();
  }

  function askBroad(name) {
    msg.textContent = `What do you mostly do as “${name}”? Tap one.`;
    chips(J.BROAD.map(b => [b[0], () => { show({ name: cap(name), pct: null, mil: null, dir: b[1], why: b[2], skill: b[3], basis: "estimate" }, name); msg.textContent = ""; examples(); }]));
    refit();
  }

  /* ---------- the answer ---------- */
  async function classify(name) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 14000);
    try {
      const r = await fetch("/api/classify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ job: name }), signal: stop.signal });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
    finally { clearTimeout(timer); }
  }

  async function submit(text) {
    const name = text.trim();
    if (!name) { back(); input.focus(); if (gs) gs.fromTo(".field", { x: -12 }, { x: 0, duration: .6, ease: "elastic.out(1,.3)", clearProps: "transform" }); return; }
    if (busy) return;
    close();
    const found = J.find(name);
    if (found.note) { back(); msg.textContent = found.note; examples(); refit(); return; }
    if (found.choose) {
      back(); msg.textContent = "Which one is closest?";
      chips(found.choose.map(e => [e.label, () => { input.value = e.label; msg.textContent = ""; show(e.job, e.label); examples(); }]));
      refit();
      return;
    }
    if (found.job) { msg.textContent = ""; examples(); show(found.job, name); return; }

    back();
    busy = true; $("#go").disabled = true; msg.textContent = "Checking the board…"; ground.classList.add("checking");
    const ai = await classify(name);
    busy = false; $("#go").disabled = false; ground.classList.remove("checking");
    if (ai && ai.isJob === false) { msg.textContent = "That does not look like a job. Try another word."; examples(); refit(); return; }
    if (ai && ai.direction) {
      msg.textContent = ""; examples();
      show({ name: cap(name), pct: null, mil: null, dir: ai.direction === "departing" ? "d" : "a", why: ai.reason, skill: ai.skill, basis: "ai" }, name);
      return;
    }
    askBroad(name);
  }
  $("#ask").addEventListener("submit", e => {
    e.preventDefault();
    const bs = sug.querySelectorAll("button");
    if (sel >= 0 && bs[sel]) bs[sel].click(); else submit(input.value);
  });
  window.T.checkJob = name => { input.value = name; submit(name); };

  function sentence(j) {
    if (j.pct != null) return `For every 100 jobs like this today, employers expect ${100 + j.pct} in 2032.`;
    if (j.mil != null) return `About ${Math.abs(j.mil)} million ${j.mil > 0 ? "more" : "fewer"} of these jobs worldwide by 2032.`;
    return j.dir === "a" ? "Expect more of this work in 2032, not less." : "Expect less of this work in 2032, or very different work.";
  }
  const BASIS = { report: "Report figure", estimate: "Estimate", ai: "AI estimate" };

  function barcode(text) {
    const c = $("#barcode").getContext("2d"); c.clearRect(0, 0, 360, 90); c.fillStyle = "#0c0d10";
    let h = 7, x = 0;
    for (let i = 0; x < 356; i++) { h = (h * 31 + text.charCodeAt(i % text.length) + i) % 9973; const w = 2 + h % 7; c.fillRect(x, 0, w, 90); x += w + 2 + (h >> 3) % 5; }
  }

  /* ---------- switching between the question and the ticket (same screen) ---------- */
  function view(ticket) {
    result.hidden = !ticket; ground.hidden = ticket;
    document.body.classList.toggle("ticket", ticket);
    if (!ticket) { $("#hudgate").textContent = "00"; refit(); }
    scrollTo(0, 0);
  }
  function back() { if (!result.hidden) view(false); }

  function show(job, typed) {
    /* keep the person's own words when the report groups them under a longer name */
    const name = typed && job.basis === "report" && typed.length < job.name.length ? cap(typed) : job.name;
    let h = 0; for (const c of job.name) h = (h * 31 + c.charCodeAt(0)) % 89;
    const num = job.pct != null ? Math.abs(job.pct) : job.mil != null ? Math.abs(job.mil) : h + 1;
    const gate = (job.dir === "a" ? "A" : "D") + String(num).padStart(2, "0");
    const change = job.pct != null ? sign(job.pct) + "% by 2032" : job.mil != null ? sign(job.mil) + "m jobs by 2032" : job.basis === "report" ? "Named in the report" : "Not named in the report";
    current = { name, dir: job.dir, pct: job.pct, status: word(job.dir), say: sentence(job), why: job.why, skill: job.skill, basis: job.basis, report: job.basis === "report" ? job.name : null, gate, change, typed: typed || job.name };

    flip(false);
    $("#pfrom").textContent = current.name;
    const st = $("#pstatus"); st.className = "status " + (job.dir === "a" ? "up" : "dn"); st.textContent = current.status;
    $("#psay").textContent = current.say; $("#pwhy").textContent = job.why; $("#pskill").textContent = job.skill;
    $("#pbasis").textContent = BASIS[job.basis]; $("#bbasis").textContent = BASIS[job.basis];
    $("#gatecode").textContent = gate; $("#gchg").textContent = change;
    $("#why").textContent = `Why is my job ${current.status.toLowerCase()}?`;
    $("#save").textContent = "Save ticket";
    const stamp = $("#stamp"); stamp.textContent = job.dir === "a" ? "Cleared to land" : "Final call"; stamp.className = "stamp mono " + (job.dir === "a" ? "up" : "dn");
    barcode(current.name);
    crowdPaint(2027);
    view(true);
    $("#hudgate").textContent = gate;
    remember(current);
    animate(job.dir);
    history.replaceState(null, "", "?job=" + encodeURIComponent(current.typed));
    window.dispatchEvent(new CustomEvent("pass", { detail: current }));
  }

  /* the ticket prints, the status flips in, the stamp lands and a plane takes off or comes in */
  function animate(dir) {
    fx.chime();
    if (!gs) return;
    const st = $("#pstatus"), text = current.status;
    gs.killTweensOf(["#pass", "#passwrap", "#stamp", "#stub", st]);
    gs.set("#stub", { x: 0, y: 0, rotation: 0, opacity: 1 });
    gs.fromTo("#passwrap", { y: 70, scale: .94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .8, ease: "expo.out", clearProps: "transform,opacity" });
    gs.to(st, { duration: .9, scrambleText: { text, chars: "upperCase", speed: .8 }, onUpdate: () => fx.tick(1500, .012, .03) });
    gs.fromTo("#stamp", { scale: 3.2, opacity: 0, rotation: -40 }, { scale: 1, opacity: .9, rotation: -13, duration: .45, delay: .85, ease: "power4.in", onComplete: () => fx.tick(130, .12, .12) });
    flyBy(dir);
  }
  function flyBy(dir) {
    const p = el("div", { class: "flyby", "aria-hidden": "true" }, "✈"); document.body.append(p);
    const w = innerWidth, h = innerHeight, up = dir === "d"; /* departing takes off, arriving comes down to land */
    gs.fromTo(p, { x: -80, y: up ? h * .82 : h * .12, rotation: up ? -24 : 22 },
      { x: w + 80, y: up ? h * .08 : h * .82, rotation: up ? -36 : 4, duration: 1.7, ease: up ? "power2.in" : "power2.out", onComplete: () => p.remove() });
  }

  $("#again").onclick = () => {
    input.value = ""; msg.textContent = ""; history.replaceState(null, "", location.pathname);
    view(false); examples(); if (window.T.boardHeadline) window.T.boardHeadline(); input.focus({ preventScroll: true });
  };

  /* ---------- flip: the back shows 100 people and a year you can scrub ---------- */
  const crowd = $("#crowd"), scrub = $("#scrub"), rear = $("#back"), front = document.querySelector(".face.front");
  for (let i = 0; i < 150; i++) crowd.append(el("i"));
  let autoScrub = null, flipped = false;
  function crowdPaint(year) {
    if (year != null) scrub.value = year;
    if (!current) return;
    const y = +scrub.value, t = (y - 2027) / 5, p = current.pct, people = [...crowd.children];
    const total = p != null ? Math.round(100 + p * t) : 100;
    people.forEach((d, i) => {
      let c = "off";
      if (p != null) c = i < Math.min(100, total) ? "stay" : i < total ? "new" : i < 100 ? "gone" : "off";
      else if (i < 100) c = "stay" + ((i * 37) % 100 < t * 28 ? (current.dir === "a" ? " lit" : " dim") : "");
      if (d.className !== c) d.className = c;
    });
    $("#crowdn").textContent = p != null ? total : current.dir === "a" ? "More" : "Less";
    $("#crowdn").className = (p != null ? total > 100 : t > 0 && current.dir === "a") ? "a" : (p != null ? total < 100 : t > 0 && current.dir === "d") ? "x" : "";
    $("#crowdy").textContent = y < 2027.5 ? "today" : "in " + Math.round(y);
    $("#crowdsay").textContent = p != null
      ? "Drag the year. The report gives the start and end; the years between are a straight line."
      : "The report gives no figure for this job, so this picture shows the direction only, not a number.";
  }
  scrub.addEventListener("input", () => { stopScrub(); crowdPaint(); fx.tick(600 + (+scrub.value - 2027) * 200, .015, .03); });
  function stopScrub() { if (autoScrub) { autoScrub.kill(); autoScrub = null; } }
  function flip(on) {
    flipped = on; $("#pass").classList.toggle("flipped", on);
    $("#flip").setAttribute("aria-pressed", on); $("#flip").textContent = on ? "Flip back" : "Flip ticket";
    rear.inert = !on; front.inert = on;
    stopScrub();
    if (on) {
      crowdPaint(2027);
      if (gs) { const year = { v: 2027 }; autoScrub = gs.to(year, { v: 2032, duration: 2.6, delay: .6, ease: "power1.inOut", onUpdate: () => crowdPaint(year.v) }); }
      else crowdPaint(2032);
    }
  }
  $("#flip").onclick = () => { fx.tick(500, .07); flip(!flipped); };

  /* ---------- tear off the stub to keep the ticket ---------- */
  if (window.Draggable && !calm) {
    let torn = false;
    window.Draggable.create("#stub", {
      type: "x,y", minimumMovement: 6,
      onPress() { torn = false; },
      onDrag() {
        const d = Math.hypot(this.x, this.y);
        this.target.classList.toggle("torn", d > 12);
        window.gsap.set(this.target, { rotation: Math.max(-14, Math.min(14, this.x / 12)) });
        if (d > 90 && !torn) { torn = true; fx.tick(220, .14, .08); }
      },
      onRelease() {
        const t = this.target;
        if (torn) {
          torn = false;
          gs.to(t, { y: this.y + innerHeight, rotation: 40, duration: .7, ease: "power2.in", onComplete: () => {
            save(); gs.set(t, { x: 0, y: -30, rotation: 0, opacity: 0 }); t.classList.remove("torn");
            gs.to(t, { y: 0, opacity: 1, duration: .5, delay: .4, ease: "back.out(2)" });
          } });
        } else { gs.to(t, { x: 0, y: 0, rotation: 0, duration: .8, ease: "elastic.out(1,.4)" }); t.classList.remove("torn"); }
      }
    });
  } else $(".tearhint").hidden = true;

  /* ---------- save the ticket as a picture ---------- */
  function save() {
    if (!current) return;
    const c = document.createElement("canvas"); c.width = 1400; c.height = 700;
    const x = c.getContext("2d");
    const text = (t, px, py, size, weight, color, font, stretch, max) => {
      x.fillStyle = color; if ("fontStretch" in x) x.fontStretch = stretch || "normal";
      x.font = `${weight} ${size}px ${font || "Archivo, Arial, sans-serif"}`;
      let s = size; while (max && x.measureText(t).width > max && s > 18) { s -= 2; x.font = `${weight} ${s}px ${font || "Archivo, Arial, sans-serif"}`; }
      x.fillText(t, px, py);
    };
    const mono = "'IBM Plex Mono', monospace", ink = "#0c0d10", grey = "#555a64";
    x.fillStyle = "#fbfbf7"; x.fillRect(0, 0, 1400, 700);
    x.fillStyle = "#ffc60b"; x.fillRect(0, 0, 1400, 96);
    text("TERMINAL 2032 · BOARDING PASS", 56, 60, 28, 600, ink, mono);
    x.textAlign = "right"; text(BASIS[current.basis].toUpperCase(), 1344, 60, 28, 600, ink, mono); x.textAlign = "left";
    text("YOUR JOB TODAY", 56, 160, 22, 500, grey, mono);
    text(current.name, 56, 224, 58, 800, ink, null, "condensed", 700);
    text("TO", 860, 160, 22, 500, grey, mono); text("2032", 860, 224, 58, 900, ink, null, "expanded");
    text(current.status.toUpperCase(), 52, 420, 170, 900, current.dir === "a" ? "#00754e" : "#c2370a", null, current.dir === "a" ? "normal" : "condensed", 940);
    const words = current.say.split(" "); let line = "", y = 492; x.font = "600 36px Archivo, Arial";
    words.forEach(w => { if (x.measureText(line + w).width > 940) { text(line, 56, y, 36, 600, ink); line = ""; y += 46; } line += w + " "; });
    text(line, 56, y, 36, 600, ink);
    text("LEARN THIS", 56, 610, 22, 500, grey, mono); text(current.skill, 56, 652, 34, 700, ink, null, null, 940);
    x.setLineDash([16, 14]); x.strokeStyle = "#0c0d1066"; x.lineWidth = 5; x.beginPath(); x.moveTo(1040, 96); x.lineTo(1040, 700); x.stroke();
    text("GATE", 1084, 160, 22, 500, grey, mono); text(current.gate, 1080, 310, 170, 900, ink, null, "extra-condensed", 270);
    x.drawImage($("#barcode"), 1084, 540, 260, 90);
    text(location.host || "Terminal 2032", 1084, 668, 20, 500, grey, mono, null, 260);
    c.toBlob(b => {
      const a = el("a", { href: URL.createObjectURL(b), download: "boarding-pass-2032.png" });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      $("#save").textContent = "Saved"; fx.toast("Ticket saved as a picture");
    });
  }
  $("#save").onclick = save;

  $("#share").onclick = async () => {
    if (!current) return;
    const url = location.origin + location.pathname + "?job=" + encodeURIComponent(current.typed);
    const data = { title: "Terminal 2032", text: `${current.name}: ${current.status.toLowerCase()}.`, url };
    try {
      if (navigator.share && !fx.fine) await navigator.share(data);
      else { await navigator.clipboard.writeText(url); fx.toast("Link copied"); }
    } catch (e) { if (e.name !== "AbortError") fx.toast("Copy the address from the top of your browser"); }
  };

  /* gentle 3D tilt with a moving shine */
  const wrap = $("#passwrap"), pass = $("#pass");
  if (!calm && fx.fine) {
    wrap.addEventListener("pointermove", e => {
      if (e.buttons) return;
      const r = wrap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      wrap.style.setProperty("--ry", (x - .5) * 6 + "deg"); wrap.style.setProperty("--rx", (.5 - y) * 6 + "deg");
      pass.style.setProperty("--sx", x * 100 + "%"); pass.style.setProperty("--sy", y * 100 + "%");
    });
    wrap.addEventListener("pointerleave", () => { wrap.style.setProperty("--ry", "0deg"); wrap.style.setProperty("--rx", "0deg"); });
  }

  /* ---------- your recent passes, as a small stack ---------- */
  const deck = $("#deck");
  let trips = [];
  try { trips = JSON.parse(fx.store.get("t2032-trips") || "[]").filter(t => t && typeof t.n === "string").slice(0, 3); } catch (e) { trips = []; }
  function remember(c) {
    trips = [{ n: c.typed, d: c.dir }].concat(trips.filter(t => t.n.toLowerCase() !== c.typed.toLowerCase())).slice(0, 3);
    fx.store.set("t2032-trips", JSON.stringify(trips)); paintDeck();
  }
  function paintDeck() {
    deck.hidden = !trips.length; deck.innerHTML = "";
    trips.forEach((t, i) => { const c = el("span", { class: "card " + (t.d === "a" ? "a" : "d"), style: "--i:" + i }), a = el("b"), s = el("small"); a.textContent = t.n; s.textContent = word(t.d); c.append(a, s); deck.append(c); });
  }
  /* click opens the top pass, then moves it to the back of the stack */
  deck.onclick = () => {
    if (!trips.length) return;
    const top = trips[0];
    window.T.checkJob(top.n);
    if (trips.length > 1) { trips = trips.filter(t => t !== trips[0]).concat(trips[0]); paintDeck(); }
  };
  paintDeck();

  /* ---------- live board at the bottom: one job at a time, tap to check it ---------- */
  const featured = J.report.map(j => ({ label: j.name, dir: j.dir })).filter(x => x.label.length <= 22);
  const flaps = $("#liveflaps"), N = 22;
  for (let i = 0; i < N; i++) flaps.append(el("i", {}, " "));
  let li = (Math.random() * featured.length) | 0, shown = null, flipping = 0, over = false;
  function board(next) {
    shown = featured[next % featured.length]; if (!shown) return;
    const text = shown.label.toUpperCase().padEnd(N).slice(0, N), cells = [...flaps.children];
    $("#live").setAttribute("aria-label", `${shown.label}: ${word(shown.dir)}. Check this job`);
    $("#livest").textContent = word(shown.dir); $("#livest").className = "mono liverow " + shown.dir;
    clearInterval(flipping);
    if (calm) { cells.forEach((c, i) => c.textContent = text[i]); return; }
    let step = 0; const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    flipping = setInterval(() => {
      let moving = false;
      cells.forEach((c, i) => { if (step < 4 + i * .45 && text[i] !== " ") { c.textContent = A[(Math.random() * 26) | 0]; moving = true; } else c.textContent = text[i]; });
      step++; if (!moving) clearInterval(flipping);
    }, 45);
  }
  board(li);
  $("#live").addEventListener("pointerenter", () => over = true);
  $("#live").addEventListener("pointerleave", () => over = false);
  setInterval(() => { if (!over && !calm && !document.hidden && document.activeElement !== $("#live")) board(++li); }, 3800);
  $("#live").onclick = () => { if (shown) window.T.checkJob(shown.label); };

  $("#count").textContent = J.count + " job names on file";
  const clock = () => $("#clock").textContent = new Date().toLocaleTimeString("en-GB");
  clock(); setInterval(clock, 1000);

  /* ---------- the sky: your pointer leaves a flight path; click empty space to launch a plane ---------- */
  const sky = $("#sky"), g = sky.getContext("2d");
  let W = 0, H = 0, trail = [], planes = [], raf = 0;
  new ResizeObserver(() => {
    const r = sky.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; sky.width = W * d; sky.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  }).observe(sky);
  const at = e => { const r = sky.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function draw() {
    raf = 0; const now = performance.now(); g.clearRect(0, 0, W, H);
    const ink = getComputedStyle(ground).color;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 2;
    trail = trail.filter(p => now - p.t < 650);
    g.setLineDash([7, 9]); g.globalAlpha = .3; g.beginPath();
    trail.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke();
    planes = planes.filter(p => p.x > -80 && p.x < W + 80 && p.y > -80 && p.y < H + 80 && p.n++ < 600);
    for (const p of planes) {
      p.a += p.turn; p.v = Math.min(9, p.v + .09); p.x += Math.cos(p.a) * p.v; p.y += Math.sin(p.a) * p.v;
      p.path.push({ x: p.x, y: p.y }); if (p.path.length > 46) p.path.shift();
      g.globalAlpha = .45; g.beginPath(); p.path.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke();
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = 1;
      g.setLineDash([]); g.beginPath(); g.moveTo(20, 0); g.lineTo(-14, -13); g.lineTo(-6, 0); g.lineTo(-14, 13); g.closePath(); g.fill(); g.restore(); g.setLineDash([7, 9]);
    }
    g.globalAlpha = 1; g.setLineDash([]);
    if (trail.length || planes.length) raf = requestAnimationFrame(draw);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  if (!calm) {
    ground.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const p = at(e); p.t = performance.now(); trail.push(p); if (trail.length > 60) trail.shift(); wake(); });
    ground.addEventListener("click", e => {
      if (e.target.closest("button,input,.field,.ch,a") || planes.length > 14) return;
      const p = at(e), right = p.x < W / 2;
      planes.push({ x: p.x, y: p.y, a: right ? -.5 - Math.random() * .4 : Math.PI + .5 + Math.random() * .4, turn: (Math.random() - .5) * .022, v: 2.5, n: 0, path: [] });
      fx.tick(700, .09); wake();
    });
  }

  /* ---------- speak your job (only where the browser can) ---------- */
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $("#mic");
  if (Speech) {
    mic.hidden = false; let rec = null;
    mic.onclick = () => {
      if (rec) { rec.stop(); return; }
      rec = new Speech(); rec.lang = navigator.language || "en-IN"; rec.maxAlternatives = 1;
      mic.classList.add("on"); msg.textContent = "Listening…";
      rec.onresult = e => { const said = e.results[0][0].transcript.replace(/[.?!]+$/, "").replace(/^(i am|i'm|i work as)\s+(a |an )?/i, ""); input.value = said.slice(0, 60); msg.textContent = ""; submit(input.value); };
      rec.onerror = () => { msg.textContent = "Could not hear you. Type your job instead."; };
      rec.onend = () => { mic.classList.remove("on"); if (msg.textContent === "Listening…") msg.textContent = ""; rec = null; };
      try { rec.start(); } catch (e) { rec = null; mic.classList.remove("on"); msg.textContent = ""; }
    };
  }

  examples();
  refit();
  fx.magnet([...document.querySelectorAll("#go,#mic,.actions .btn")], .18);
  /* shareable links: /?job=nurse */
  const q = new URLSearchParams(location.search).get("job");
  if (q) { input.value = q.slice(0, 60); submit(input.value); }
})();
