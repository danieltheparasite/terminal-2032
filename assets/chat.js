/* Help desk chat. Talks to /api/chat (Gemini). The API key stays on the server. */
(function () {
  "use strict";
  const { $, el } = window.T;
  const chat = $("#chat"), msgs = $("#msgs"), asks = $("#asks"), input = $("#msg");
  const WHY = {
    no_key: "The AI assistant is not connected yet.",
    bad_key: "Google did not accept this site's API key.",
    key_blocked: "Google has blocked this site's API key or project.",
    quota: "Google's usage limit has been reached. Try again later.",
    busy: "Google's AI is overloaded right now. Try again in a moment.",
    slow_down: "Too many questions at once. Try again in a few minutes."
  };
  let pass = null, history = [], waiting = false, opener = null;

  function bubble(who, text) {
    const d = el("div", { class: "msg " + who }); d.textContent = text; msgs.append(d); msgs.scrollTop = msgs.scrollHeight; return d;
  }
  /* shown when Gemini is not connected, so the button still answers */
  function offline() {
    const change = pass.basis === "report" ? pass.say : "This job is not named in the report, so this is an estimate from similar work.";
    return `Your job shows as ${pass.status.toLowerCase()}. ${change} Main reason: ${pass.why.charAt(0).toLowerCase() + pass.why.slice(1)}. A good next step is to build this skill: ${pass.skill.toLowerCase()}.`;
  }

  async function ask(question) {
    if (waiting || !pass) return;
    waiting = true; asks.hidden = true;
    bubble("me", question);
    history.push({ role: "user", text: question });
    const wait = bubble("bot wait", "Typing…");
    let reply = "", problem = "";
    try {
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: stop.signal,
        body: JSON.stringify({ job: pass.name, status: pass.status, basis: pass.basis, report: pass.report, why: pass.why, skill: pass.skill, messages: history.slice(-10) }) });
      clearTimeout(timer);
      const data = await r.json().catch(() => ({}));
      if (r.ok && data.reply) reply = data.reply;
      else problem = r.status === 404 ? WHY.no_key : WHY[data.error] || "The assistant could not answer just now. Try again.";
    } catch (e) { problem = "The assistant could not be reached."; }
    wait.remove();
    if (reply) { bubble("bot", reply.replace(/\*\*/g, "").replace(/^#+\s*/gm, "")); history.push({ role: "model", text: reply }); }
    else {
      const first = history.length === 1;
      history.pop();
      bubble("bot", first ? offline() : problem);
      if (first) bubble("note", problem);
    }
    waiting = false; asks.hidden = false; input.focus();
  }

  function open() {
    opener = document.activeElement; chat.hidden = false; document.documentElement.style.overflow = "hidden";
    if (!msgs.childElementCount) ask(`Why is the job “${pass.name}” ${pass.status.toLowerCase()}?`);
    input.focus();
  }
  function close() { chat.hidden = true; document.documentElement.style.overflow = ""; if (opener) opener.focus(); }

  window.addEventListener("pass", e => {
    pass = e.detail; history = []; msgs.innerHTML = ""; asks.innerHTML = ""; waiting = false;
    ["What should I learn first?", "What jobs could I move to?", "How soon will this happen?"].forEach(q => { const b = el("button", { type: "button" }); b.textContent = q; b.onclick = () => ask(q); asks.append(b); });
  });
  $("#why").onclick = open;
  $("#chatclose").onclick = close;
  chat.addEventListener("click", e => { if (e.target === chat) close(); });
  document.addEventListener("keydown", e => {
    if (chat.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "Tab") { /* keep focus inside the dialog */
      const f = [...chat.querySelectorAll("button,input")].filter(x => x.offsetParent), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  $("#send").addEventListener("submit", e => { e.preventDefault(); const q = input.value.trim(); if (!q || waiting) return; input.value = ""; ask(q); });
})();
