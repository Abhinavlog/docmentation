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

    let mail = {
      subject: `New enquiry: ${f.type || "Website"} from ${f.name}`,
      text:
        `Name: ${f.name}\nEmail: ${f.email}\nProject type: ${f.type}\nPage: ${page}\n\n` +
        `Message:\n${f.message || "(no message)"}`,
      html:
        `<h2 style="margin:0 0 12px">New website enquiry</h2>` +
        `<p><b>Name:</b> ${esc(f.name)}<br><b>Email:</b> <a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` +
        `<br><b>Project type:</b> ${esc(f.type)}<br><b>Page:</b> ${esc(page)}</p>` +
        `<p><b>Message:</b></p><p style="white-space:pre-wrap">${esc(f.message || "(no message)")}</p>`,
    };

    // Rate calculator "Check": a structured quote gets its own email with the selected items.
    const q = data.quote && typeof data.quote === "object" ? data.quote : null;
    if (q) {
      const s = (v, max = 120) => String(v ?? "").trim().slice(0, max);
      const qq = { ref: s(q.ref, 60), platform: s(q.platform, 40), country: s(q.country, 60), total: s(q.total, 30), timeline: s(q.timeline, 40), support: s(q.support, 60) };
      const items = (Array.isArray(q.items) ? q.items : []).slice(0, 40).map((it) => ({ item: s(it && it.item), price: s(it && it.price, 30) }));
      const rows = items.map((it) => `<tr><td style="padding:6px 12px;border-bottom:1px solid #eee">${esc(it.item)}</td><td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right">${esc(it.price)}</td></tr>`).join("");
      mail = {
        subject: `New quote request ${qq.ref} (${qq.total}, ${qq.platform}) from ${f.name}`,
        text:
          `Reference: ${qq.ref}\nName: ${f.name}\nEmail: ${f.email}\nCountry: ${qq.country}\nPlatform: ${qq.platform}\n` +
          `Timeline: ${qq.timeline}\nSupport: ${qq.support}\n\nSelected:\n` +
          items.map((it) => `- ${it.item}: ${it.price}`).join("\n") +
          `\n\nEstimated total: ${qq.total}\nPage: ${page}\n\nThe visitor asked what's new on offer. Reply to this email to answer them.`,
        html:
          `<h2 style="margin:0 0 4px">New quote request</h2>` +
          `<p style="margin:0 0 16px;font:700 16px monospace">${esc(qq.ref)}</p>` +
          `<p><b>Name:</b> ${esc(f.name)}<br><b>Email:</b> <a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` +
          `<br><b>Country:</b> ${esc(qq.country)}<br><b>Platform:</b> ${esc(qq.platform)}` +
          `<br><b>Timeline:</b> ${esc(qq.timeline)}<br><b>Support:</b> ${esc(qq.support)}</p>` +
          `<table style="border-collapse:collapse;min-width:360px;margin:12px 0">` +
          `<tr><th style="text-align:left;padding:6px 12px;background:#f4f4f8">Selected</th><th style="text-align:right;padding:6px 12px;background:#f4f4f8">Price</th></tr>${rows}` +
          `<tr><td style="padding:8px 12px"><b>Estimated total</b></td><td style="padding:8px 12px;text-align:right"><b>${esc(qq.total)}</b></td></tr></table>` +
          `<p style="color:#666">The visitor asked what's new on offer. Hit Reply to answer them.<br>Page: ${esc(page)}</p>`,
      };
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_EMAIL,
        to: [env.TO_EMAIL],
        reply_to: f.email, // hit "Reply" in Gmail to answer the visitor directly
        ...mail,
      }),
    });

    if (!res.ok) {
      console.log("Resend error", res.status, await res.text());
      return reply(502, { ok: false, error: "Could not send right now." });
    }
    return reply(200, { ok: true });
  },
};
