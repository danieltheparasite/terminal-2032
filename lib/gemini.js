// Small shared helper for the two server functions. The API key never reaches the browser.
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// Keys are often pasted with spaces, quotes or "GEMINI_API_KEY=" still attached.
export const apiKey = () => String(process.env.GEMINI_API_KEY || "")
  .trim().replace(/^GEMINI_API_KEY\s*=\s*/, "").replace(/^["']+|["']+$/g, "").trim();

const clean = t => String(t || "").replace(/(AIza|AQ\.)[\w-]+/g, "[key]").replace(/\d{8,}/g, "[number]").slice(0, 240);
const fail = (reason, status = 502) => Object.assign(new Error(reason), { reason, status });

export async function gemini({ system, contents, json = false, timeout = 25000, log = [] }) {
  const key = apiKey();
  if (!key) throw fail("no_key", 503);

  // Your choice first. If a model is overloaded, out of quota or retired, the next one is tried.
  const models = [...new Set([process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"].filter(Boolean))];
  const deadline = Date.now() + timeout;
  let reason = "";
  const note = (model, code, message, why) => {
    log.push({ model, code, message: clean(message) });
    console.error("Gemini error", model, code, clean(message));
    if (!reason || reason === "no_model") reason = why;
  };

  for (const model of models) {
    // Ask for light "thinking" so replies are quick; retry without it if a model rejects the setting.
    for (const quick of [true, false]) {
      const left = deadline - Date.now();
      if (left < 1500) throw fail(reason || "busy");
      let res, data;
      try {
        res = await fetch(`${BASE}/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          signal: AbortSignal.timeout(Math.min(left, 11000)), // never let one slow model use all the time
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: system }] },
            contents,
            generationConfig: {
              maxOutputTokens: 4096,
              ...(json ? { responseMimeType: "application/json" } : {}),
              ...(quick ? { thinkingConfig: { thinkingLevel: "low" } } : {})
            }
          })
        });
        data = await res.json().catch(() => ({}));
      } catch (e) {
        note(model, "no response", e.name + " " + e.message, "busy");
        break;
      }
      if (res.ok) {
        const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought && p.text).map(p => p.text).join("").trim();
        if (text) { log.push({ model, code: 200, message: "ok" }); return text; }
        note(model, 200, "empty reply", "empty");
        break;
      }
      const message = data.error?.message || res.statusText;
      const badKey = res.status === 401 || (res.status === 400 && /api.?key/i.test(message + JSON.stringify(data.error?.details || "")));
      // A problem with the key itself will not be fixed by another model.
      if (badKey || res.status === 403) {
        note(model, res.status, message, badKey ? "bad_key" : "key_blocked");
        throw fail(badKey ? "bad_key" : "key_blocked");
      }
      if (res.status === 400 && quick) continue;
      note(model, res.status, message, res.status === 429 ? "quota" : res.status === 404 ? "no_model" : res.status === 400 ? "rejected" : "busy");
      break;
    }
  }
  throw fail(reason || "busy");
}

// Basic protection for a public endpoint: same site only, and a per-visitor limit.
// (The counter lives in memory, so it is a speed bump rather than a hard cap.)
const hits = new Map();
export function guard(req, res, limit = 30) {
  if (req.method !== "POST") { res.status(405).json({ error: "post_only" }); return false; }
  const origin = req.headers.origin;
  if (origin) {
    let host = "";
    try { host = new URL(origin).host; } catch { /* ignore */ }
    if (host !== req.headers.host) { res.status(403).json({ error: "wrong_origin" }); return false; }
  }
  const who = String(req.headers["x-forwarded-for"] || "local").split(",")[0].trim();
  const now = Date.now(), recent = (hits.get(who) || []).filter(t => now - t < 300000);
  if (recent.length >= limit) { res.status(429).json({ error: "slow_down" }); return false; }
  recent.push(now); hits.set(who, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

export const body = req => {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
};
export const short = (v, n) => String(v ?? "").replace(/[\u0000-\u001f<>]+/g, " ").trim().slice(0, n);
