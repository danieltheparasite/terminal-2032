/* The headline: each line is fitted to the full width, and letters thin out under the pointer. */
(function () {
  "use strict";
  const { $, $$, el, calm } = window.T;
  const h1 = $("#h1"); if (!h1) return;
  const lines = $$(".ln"), chars = [];
  lines.forEach(l => {
    const w = +l.dataset.w, t = l.textContent.trim(); l.textContent = ""; l.style.fontStretch = w + "%";
    [...t].forEach(c => {
      if (c === " ") { l.append(el("span", { class: "sp" })); return; }
      const s = el("span", { class: "ch" }); s.textContent = c; s.style.setProperty("--w", w); s.style.animationDelay = chars.length * 18 + "ms";
      l.append(s); chars.push({ s, w, f: 0 });
    });
  });
  function fit() {
    chars.forEach(c => { c.s.style.fontVariationSettings = ""; c.f = 0; });
    const avail = h1.clientWidth, max = innerHeight * .25;
    lines.forEach(l => {
      l.style.fontSize = "100px"; l.style.width = "max-content";
      const w = l.getBoundingClientRect().width; l.style.width = "100%";
      if (w) l.style.fontSize = Math.min(100 * avail * .99 / w, max) + "px";
    });
  }
  let raf = 0, px = -999, py = -999, sweep = null;
  function proximity() {
    raf = 0; let more = false;
    const rects = chars.map(c => c.s.getBoundingClientRect());
    if (sweep != null) { sweep += 26; if (sweep > innerWidth + 400) sweep = null; more = true; }
    chars.forEach((c, i) => {
      const r = rects[i], cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let t = Math.max(0, 1 - Math.hypot(px - cx, py - cy) / 230);
      if (sweep != null) t = Math.max(t, Math.max(0, 1 - Math.abs(sweep - cx) / 220));
      c.f += (t - c.f) * .18; if (Math.abs(t - c.f) > .004) more = true; else c.f = t;
      c.s.style.fontVariationSettings = `"wght" ${Math.round(900 - 720 * c.f)},"wdth" ${Math.round(c.w - (c.w - 62) * c.f * .85)}`;
    });
    if (more) raf = requestAnimationFrame(proximity);
  }
  const kick = () => { if (!raf && !calm) raf = requestAnimationFrame(proximity); };
  const hero = h1.closest(".hero");
  hero.addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; kick(); });
  hero.addEventListener("pointerleave", () => { px = py = -999; kick(); });
  let lastW = 0;
  new ResizeObserver(() => { const w = h1.clientWidth; if (w !== lastW) { lastW = w; fit(); } }).observe(h1);
  if (document.fonts) document.fonts.ready.then(() => { fit(); if (!calm) { sweep = -200; kick(); } });
})();
