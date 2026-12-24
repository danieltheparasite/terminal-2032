// Small shared helper for the two server functions. The API key never reaches the browser.
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export async function gemini({ system, contents, json = false, timeout = 25000 }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Object.assign(new Error("no_key"), { status: 503 });

  // Your choice first, then fallbacks in case a model name is retired.
  const models = [...new Set([process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.6-flash", "gemini-flash-latest"].filter(Boolean))];
  const signal = AbortSignal.timeout(timeout);
  let last = 502;

  for (const model of models) {
    // Ask for light "thinking" so replies are quick; retry without it if a model rejects the setting.
    for (const quick of [true, false]) {
      const res = await fetch(`${BASE}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        signal,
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
      if (res.ok) {
        const data = await res.json();
        const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought && p.text).map(p => p.text).join("").trim();
        if (!text) throw Object.assign(new Error("empty_reply"), { status: 502 });
        return text;
      }
      last = res.status;
      console.error("Gemini error", model, res.status, (await res.text()).slice(0, 300));
      if (res.status !== 400) break;
    }
    if (last !== 404 && last !== 400) break;
  }
  throw Object.assign(new Error("gemini_failed"), { status: last === 429 ? 429 : 502 });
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
