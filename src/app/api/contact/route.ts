import { NextResponse } from "next/server";

/**
 * Contact form endpoint. Delivery uses the server-side Resend API key.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "bad-request" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  const honey = String(body.company ?? "").trim();
  const elapsed = Number(body.elapsed ?? 0);

  // Honeypot + time trap: silently accept bots without sending.
  if (honey || !Number.isFinite(elapsed) || elapsed < 2000) {
    return NextResponse.json({ code: "ignored" }, { status: 200 });
  }

  if (!name || !email || !message) {
    return NextResponse.json({ code: "missing-fields" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ code: "invalid-email" }, { status: 400 });
  }

  const mailTo = process.env.MAIL_TO || "hassaanharoon03@gmail.com";
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;

  if (!apiKey || !from) {
    return NextResponse.json({ code: "not-configured" }, { status: 503 });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [mailTo],
        reply_to: email,
        subject: `Portfolio contact from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p>
<p><strong>Email:</strong> ${escapeHtml(email)}</p>
<p>${escapeHtml(message).replace(/\n/g, "<br />")}</p>`,
      }),
    });

    if (!response.ok) {
      console.error("contact send failed", { status: response.status });
      return NextResponse.json({ code: "send-failed" }, { status: 502 });
    }

    return NextResponse.json({ code: "sent" }, { status: 200 });
  } catch (error) {
    console.error("contact send failed", error);
    return NextResponse.json({ code: "send-failed" }, { status: 500 });
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
