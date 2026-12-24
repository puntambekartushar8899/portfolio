// Saves a contact message, then emails it. The message is kept even if the email fails.
const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
const TOPICS = ["Job opportunity", "Project enquiry", "General enquiry"];

const secretKey = () => {
  const all = Deno.env.get("SUPABASE_SECRET_KEYS");
  return (all && JSON.parse(all).default) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
};
const rest = (path: string, init: RequestInit = {}) => {
  const key = secretKey();
  const headers: Record<string, string> = { apikey: key, "content-type": "application/json", ...(init.headers as Record<string, string>) };
  if (!key.startsWith("sb_")) headers.authorization = `Bearer ${key}`; // older key format
  return fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/${path}`, { ...init, headers });
};
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  const allowed = Deno.env.get("ALLOWED_ORIGIN");
  if (allowed && req.headers.get("origin") !== allowed) return reply(403, { error: "origin" });
  try {
    const raw = await req.text();
    if (raw.length > 20000) return reply(413, { error: "too long" });
    let d: Record<string, unknown>;
    try { d = JSON.parse(raw); } catch { return reply(400, { error: "invalid" }); }
    if (!d || typeof d !== "object") return reply(400, { error: "invalid" });
    if (d.website) return reply(200, { ok: true }); // hidden field that only bots fill in
    const line = (k: string) => String(d[k] ?? "").replace(/[\r\n]+/g, " ").trim();
    const m = { topic: line("topic"), name: line("name"), email: line("email"), company: line("company"), message: String(d.message ?? "").trim() };
    const ok = TOPICS.includes(m.topic) && m.name && m.name.length <= 100 && /^[^\s@?&,;<>"]+@[^\s@?&,;<>"]+\.[^\s@?&,;<>"]{2,}$/.test(m.email) &&
      m.email.length <= 200 && m.company.length <= 120 && m.message && m.message.length <= 4000;
    if (!ok) return reply(400, { error: "invalid" });

    const saved = await rest("messages", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify(m) });
    if (saved.status === 429) return reply(429, { error: "slow down" }); // the limit is kept by the database
    if (!saved.ok) throw new Error(`save ${saved.status}`);

    const key = Deno.env.get("RESEND_API_KEY"), to = Deno.env.get("NOTIFY_TO");
    if (key && to) {
      try {
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            from: Deno.env.get("NOTIFY_FROM") || "Portfolio <onboarding@resend.dev>", to: [to], reply_to: m.email,
            subject: `${m.topic}: ${m.name}${m.company ? `, ${m.company}` : ""}`,
            text: `${m.message}\n\n${[m.name, m.company, m.email].filter(Boolean).join("\n")}`,
          }),
        });
        if (!r.ok) console.error("email failed", r.status);
      } catch (e) { console.error("email failed", (e as Error).name); }
    }
    return reply(200, { ok: true });
  } catch (e) {
    console.error((e as Error).message);
    return reply(500, { error: "not saved" });
  }
});
