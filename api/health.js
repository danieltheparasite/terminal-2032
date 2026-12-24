// Open /api/health on your site to see why the chatbot is or is not answering. It never shows the key.
import { gemini, apiKey } from "../lib/gemini.js";

let recent = [];

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const now = Date.now();
  recent = recent.filter(t => now - t < 60000);
  if (recent.length >= 5) return res.status(429).json({ error: "wait_a_minute" });
  recent.push(now);

  if (!apiKey()) {
    return res.status(200).json({ working: false, problem: "no_key", fix: "Add GEMINI_API_KEY in Vercel under Settings, Environment Variables, then redeploy." });
  }
  const tried = [];
  try {
    await gemini({ system: "Reply with the single word ok.", contents: [{ role: "user", parts: [{ text: "ok?" }] }], log: tried });
    res.status(200).json({ working: true, model: tried.at(-1).model, tried });
  } catch (e) {
    const fix = {
      bad_key: "Create a new key at aistudio.google.com/apikey, paste it into Vercel without quotes or spaces, then redeploy.",
      key_blocked: "Read the message below. You may need a new key, a new Google project, or billing turned on.",
      quota: "The free usage limit is used up. Wait, or raise the limit on your Google project.",
      busy: "Google's servers are overloaded. Try again in a few minutes.",
      no_model: "Remove GEMINI_MODEL in Vercel, or set it to a model that exists."
    }[e.reason] || "Read the message below.";
    res.status(200).json({ working: false, problem: e.reason || "failed", fix, tried });
  }
}
