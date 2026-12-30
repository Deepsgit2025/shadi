import { NextResponse } from "next/server";
import { canContribute, getCurrentSession } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canContribute(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }

  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return NextResponse.json(
      {
        mode: "click-to-chat",
        error:
          "Official WhatsApp Business API credentials (WHATSAPP_CLOUD_TOKEN and WHATSAPP_PHONE_NUMBER_ID) are not configured on this server. Please use the WhatsApp Click-to-Chat button to send directly from your WhatsApp app.",
      },
      { status: 400 }
    );
  }

  try {
    const b = await request.json();
    const to = String(b.phone ?? "").replace(/[^0-9]/g, "");
    const message = String(b.message ?? "").trim();
    if (!to || !message) {
      return NextResponse.json(
        { error: "Recipient phone number (with country code) and message are required." },
        { status: 400 }
      );
    }

    const res = await fetch(
      `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: message },
        }),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || "WhatsApp Cloud API returned an error." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: "cloud-api",
      messageId: data?.messages?.[0]?.id || null,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to reach WhatsApp Business API." },
      { status: 500 }
    );
  }
}
