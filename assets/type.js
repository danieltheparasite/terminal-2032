/* The headline fits the screen in both directions. Letters thin out under the pointer,
   can be grabbed and thrown, and shuffle like a departures board when clicked. */
(function () {
  "use strict";
  const { $, $$, el, calm, fx } = window.T;
  const h1 = $("#h1"); if (!h1) return;
  const lines = $$(".ln"), chars = [];
  const hero = h1.closest(".hero"), box = hero.querySelector(":scope > .wrap");
  lines.forEach(l => {
    const w = +l.dataset.w, t = l.textContent.trim(); l.textContent = ""; l.style.fontStretch = w + "%";
    [...t].forEach(c => {
      if (c === " ") { l.append(el("span", { class: "sp" })); return; }
      const s = el("span", { class: "ch" }), inner = el("span"); inner.textContent = c; s.append(inner);
      s.style.setProperty("--w", w); l.append(s); chars.push({ s, inner, c, w, f: 0 });
    });
  });

  /* fit: as wide as the column, but never so tall that the page has to scroll */
  function fit() {
    chars.forEach(c => { c.s.style.fontVariationSettings = ""; c.f = 0; });
    h1.style.width = ""; lines.forEach(l => l.style.fontSize = "0px");
    const cs = getComputedStyle(hero);
    const others = [...box.children].filter(x => x !== h1).reduce((s, x) => {
      const m = getComputedStyle(x); return s + x.offsetHeight + parseFloat(m.marginTop) + parseFloat(m.marginBottom);
    }, 0);
    const room = innerHeight - $("header").offsetHeight - ($(".live") ? $(".live").offsetHeight : 0)
      - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - others - 24;
    const cap = Math.max(innerWidth < 700 ? 52 : 46, room / 3 / .9);
    const avail = h1.clientWidth;
    let widest = 0;
    const sizes = lines.map(l => {
      l.style.fontSize = "100px"; l.style.width = "max-content";
      const w = l.getBoundingClientRect().width; l.style.width = "";
      const size = w ? Math.min(100 * avail * .99 / w, cap) : cap;
      widest = Math.max(widest, w * size / 100);
      return size;
    });
    lines.forEach((l, i) => l.style.fontSize = sizes[i] + "px");
    h1.style.width = Math.min(avail, Math.ceil(widest * 1.01)) + "px";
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
  hero.addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; kick(); });
  hero.addEventListener("pointerleave", () => { px = py = -999; kick(); });

  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?";
  function shuffle(c, time = .5) {
    if (calm || !window.gsap) return;
    gsap.to(c.inner, { duration: time, scrambleText: { text: c.c, chars: ABC, speed: 1 }, onUpdate: () => fx.tick(1500, .012, .03) });
  }
  if (window.gsap && window.Draggable && !calm) {
    chars.forEach(c => {
      if (fx.fine) {
        Draggable.create(c.s, {
          type: "x,y", inertia: false, zIndexBoost: true, minimumMovement: 4,
          onClick: () => shuffle(c),
          onPress: () => { gsap.killTweensOf(c.s); gsap.to(c.s, { scale: 1.12, duration: .2 }); },
          onDragStart: () => c.s.classList.add("held"),
          onRelease: () => {
            c.s.classList.remove("held");
            gsap.to(c.s, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.1, ease: "elastic.out(1,.45)" });
            fx.tick(420, .06);
          },
          onDrag() { gsap.set(c.s, { rotation: Math.max(-25, Math.min(25, this.deltaX * 1.6)) }); }
        });
      } else c.s.addEventListener("click", () => shuffle(c));
    });
  }

  let last = "";
  const refit = () => { const key = innerWidth + "x" + innerHeight; if (key !== last) { last = key; fit(); } };
  addEventListener("resize", () => { if (!hero.hidden) refit(); });
  window.T.fitHeadline = () => { last = ""; refit(); };
  window.T.boardHeadline = () => chars.forEach((c, i) => setTimeout(() => shuffle(c, .45), i * 22));
  refit();
  const ready = () => {
    last = ""; refit();
    if (!calm && window.gsap) {
      gsap.from(chars.map(c => c.inner), { yPercent: 70, opacity: 0, duration: .8, ease: "expo.out", stagger: .018 });
      sweep = -200; kick();
    }
  };
  if (document.fonts) document.fonts.ready.then(ready); else ready();
})();
