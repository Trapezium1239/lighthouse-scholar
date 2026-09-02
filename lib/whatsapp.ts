/**
 * WhatsApp notification helper for Lighthouse Intel Academy.
 * Uses the configured WhatsApp API endpoint.
 * Falls back gracefully if not configured.
 */

const WHATSAPP_API = process.env.WHATSAPP_API_URL || "";
const WHATSAPP_TOKEN = process.env.WHATSAPP_API_TOKEN || "";

export interface WhatsAppMessage {
  to: string; // phone number with country code, e.g. "2348123456789"
  message: string;
}

/** Send a WhatsApp message. Returns true on success, false on failure. */
export async function sendWhatsApp(msg: WhatsAppMessage): Promise<boolean> {
  if (!WHATSAPP_API || !WHATSAPP_TOKEN) {
    console.log("[WhatsApp] Not configured — skipping send to", msg.to);
    return false;
  }
  try {
    const res = await fetch(WHATSAPP_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: msg.to,
        type: "text",
        text: { body: msg.message },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Format a Nigerian phone number for WhatsApp (ensure 234 prefix). */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return "234" + digits.slice(1);
  return digits;
}

/** Notification templates. */
export function scoreNotification(name: string, course: string, grade: string, pct: number): string {
  return `Dear ${name}, your ${course} score has been uploaded.\n\nGrade: ${grade} (${pct}%)\n\nCheck your portal for full details.\n\n— Lighthouse Intel Academy`;
}

export function paymentReceived(name: string, amount: number, total: number, paid: number, outstanding: number): string {
  return `Dear ${name}, your payment of NGN ${amount.toLocaleString()} has been received.\n\nTotal Fee: NGN ${total.toLocaleString()}\nTotal Paid: NGN ${paid.toLocaleString()}\nOutstanding: NGN ${outstanding.toLocaleString()}\n\n${outstanding === 0 ? "Your account is fully settled!" : "Please complete your outstanding balance."}\n\n— Lighthouse Intel Academy`;
}

export function paymentReminder(name: string, total: number, paid: number, outstanding: number): string {
  return `Dear ${name}, this is a friendly payment reminder.\n\nTotal Fee: NGN ${total.toLocaleString()}\nTotal Paid: NGN ${paid.toLocaleString()}\nOutstanding: NGN ${outstanding.toLocaleString()}\n\nPlease complete your payment to continue classes.\n\n— Lighthouse Intel Academy`;
}
