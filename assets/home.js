/* The one thing the main page does: type a job, get its boarding pass. */
(function () {
  "use strict";
  const { $, el, calm, sign } = window.T, J = window.JOBS;
  const input = $("#job"), sug = $("#sug"), msg = $("#askmsg"), quick = $("#quick");
  let sel = -1, busy = false, current = null;

  const word = d => d === "a" ? "Arriving" : "Departing";
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- suggestions ---------- */
  function close() { sug.hidden = true; input.setAttribute("aria-expanded", "false"); sel = -1; }
  function drop() {
    msg.textContent = ""; sel = -1; sug.innerHTML = "";
    const hits = input.value.trim().length > 1 ? J.search(input.value, 6, true) : [];
    if (!hits.length) { close(); return; }
    hits.forEach(({ e }) => {
      const li = el("li", { role: "option" }), b = el("button", { type: "button" }), a = el("span"), s = el("small", { class: e.job.dir });
      a.textContent = e.label; s.textContent = word(e.job.dir); b.append(a, s);
      b.onclick = () => { input.value = e.label; close(); show(e.job, e.label); };
      li.append(b); sug.append(li);
    });
    sug.hidden = false; input.setAttribute("aria-expanded", "true");
  }
  input.addEventListener("input", drop);
  input.addEventListener("keydown", e => {
    const bs = [...sug.querySelectorAll("button")];
    if (e.key === "Escape") close();
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !sug.hidden && bs.length) {
      e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length;
      bs.forEach((b, i) => b.classList.toggle("sel", i === sel));
    }
  });
  document.addEventListener("click", e => { if (!e.target.closest(".field")) close(); });

  /* ---------- chips under the box: examples, "which one?" or "what do you do?" ---------- */
  function chips(list) {
    quick.innerHTML = "";
    list.forEach(([label, fn]) => { const b = el("button", { type: "button" }); b.textContent = label; b.onclick = fn; quick.append(b); });
  }
  const examples = () => chips(["Nurse", "Teacher", "Driver", "Cashier", "Software developer"].map(n => [n, () => { input.value = n; submit(n); }]));

  function askBroad(name) {
    msg.textContent = `What do you mostly do as “${name}”? Tap one.`;
    chips(J.BROAD.map(b => [b[0], () => { show({ name: cap(name), pct: null, mil: null, dir: b[1], why: b[2], skill: b[3], basis: "estimate" }); msg.textContent = ""; examples(); }]));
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
    if (!name) { input.focus(); return; }
    if (busy) return;
    close();
    const found = J.find(name);
    if (!found.job) $("#result").hidden = true;
    if (found.note) { msg.textContent = found.note; examples(); return; }
    if (found.choose) {
      msg.textContent = "Which one is closest?";
      chips(found.choose.map(e => [e.label, () => { input.value = e.label; msg.textContent = ""; show(e.job, e.label); examples(); }]));
      return;
    }
    if (found.job) { msg.textContent = ""; examples(); show(found.job, name); return; }

    busy = true; $("#go").disabled = true; msg.textContent = "Checking the board…";
    const ai = await classify(name);
    busy = false; $("#go").disabled = false;
    if (ai && ai.isJob === false) { msg.textContent = "That does not look like a job. Try another word."; examples(); return; }
    if (ai && ai.direction) {
      msg.textContent = ""; examples();
      show({ name: cap(name), pct: null, mil: null, dir: ai.direction === "departing" ? "d" : "a", why: ai.reason, skill: ai.skill, basis: "ai" });
      return;
    }
    askBroad(name);
  }
  $("#ask").addEventListener("submit", e => {
    e.preventDefault();
    const bs = sug.querySelectorAll("button");
    if (sel >= 0 && bs[sel]) bs[sel].click(); else submit(input.value);
  });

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

  function show(job, typed) {
    /* keep the person's own words when the report groups them under a longer name */
    const name = typed && job.basis === "report" && typed.length < job.name.length ? cap(typed) : job.name;
    let h = 0; for (const c of job.name) h = (h * 31 + c.charCodeAt(0)) % 89;
    const num = job.pct != null ? Math.abs(job.pct) : job.mil != null ? Math.abs(job.mil) : h + 1;
    const gate = (job.dir === "a" ? "A" : "D") + String(num).padStart(2, "0");
    const change = job.pct != null ? sign(job.pct) + "% by 2032" : job.mil != null ? sign(job.mil) + "m jobs by 2032" : job.basis === "report" ? "Named in the report" : "Not named in the report";
    current = { name, dir: job.dir, status: word(job.dir), say: sentence(job), why: job.why, skill: job.skill, basis: job.basis, report: job.basis === "report" ? job.name : null, gate, change };

    $("#result").hidden = false;
    $("#pfrom").textContent = current.name;
    const st = $("#pstatus"); st.className = "status " + (job.dir === "a" ? "up" : "dn"); st.textContent = current.status;
    $("#psay").textContent = current.say; $("#pwhy").textContent = job.why; $("#pskill").textContent = job.skill;
    $("#pbasis").textContent = BASIS[job.basis];
    $("#gatecode").textContent = gate; $("#gchg").textContent = change;
    $("#why").textContent = `Why is my job ${current.status.toLowerCase()}?`;
    $("#save").textContent = "Save ticket";
    barcode(current.name);
    const pass = $("#pass"); pass.classList.remove("printing"); void pass.offsetWidth; pass.classList.add("printing");
    $("#result").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    window.dispatchEvent(new CustomEvent("pass", { detail: current }));
  }

  $("#again").onclick = () => { input.value = ""; msg.textContent = ""; examples(); scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); input.focus({ preventScroll: true }); };

  /* ---------- save the ticket as a picture ---------- */
  $("#save").onclick = () => {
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
      $("#save").textContent = "Saved";
    });
  };

  /* gentle 3D tilt */
  const pass = $("#pass");
  if (!calm && matchMedia("(pointer:fine)").matches) {
    pass.addEventListener("pointermove", e => {
      const r = pass.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      pass.style.transform = `rotateY(${(x - .5) * 5}deg) rotateX(${(.5 - y) * 5}deg)`; pass.style.setProperty("--sx", x * 100 + "%"); pass.style.setProperty("--sy", y * 100 + "%");
    });
    pass.addEventListener("pointerleave", () => pass.style.transform = "");
  }

  examples();
  /* shareable links: /?job=nurse */
  const q = new URLSearchParams(location.search).get("job");
  if (q) { input.value = q.slice(0, 60); submit(input.value); }
})();
