/* Shared header, footer and small helpers for every page. */
window.T = (function () {
  "use strict";
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const el = (t, a = {}, h) => { const n = document.createElement(t); for (const k in a) n.setAttribute(k, a[k]); if (h != null) n.innerHTML = h; return n; };
  const NS = "http://www.w3.org/2000/svg";
  const sv = (t, a = {}, txt) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sign = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
  const press = (g, b) => g.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
  const seen = (node, fn) => {
    if (!("IntersectionObserver" in window)) { fn(true); return; }
    new IntersectionObserver(e => fn(e[e.length - 1].isIntersecting), { rootMargin: "80px" }).observe(node);
  };

  const col = {}, themed = [];
  function colors() {
    const s = getComputedStyle(document.documentElement);
    ["ink", "arr", "dep", "line", "board-arr", "board-dep", "flap-ink", "signal", "board"].forEach(n => col[n] = s.getPropertyValue("--" + n).trim());
  }
  colors();
  const recolor = () => { colors(); themed.forEach(f => f()); };
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);

  /* header */
  const page = document.body.dataset.page;
  const NAV = [["home", "index.html", "Check"], ["outlook", "outlook.html", "Outlook"], ["roles", "roles.html", "Roles"], ["talent", "talent.html", "Talent"], ["scenarios", "scenarios.html", "Scenarios"]];
  const LOGO = '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#ffc60b"/><path d="M22 17h25v25h-8V31L22 48l-6-6 17-17H22z" fill="#0c0d10"/></svg>';
  const header = $("header");
  header.innerHTML = `<div class="wrap"><a class="brand" href="index.html">${LOGO}<span>Terminal 2032</span></a><nav class="mono" aria-label="Pages">${NAV.map(n => `<a href="${n[1]}"${n[0] === page ? ' class="on" aria-current="page"' : ""}>${n[2]}</a>`).join("")}</nav></div><div id="prog" aria-hidden="true"></div>`;

  /* footer on the industry pages */
  const foot = $("footer[data-full]");
  if (foot) {
    const i = NAV.findIndex(n => n[0] === page), next = NAV[i + 1] || NAV[0];
    foot.innerHTML = `<div class="wrap">
    <a class="nextgate" href="${next[1]}"><span class="mono">Next gate</span><b>${next[2]} <i aria-hidden="true">↗</i></b></a>
    <h3>Sources</h3>
    <ul>
      <li><a href="https://www.weforum.org/media/future-of-jobs-report-2027-89-million-net-new-jobs-2032">Press release, Future of Jobs Report 2027</a></li>
      <li><a href="https://www.weforum.org/publications/the-future-of-jobs-report-2027/2-jobs-outlook">2027 report: Jobs outlook</a></li>
      <li><a href="https://www.weforum.org/publications/the-future-of-jobs-report-2027/3-skills-outlook">2027 report: Skills outlook</a></li>
      <li><a href="https://www.weforum.org/publications/the-future-of-jobs-report-2027/4-job-transitions-outlook">2027 report: Job transitions</a></li>
      <li><a href="https://reports.weforum.org/docs/WEF_Four_Futures_for_Jobs_in_the_New_Economy_AI_and_Talent_in_2030_2025.pdf">Four Futures for Jobs in the New Economy (2026)</a></li>
      <li><a href="https://www.weforum.org/stories/2026/01/four-ways-ai-impact-job-markets">Summary of the four futures</a></li>
      <li><a href="https://www.weforum.org/press/2025/01/future-of-jobs-report-2025-78-million-new-job-opportunities-by-2030-but-urgent-upskilling-needed-to-prepare-workforces/">Press release, 2025 report</a></li>
      <li><a href="https://www.weforum.org/publications/the-future-of-jobs-report-2023/">Future of Jobs Report 2023</a></li>
      <li><a href="https://www.imf.org/en/publications/fandd/issues/2020/12/wef-future-of-jobs-report-2020-zahidi">IMF Finance &amp; Development on the 2020 report</a></li>
      <li><a href="https://www.weforum.org/media/machines-will-do-more-tasks-than-humans-by-2025-but-robot-revolution-will-still-create-58-million-net-new-jobs-in-next-five-years/">Press release, 2018 report</a></li>
      <li><a href="https://www.weforum.org/media/five-million-jobs-by-2020-the-real-challenge-of-the-fourth-industrial-revolution/">Press release, 2016 report</a></li>
      <li>India: <a href="https://www.masaischool.com/resources/wef-future-of-jobs-report-what-it-means-for-india">Masai School</a>, <a href="https://casrai.org/news/wef-report-ai-disrupt-28-percent-india-jobs-2032-2026">CASRAI</a>, <a href="https://www.caclub.in/2026/12/wef-future-of-jobs-report-2027-india-employment.html">CA Club</a></li>
    </ul>
    <p class="mono" style="margin-top:2rem">A project by Daniel Robinson</p>
    <p class="mono quiet">Report figures are employer expectations for groups of jobs, not a prediction about any one person. Independent project, not produced or endorsed by the World Economic Forum.</p>
  </div>`;
  }

  const bar = () => { const max = document.documentElement.scrollHeight - innerHeight; const p = $("#prog"); if (p) p.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`; };
  addEventListener("scroll", bar, { passive: true }); bar();

  return { $, $$, el, sv, calm, sign, press, seen, col, themed, recolor, LOGO };
})();
