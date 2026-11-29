/**
 * Slates to States contact form -> Resend -> inbox.
 *
 * Runs as a Cloudflare Worker so the Resend API key never reaches the browser.
 * Secrets / vars (see worker/README.md):
 *   RESEND_API_KEY   secret   from resend.com/api-keys
 *   TO_EMAIL         var      inbox that receives enquiries
 *   FROM_EMAIL       var      "Slates to States Contact <onboarding@resend.dev>" until you verify a domain
 *   ALLOWED_ORIGINS  var      comma-separated sites allowed to post to this worker
 */

const LIMITS = { name: 100, email: 200, type: 60, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const cors = {
      "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };
    const reply = (status, body) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply(405, { ok: false, error: "Method not allowed" });
    if (!allowed.includes(origin)) return reply(403, { ok: false, error: "Origin not allowed" });

    let data;
    try {
      data = await request.json();
    } catch {
      return reply(400, { ok: false, error: "Invalid request" });
    }

    // Honeypot: real visitors never see or fill the "company_website" field.
    if (data.company_website) return reply(200, { ok: true });

    const f = {};
    for (const [key, max] of Object.entries(LIMITS)) {
      f[key] = String(data[key] ?? "").trim().slice(0, max);
    }
    if (!f.name) return reply(400, { ok: false, error: "Please enter your name." });
    if (!EMAIL_RE.test(f.email)) return reply(400, { ok: false, error: "Please enter a valid email address." });

    const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const page = String(data.page || "").slice(0, 300);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_EMAIL,
        to: [env.TO_EMAIL],
        reply_to: f.email, // hit "Reply" in Gmail to answer the visitor directly
        subject: `New enquiry: ${f.type || "Website"} from ${f.name}`,
        text:
          `Name: ${f.name}\nEmail: ${f.email}\nProject type: ${f.type}\nPage: ${page}\n\n` +
          `Message:\n${f.message || "(no message)"}`,
        html:
          `<h2 style="margin:0 0 12px">New website enquiry</h2>` +
          `<p><b>Name:</b> ${esc(f.name)}<br><b>Email:</b> <a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` +
          `<br><b>Project type:</b> ${esc(f.type)}<br><b>Page:</b> ${esc(page)}</p>` +
          `<p><b>Message:</b></p><p style="white-space:pre-wrap">${esc(f.message || "(no message)")}</p>`,
      }),
    });

    if (!res.ok) {
      console.log("Resend error", res.status, await res.text());
      return reply(502, { ok: false, error: "Could not send right now." });
    }
    return reply(200, { ok: true });
  },
};
