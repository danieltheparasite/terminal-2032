/* Interactions shared by every page: search palette, day/night flight, sound, magnetic buttons,
   toasts and, on the long pages, a magnifying section dock. */
(function () {
  "use strict";
  const { $, $$, el, calm, LOGO } = window.T;
  const root = document.documentElement;
  const fine = matchMedia("(pointer:fine)").matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } }
  };
  if (window.gsap) {
    const plugins = ["Draggable", "InertiaPlugin", "Flip", "ScrambleTextPlugin", "ScrollTrigger"].map(n => window[n]).filter(Boolean);
    if (plugins.length) gsap.registerPlugin(...plugins);
  }

  /* ---------- sound: tiny synthesised ticks, off until asked for ---------- */
  let audio = null, soundOn = store.get("t2032-sound") === "on", last = 0;
  function tick(freq = 1800, len = .018, vol = .05) {
    if (!soundOn) return;
    const now = performance.now(); if (now - last < 22) return; last = now;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = "square"; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
    } catch (e) { /* no audio */ }
  }
  const chime = () => { [660, 880, 1100].forEach((f, i) => setTimeout(() => { last = 0; tick(f, .16, .04); }, i * 120)); };

  /* ---------- toasts ---------- */
  const toasts = el("div", { class: "toasts", role: "status", "aria-live": "polite" });
  document.body.append(toasts);
  function toast(text) {
    const t = el("div", { class: "toast" }); t.textContent = text; toasts.append(t);
    setTimeout(() => t.classList.add("out"), 2600); setTimeout(() => t.remove(), 3000);
  }

  /* ---------- night flight (a wipe that grows from the button) ---------- */
  function night(on) {
    if (on) { root.dataset.theme = "dark"; root.classList.add("night"); }
    else { delete root.dataset.theme; root.classList.remove("night"); }
    store.set("t2032-night", on ? "1" : "0");
    window.T.recolor();
    $$(".t-night").forEach(b => b.setAttribute("aria-pressed", on));
  }
  function toggleNight(e) {
    const on = !root.classList.contains("night");
    const x = e && e.clientX ? e.clientX : innerWidth - 40, y = e && e.clientY ? e.clientY : 28;
    root.style.setProperty("--wx", x + "px"); root.style.setProperty("--wy", y + "px");
    tick(on ? 300 : 900, .08);
    if (document.startViewTransition && !calm) {
      root.classList.add("wiping");
      const v = document.startViewTransition(() => night(on));
      v.finished.finally(() => root.classList.remove("wiping"));
    } else night(on);
  }
  function toggleSound() {
    soundOn = !soundOn; store.set("t2032-sound", soundOn ? "on" : "off");
    $$(".t-sound").forEach(b => b.setAttribute("aria-pressed", soundOn));
    if (soundOn) chime();
    toast(soundOn ? "Sound on" : "Sound off");
  }

  /* ---------- header tools ---------- */
  const ICON = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="wave" d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
    night: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.500 10.500z"/></svg>'
  };
  const tools = el("div", { class: "tools" });
  tools.innerHTML =
    `<button type="button" class="tool t-search" aria-label="Search (Ctrl K)" data-tip="Search  Ctrl K">${ICON.search}</button>` +
    `<button type="button" class="tool t-sound wide" aria-label="Sound" aria-pressed="${soundOn}" data-tip="Sound">${ICON.sound}</button>` +
    `<button type="button" class="tool t-night wide" aria-label="Night flight" aria-pressed="false" data-tip="Night flight">${ICON.night}</button>`;
  $("header .wrap").append(tools);
  tools.querySelector(".t-search").onclick = () => palette(true);
  tools.querySelector(".t-sound").onclick = toggleSound;
  tools.querySelector(".t-night").onclick = toggleNight;
  if (store.get("t2032-night") === "1") night(true);

  /* ---------- command palette: pages, actions and every job ---------- */
  const pal = el("div", { class: "pal", role: "dialog", "aria-modal": "true", "aria-label": "Search", hidden: "" });
  pal.innerHTML = `<div class="palbox"><div class="paltop">${LOGO}<input type="text" id="palq" placeholder="Search a job or a page" autocomplete="off" aria-label="Search a job or a page" role="combobox" aria-expanded="true" aria-controls="pall"><kbd class="mono">Esc</kbd></div><ul id="pall" role="listbox"></ul></div>`;
  document.body.append(pal);
  const palq = pal.querySelector("#palq"), pall = pal.querySelector("#pall");
  const go = url => { location.href = url; };
  const BASE = [
    ["Check a job", "Page", () => go("index.html")],
    ["Market outlook", "Page", () => go("outlook.html")],
    ["Your workforce in 2032", "Tool", () => go("outlook.html#planner")],
    ["Roles and transitions", "Page", () => go("roles.html")],
    ["Swipe test: arriving or departing", "Game", () => go("roles.html#swipe")],
    ["Compare two roles", "Tool", () => go("roles.html#compare")],
    ["Skills and training", "Page", () => go("talent.html")],
    ["Training time planner", "Tool", () => go("talent.html#hoursplan")],
    ["Four futures", "Page", () => go("scenarios.html")],
    ["Night flight on or off", "Action", () => toggleNight()],
    ["Sound on or off", "Action", toggleSound]
  ];
  let jobsReady = !!window.JOBS, items = [], at = 0, back = null;
  function needJobs() {
    if (jobsReady || $("#jobsjs")) return;
    const s = el("script", { src: "assets/jobs.js", id: "jobsjs" });
    s.onload = () => { jobsReady = true; if (!pal.hidden) render(); };
    document.body.append(s);
  }
  function render() {
    const q = palq.value.trim().toLowerCase();
    items = BASE.filter(x => !q || x[0].toLowerCase().includes(q)).map(x => ({ label: x[0], kind: x[1], run: x[2] }));
    if (q.length > 1 && window.JOBS) {
      items = window.JOBS.search(q, 7, true).map(({ e }) => ({
        label: e.label, kind: e.job.dir === "a" ? "Arriving" : "Departing", cls: e.job.dir,
        run: () => { if (window.T.checkJob) window.T.checkJob(e.label); else go("index.html?job=" + encodeURIComponent(e.label)); }
      })).concat(items);
    }
    at = 0; pall.innerHTML = "";
    items.forEach((it, i) => {
      const li = el("li", { role: "option", id: "po" + i }), b = el("button", { type: "button", tabindex: "-1" }), a = el("span"), s = el("small", { class: "mono " + (it.cls || "") });
      a.textContent = it.label; s.textContent = it.kind; b.append(a, s); li.append(b); pall.append(li);
      b.onclick = () => run(i); b.onpointermove = () => mark(i);
    });
    if (!items.length) pall.innerHTML = '<li class="none">Nothing found. Press Enter to check it as a job.</li>';
    mark(0);
  }
  function mark(i) {
    at = i; $$("#pall button").forEach((b, k) => b.classList.toggle("sel", k === i));
    palq.setAttribute("aria-activedescendant", "po" + i);
  }
  function run(i) {
    const it = items[i], typed = palq.value.trim(); palette(false);
    if (it) it.run(); else if (typed) go("index.html?job=" + encodeURIComponent(typed));
  }
  function palette(open) {
    if (open === !pal.hidden) return;
    if (open) { back = document.activeElement; needJobs(); pal.hidden = false; palq.value = ""; render(); palq.focus(); tick(); }
    else { pal.hidden = true; if (back && back.focus) back.focus(); }
  }
  palq.addEventListener("input", () => { render(); tick(2200); });
  pal.addEventListener("click", e => { if (e.target === pal) palette(false); });
  pal.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!items.length) return;
      mark((at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
      const b = $$("#pall button")[at]; if (b) b.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); run(at); }
    else if (e.key === "Escape") palette(false);
    else if (e.key === "Tab") { e.preventDefault(); palq.focus(); }
  });
  document.addEventListener("keydown", e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) { e.preventDefault(); palette(pal.hidden); }
  });

  /* ---------- magnetic buttons, key ticks, spotlight ---------- */
  function magnet(nodes, pull = .28) {
    if (calm || !fine || !window.gsap) return;
    nodes.forEach(n => {
      if (n.dataset.mag) return; n.dataset.mag = "1";
      const x = gsap.quickTo(n, "x", { duration: .5, ease: "power3" }), y = gsap.quickTo(n, "y", { duration: .5, ease: "power3" });
      n.addEventListener("pointermove", e => {
        const r = n.getBoundingClientRect(), mx = gsap.getProperty(n, "x"), my = gsap.getProperty(n, "y");
        x((e.clientX - (r.left - mx + r.width / 2)) * pull); y((e.clientY - (r.top - my + r.height / 2)) * pull);
      });
      n.addEventListener("pointerleave", () => { x(0); y(0); });
    });
  }
  document.addEventListener("pointerdown", e => { if (e.target.closest("button,.bigbtn,.btn")) tick(); });
  function spotlight(nodes) {
    if (!fine) return;
    nodes.forEach(n => {
      n.classList.add("spot");
      n.addEventListener("pointermove", e => {
        const r = n.getBoundingClientRect();
        n.style.setProperty("--px", e.clientX - r.left + "px"); n.style.setProperty("--py", e.clientY - r.top + "px");
      });
    });
  }

  window.T.fx = { tick, chime, toast, magnet, spotlight, store, fine, palette };
  magnet($$(".tool,.brand .logo,.bigbtn"));
})();
