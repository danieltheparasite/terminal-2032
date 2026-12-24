/* Interactions for the four industry pages: section dock, reveals, and one or more hands-on tools each. */
(function () {
  "use strict";
  const { $, $$, el, calm, sign, press, fx } = window.T;
  const page = document.body.dataset.page, J = window.JOBS;
  const gs = window.gsap && !calm ? window.gsap : null;
  const word = d => d === "a" ? "Arriving" : "Departing";
  const fig = j => j.pct != null ? sign(j.pct) + "%" : j.mil != null ? sign(j.mil) + "m" : "";
  const num = n => Math.round(n).toLocaleString("en-IN");

  /* a new section in the same style as the page's own */
  function section(id, tag, title, sub, lede, html, before) {
    const s = el("section", { class: "gate", id });
    s.innerHTML = `<div class="wrap"><div class="ghead"><div><span class="sign mono">${tag}</span><h2>${title} <span>${sub}</span></h2></div><p class="lede muted">${lede}</p></div>${html}</div>`;
    const main = $("main"); main.insertBefore(s, before || null); return s;
  }

  /* ================= outlook ================= */
  if (page === "outlook") {
    section("planner", "Planner", "Your workforce", "in 2032",
      "Drag the headcount. This applies the report's global averages to your number, so your sector and country will differ.",
      `<div class="tool-card plan">
        <div><label class="mono" for="hc">People you employ today</label>
          <div class="big" id="hcbig">500</div>
          <input type="range" id="hcr" min="1" max="5" step="0.01" value="2.699" aria-label="Headcount slider">
          <input type="number" id="hc" min="1" max="1000000" value="500" inputmode="numeric"></div>
        <div class="outs" aria-live="polite">
          <div><span class="mono">Roles created · 15%</span><b class="a" id="o1"></b></div>
          <div><span class="mono">Roles displaced · 9%</span><b class="x" id="o2"></b></div>
          <div><span class="mono">Net change · about 6%</span><b id="o3"></b></div>
          <div><span class="mono">Roles that churn · 23%</span><b id="o4"></b></div>
          <div><span class="mono">People needing training · 64%</span><b id="o5"></b></div>
          <div><span class="mono">Unlikely to get it · 14%</span><b class="x" id="o6"></b></div>
        </div></div>`, $("#forces"));
    const range = $("#hcr"), box = $("#hc");
    const paint = n => {
      $("#hcbig").textContent = num(n);
      $("#o1").textContent = "+" + num(n * .15); $("#o2").textContent = "−" + num(n * .09); $("#o3").textContent = "+" + num(n * .06);
      $("#o4").textContent = num(n * .23); $("#o5").textContent = num(n * .64); $("#o6").textContent = num(n * .14);
    };
    range.oninput = () => { let n = Math.pow(10, +range.value); const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); n = Math.round(n / step) * step; box.value = n; paint(n); fx.tick(500 + +range.value * 200, .012, .03); };
    box.oninput = () => { const n = Math.min(1e6, Math.max(0, +box.value || 0)); range.value = Math.log10(Math.max(10, n)); paint(n); };
    paint(500);

    if (J) {
      const top = d => J.report.filter(j => j.dir === d && j.pct != null).sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, 5)
        .map(j => `<span>${j.name} ${fig(j)}</span>`).join("");
      section("board-split", "Compare", "Who leaves,", "who lands",
        "Drag the handle across. These are the five fastest-moving named roles on each side.",
        `<div class="split" id="split">
          <div class="now"><h3>Departing</h3>${top("d")}</div>
          <div class="then"><h3>Arriving</h3>${top("a")}</div>
          <i class="handle" aria-hidden="true"></i>
          <input type="range" min="0" max="100" value="50" aria-label="Reveal departing or arriving roles">
        </div>`, $("#logbook"));
      const sp = $("#split"), inp = sp.querySelector("input");
      const cut = v => sp.style.setProperty("--cut", v + "%");
      inp.oninput = () => cut(inp.value);
      if (gs && window.ScrollTrigger) {
        const o = { v: 92 };
        cut(o.v);
        gs.to(o, { v: 50, duration: 1.4, ease: "power3.inOut", scrollTrigger: { trigger: sp, start: "top 75%", once: true }, onUpdate: () => { cut(o.v); inp.value = o.v; } });
      }
    }

    /* replay the ten years of forecasts */
    const years = $("#years"), tl = el("div", { class: "timeline" });
    tl.innerHTML = '<button type="button" class="btn" id="replay">Play ten years ▶</button><input type="range" id="edr" min="0" max="5" step="1" value="5" aria-label="Report edition">';
    years.after(tl);
    let playing = 0;
    const pick = i => { const b = years.children[i]; if (b) b.click(); $("#edr").value = i; };
    const stop = () => { clearInterval(playing); playing = 0; $("#replay").textContent = "Play ten years ▶"; };
    $("#edr").oninput = e => { stop(); pick(+e.target.value); fx.tick(900, .02); };
    years.addEventListener("click", e => { const i = [...years.children].indexOf(e.target.closest("button")); if (i >= 0) $("#edr").value = i; });
    $("#replay").onclick = () => {
      if (playing) { stop(); return; }
      let i = 0; pick(0); $("#replay").textContent = "Stop ■";
      playing = setInterval(() => { if (++i > 5) { stop(); return; } pick(i); fx.tick(700 + i * 120, .05); }, 1300);
    };
  }

  /* ================= roles ================= */
  if (page === "roles" && J) {
    const all = J.report.filter(j => j.pct != null || j.mil != null);

    /* 1. swipe test */
    section("swipe", "Swipe test", "Arriving", "or departing?",
      "Drag the card right if you think the job is growing, left if you think it is shrinking. The arrow keys work too.",
      `<div class="swipe" id="swipebox" tabindex="0" aria-label="Swipe test. Left arrow for departing, right arrow for arriving">
        <button type="button" class="swbtn l" id="swl"><span>← Departing</span></button>
        <div class="stack" id="stack"></div>
        <button type="button" class="swbtn r" id="swr"><span>Arriving →</span></button>
      </div>
      <h3 class="score" id="score" aria-live="polite"></h3>`, $("#explore"));
    let deck = [], right = 0, done = 0, locked = false;
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function deal() { deck = shuffle(all.slice()).slice(0, 10); right = done = 0; locked = false; $("#score").textContent = "10 cards. How many can you call?"; top(); }
    function card(j, depth) {
      const c = el("div", { class: "swcard" }, `<span class="mono">Passenger ${done + depth + 1} of 10</span><b></b><span class="mono verdictline">Where is it headed?</span><i class="tagA">Arriving</i><i class="tagD">Departing</i>`);
      c.querySelector("b").textContent = j.name; c.style.zIndex = 5 - depth; c.style.transform = `translateY(${depth * 10}px) scale(${1 - depth * .04})`;
      return c;
    }
    function top() {
      const st = $("#stack"); st.innerHTML = "";
      if (!deck.length) {
        st.innerHTML = `<div class="swcard"><span class="mono">Result</span><b>${right} of 10</b><button type="button" class="bigbtn" id="redo">Play again</button></div>`;
        $("#score").textContent = right >= 8 ? "You read the board well." : right >= 5 ? "Better than a coin toss." : "The board surprises most people.";
        $("#redo").onclick = deal; return;
      }
      deck.slice(0, 3).forEach((j, i) => st.append(card(j, i)));
      const c = st.firstChild, A = c.querySelector(".tagA"), D = c.querySelector(".tagD");
      if (gs && window.Draggable) window.Draggable.create(c, {
        type: "x", allowNativeTouchScrolling: true, zIndexBoost: false,
        onDrag() { gs.set(c, { rotation: this.x / 14 }); A.style.opacity = Math.max(0, this.x / 90); D.style.opacity = Math.max(0, -this.x / 90); },
        onRelease() { if (Math.abs(this.x) > 80) answer(this.x > 0 ? "a" : "d"); else { gs.to(c, { x: 0, rotation: 0, duration: .6, ease: "elastic.out(1,.5)" }); A.style.opacity = D.style.opacity = 0; } }
      });
    }
    function answer(guess) {
      if (locked || !deck.length) return;
      locked = true;
      const j = deck[0], c = $("#stack").firstChild, ok = guess === j.dir;
      if (ok) right++; done++;
      c.querySelector(".verdictline").innerHTML = `<span class="verdict ${j.dir === "a" ? "a" : "x"}" style="color:${j.dir === "a" ? "#00754e" : "#c2370a"}">${ok ? "Correct" : "Not quite"} · ${word(j.dir)} ${fig(j)}</span>`;
      c.querySelector(".tagA").style.opacity = c.querySelector(".tagD").style.opacity = 0;
      $("#score").textContent = `${right} right out of ${done}`;
      fx.tick(ok ? 1200 : 220, .12, .07);
      const next = () => { deck.shift(); locked = false; top(); };
      if (gs) gs.timeline({ onComplete: next }).to(c, { x: 0, rotation: 0, duration: .25 }).to(c, { x: guess === "a" ? 420 : -420, rotation: guess === "a" ? 22 : -22, opacity: 0, duration: .45, ease: "power2.in" }, "+=.85");
      else setTimeout(next, 1200);
    }
    $("#swl").onclick = () => answer("d"); $("#swr").onclick = () => answer("a");
    $("#swipebox").addEventListener("keydown", e => { if (e.key === "ArrowLeft") { e.preventDefault(); answer("d"); } if (e.key === "ArrowRight") { e.preventDefault(); answer("a"); } });
    deal();

    /* 2. compare two roles by dragging them into the gates */
    section("compare", "Compare", "Two roles,", "side by side",
      "Drag a job up into a gate, or just tap it.",
      `<div class="slots" aria-live="polite"><div class="slot" data-i="0"></div><div class="slot" data-i="1"></div></div><div class="pool" id="pool"></div>`, $("#lists"));
    const slots = $$("#compare .slot");
    let held = [null, null], turn = 0;
    function fill(i, j) {
      held[i] = j; const s = slots[i];
      if (!j) { s.className = "slot"; s.innerHTML = `<span class="mono muted">Gate ${i ? "B" : "A"}</span><p class="muted">Drop a job here</p>`; }
      else {
        s.className = "slot full";
        s.innerHTML = `<span class="mono">Gate ${i ? "B" : "A"} · <span class="${j.dir === "a" ? "a" : "x"}">${word(j.dir)}</span></span><b></b><div class="fig ${j.dir === "a" ? "a" : "x"}">${fig(j)}</div><p class="muted"></p><p class="mono"></p>`;
        s.querySelector("b").textContent = j.name; s.querySelector("p.muted").textContent = j.why; s.querySelector("p.mono").textContent = "Learn: " + j.skill;
        if (gs) gs.from(s.children, { y: 16, opacity: 0, stagger: .05, duration: .4, ease: "power3.out" });
      }
      $$("#pool .chip").forEach(c => c.classList.toggle("used", held.some(h => h && h.name === c.dataset.n)));
    }
    all.forEach(j => {
      const c = el("button", { type: "button", class: "chip " + j.dir, "data-n": j.name }); c.textContent = j.name; $("#pool").append(c);
      const place = i => { fill(i, j); turn = 1 - i; fx.tick(800, .06); };
      if (window.Draggable && !calm) window.Draggable.create(c, {
        type: "x,y", minimumMovement: 6, allowNativeTouchScrolling: true,
        onClick: () => place(turn),
        onDrag() { slots.forEach(s => s.classList.toggle("over", this.hitTest(s, "30%"))); },
        onRelease() {
          const i = slots.findIndex(s => this.hitTest(s, "30%"));
          slots.forEach(s => s.classList.remove("over"));
          if (i >= 0 && Math.hypot(this.x, this.y) > 6) place(i);
          gs.to(c, { x: 0, y: 0, duration: .5, ease: "power3.out" });
        }
      });
      else c.onclick = () => place(turn);
      c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); place(turn); } });
    });
    fill(0, all.find(j => j.name === "Nurse") || all[0]); fill(1, all.find(j => j.name === "Cashier") || all[1]);

    /* 3. the role wall: filter, sort, search, flip */
    section("wall", "Role wall", "Every named role,", "one card each",
      "Filter, sort or search. Tap a card to turn it over.",
      `<div class="filters"><input type="search" id="wq" placeholder="Search roles" aria-label="Search roles">
        <button type="button" data-f="all" aria-pressed="true">All</button><button type="button" data-f="a" aria-pressed="false">Arriving</button><button type="button" data-f="d" aria-pressed="false">Departing</button>
        <button type="button" id="wsort" aria-pressed="false">Sort by change</button></div>
      <div class="wall" id="wallgrid"></div><p class="plain" id="wnone" hidden>No named role matches. Try the job checker on the first page.</p>`, $("#lists"));
    const grid = $("#wallgrid");
    const tiles = J.report.map(j => {
      const t = el("button", { type: "button", class: "tile " + j.dir, "aria-pressed": "false" },
        `<span><span class="s1"><b></b><span class="fig">${fig(j) || (j.dir === "a" ? "↗" : "↘")}</span><span class="mono">${word(j.dir)} · tap</span></span><span class="s2"><b></b><span></span><em class="mono"></em></span></span>`);
      t.querySelector(".s1 b").textContent = j.name; t.querySelector(".s2 b").textContent = j.name;
      t.querySelector(".s2 > span").textContent = j.why; t.querySelector("em").textContent = "Learn: " + j.skill;
      t.onclick = () => { const on = t.getAttribute("aria-pressed") !== "true"; t.setAttribute("aria-pressed", on); fx.tick(on ? 700 : 500, .05); };
      grid.append(t); return { t, j };
    });
    let filter = "all", byChange = false;
    function arrange() {
      const q = $("#wq").value.trim().toLowerCase();
      const state = gs && window.Flip ? window.Flip.getState(tiles.map(x => x.t)) : null;
      const size = x => x.j.pct != null ? x.j.pct : x.j.mil != null ? x.j.mil : x.j.dir === "a" ? .1 : -.1;
      tiles.slice().sort((a, b) => byChange ? size(b) - size(a) : 0).forEach(x => {
        x.t.style.display = (filter === "all" || x.j.dir === filter) && x.j.name.toLowerCase().includes(q) ? "" : "none";
        grid.append(x.t);
      });
      $("#wnone").hidden = tiles.some(x => x.t.style.display !== "none");
      if (state) window.Flip.from(state, { duration: .55, ease: "power3.inOut", absolute: true, onEnter: n => gs.fromTo(n, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .4 }), onComplete: () => window.ScrollTrigger && window.ScrollTrigger.refresh() });
    }
    $("#wq").oninput = arrange;
    $$("#wall .filters button[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f; $$("#wall .filters button[data-f]").forEach(x => x.setAttribute("aria-pressed", x === b)); arrange(); });
    $("#wsort").onclick = () => { byChange = !byChange; $("#wsort").setAttribute("aria-pressed", byChange); arrange(); };
  }

  /* ================= talent ================= */
  if (page === "talent") {
    section("hoursplan", "Planner", "Find the time", "before 2032",
      "Set how many hours a week your people can study. Course lengths are Coursera estimates.",
      `<div class="tool-card hp">
        <div><label class="mono" for="hpw">Hours of study per week</label><output id="hpv">2 h</output>
          <input type="range" id="hpw" min="0.5" max="10" step="0.5" value="2">
          <label class="mono" for="hpweek">Weeks from today</label>
          <input type="range" id="hpweek" min="0" max="80" step="1" value="6"><p class="mono" id="hpwk"></p></div>
        <div class="gauge" id="gauge" aria-live="polite"></div></div>`, $("#plans"));
    const C = [["AI literacy, beginner", 7], ["AI literacy, advanced", 20], ["AI automation, beginner", 136]];
    $("#gauge").innerHTML = C.map(c => `<div><p><span>${c[0]}</span><span class="mono"></span></p><i></i></div>`).join("");
    const paint = () => {
      const h = +$("#hpw").value, w = +$("#hpweek").value;
      $("#hpv").textContent = h + " h"; $("#hpwk").textContent = `Week ${w} · ${h * w} hours studied`;
      C.forEach((c, i) => {
        const d = $("#gauge").children[i], k = Math.min(1, h * w / c[1]), need = Math.ceil(c[1] / h);
        d.querySelector("i").style.setProperty("--v", k);
        d.querySelector(".mono").textContent = k >= 1 ? "Done ✓" : `${need} week${need > 1 ? "s" : ""} needed`;
      });
    };
    $("#hpw").oninput = $("#hpweek").oninput = () => { paint(); fx.tick(600 + +$("#hpweek").value * 8, .012, .03); };
    paint();

    /* the suitcase fills as skills are packed */
    const bags = $("#bags"), bar = el("div", { class: "suitcase", "aria-hidden": "true" }, "<i></i>");
    bags.before(bar);
    let full = false;
    bags.addEventListener("click", () => {
      const n = bags.querySelectorAll('[aria-pressed="true"]').length;
      bar.firstChild.style.transform = `scaleX(${n / 10})`;
      if (n === 10 && !full) { fx.chime(); fx.toast("All ten packed"); }
      full = n === 10;
    });
  }

  /* ================= scenarios ================= */
  if (page === "scenarios") {
    const row = el("div", { class: "padrow" });
    row.innerHTML = `<div class="pad" id="pad"><span>Co-pilot economy</span><span class="on">Supercharged progress</span><span>Stalled progress</span><span>Age of displacement</span><button type="button" class="pin-dot" id="pindot" aria-label="Scenario pin. Use the arrow keys to move it">✈</button></div>
      <div><h3>Drag the plane to a future</h3><p class="lede muted">Right means AI improves faster. Up means workers are more ready. The board below follows you.</p></div>`;
    const sw = $("#futures .switches"); sw.before(row);
    const pad = $("#pad"), dot = $("#pindot"), s1 = $$("#s1 button"), s2 = $$("#s2 button");
    let ai = 1, rd = 1, drag = false;
    const home = () => { dot.style.left = ai ? "75%" : "25%"; dot.style.top = rd ? "25%" : "75%"; };
    const marks = () => { const k = (rd ? 0 : 2) + ai; $$("#pad span").forEach((s, i) => s.classList.toggle("on", i === k)); };
    function set(a, r) {
      let changed = false;
      if (a !== ai) { s1[a].click(); changed = true; }
      if (r !== rd) { s2[r].click(); changed = true; }
      if (changed) fx.tick(900, .06);
    }
    s1.forEach((b, i) => b.addEventListener("click", () => { ai = i; marks(); if (!drag) home(); }));
    s2.forEach((b, i) => b.addEventListener("click", () => { rd = i; marks(); if (!drag) home(); }));
    const move = e => {
      const r = pad.getBoundingClientRect(), x = Math.min(.97, Math.max(.03, (e.clientX - r.left) / r.width)), y = Math.min(.97, Math.max(.03, (e.clientY - r.top) / r.height));
      dot.style.left = x * 100 + "%"; dot.style.top = y * 100 + "%"; set(x > .5 ? 1 : 0, y < .5 ? 1 : 0);
    };
    pad.addEventListener("pointerdown", e => { drag = true; pad.setPointerCapture(e.pointerId); dot.classList.add("drag"); move(e); });
    pad.addEventListener("pointermove", e => { if (drag) move(e); });
    const up = () => { if (!drag) return; drag = false; dot.classList.remove("drag"); home(); };
    pad.addEventListener("pointerup", up); pad.addEventListener("pointercancel", up);
    dot.addEventListener("keydown", e => {
      const k = { ArrowLeft: [0, rd], ArrowRight: [1, rd], ArrowUp: [ai, 1], ArrowDown: [ai, 0] }[e.key];
      if (k) { e.preventDefault(); set(k[0], k[1]); }
    });
    home(); marks();
  }

  /* ================= every long page ================= */

  /* dock: jump between sections; icons swell under the pointer */
  const sections = $$("main section[id]").filter(s => s.querySelector("h2,h3"));
  if (sections.length > 1) {
    document.body.classList.add("docked");
    const dock = el("nav", { class: "dock away", "aria-label": "Sections on this page" });
    const label = s => { const t = s.querySelector(".sign"); return t ? t.textContent : s.id === "picture" ? "Big picture" : s.id; };
    sections.forEach((s, i) => {
      const b = el("button", { type: "button", "data-label": label(s), "aria-label": label(s) }); b.textContent = String(i + 1).padStart(2, "0");
      b.onclick = () => s.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); dock.append(b);
    });
    const upb = el("button", { type: "button", "data-label": "Back to top", "aria-label": "Back to top" }); upb.textContent = "↑";
    upb.onclick = () => scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); dock.append(upb);
    document.body.append(dock);
    if (fx.fine && !calm) {
      dock.addEventListener("pointermove", e => [...dock.children].forEach(b => {
        const r = b.getBoundingClientRect(), rail = innerWidth >= 1000;
        const k = Math.max(0, 1 - Math.abs(rail ? e.clientY - (r.top + r.height / 2) : e.clientX - (r.left + r.width / 2)) / 100);
        b.style.setProperty("--s", (rail ? 30 : 38) + k * 20 + "px");
      }));
      dock.addEventListener("pointerleave", () => [...dock.children].forEach(b => b.style.removeProperty("--s")));
    }
    let lastY = scrollY;
    const here = () => {
      /* on phones the dock steps aside while you read downwards, and returns when you scroll back */
      const down = scrollY > lastY + 4, up = scrollY < lastY - 4;
      const away = scrollY < 300 || scrollY + innerHeight > document.documentElement.scrollHeight - 80;
      if (away) dock.classList.add("away"); else if (innerWidth >= 1000 || up) dock.classList.remove("away"); else if (down) dock.classList.add("away");
      lastY = scrollY;
      let on = -1; sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .5) on = i; });
      [...dock.children].forEach((b, i) => b.classList.toggle("on", i === on));
    };
    addEventListener("scroll", here, { passive: true }); here();
  }

  fx.spotlight($$(".moves > div, .card, .tool-card"));
  fx.magnet($$("main .btn"), .18);

  if (gs && window.ScrollTrigger) {
    /* headline figures count up */
    $$(".keys b").forEach(b => {
      const text = b.textContent, m = text.match(/\d+/);
      if (!m || /in|vs/.test(text)) return;
      const o = { v: 0 }, end = +m[0];
      gs.to(o, { v: end, duration: 1.6, ease: "power3.out", onUpdate: () => b.textContent = text.replace(m[0], Math.round(o.v)), onComplete: () => b.textContent = text });
    });
    const title = $(".phero h1");
    if (title) gs.from(title, { yPercent: 18, opacity: 0, duration: .9, ease: "expo.out", clearProps: "all" });
    /* headings slide up and labels shuffle in as they arrive */
    $$("main .gate .ghead").forEach(h => {
      const sign$ = h.querySelector(".sign"), bits = h.querySelectorAll("h2, .lede");
      gs.from(bits, { y: 46, opacity: 0, duration: .8, stagger: .1, ease: "expo.out", clearProps: "all", scrollTrigger: { trigger: h, start: "top 88%", once: true } });
      if (sign$) { const t = sign$.textContent; gs.to(sign$, { duration: .9, scrambleText: { text: t, chars: "upperCase" }, scrollTrigger: { trigger: h, start: "top 88%", once: true } }); }
    });
    gs.utils.toArray(".moves").forEach(m => gs.from(m.children, { y: 40, opacity: 0, duration: .6, stagger: .08, ease: "power3.out", clearProps: "all", scrollTrigger: { trigger: m, start: "top 85%", once: true } }));
    addEventListener("load", () => window.ScrollTrigger.refresh());
  }
  if (location.hash && $(location.hash)) setTimeout(() => $(location.hash).scrollIntoView(), 350);
})();
