import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import {
  createNotification,
  markDelivered,
  markRead,
  SentNotification,
} from "@/lib/notifications";
import { unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET — list notifications for a user with pagination. */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const recipientId = searchParams.get("recipientId") || "";
    const recipientType = searchParams.get("recipientType") || "student";
    const status = searchParams.get("status") || ""; // sent, delivered, read, failed
    const limit = Number(searchParams.get("limit") || "50");
    const offset = Number(searchParams.get("offset") || "0");

    const allNotifications = (await kv.get<SentNotification[]>("notifications")) || [];

    // Filter by recipient
    let filtered = allNotifications.filter(
      (n) => n.recipientId === recipientId && n.recipientType === recipientType
    );

    // Filter by status if provided
    if (status) {
      filtered = filtered.filter((n) => n.status === status);
    }

    // Sort by sent date (newest first)
    filtered.sort(
      (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
    );

    // Apply pagination
    const total = filtered.length;
    const paged = filtered.slice(offset, offset + limit);

    return NextResponse.json({
      notifications: paged,
      total,
      offset,
      hasMore: offset + limit < total,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — create a new notification. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      recipientId,
      recipientType,
      title,
      message,
      channel,
      priority,
      relatedId,
      relatedType,
    } = body;

    if (!recipientId || !recipientType || !title || !message) {
      return NextResponse.json(
        { error: "Missing required fields: recipientId, recipientType, title, message" },
        { status: 400 }
      );
    }

    const notification = createNotification(
      recipientId,
      recipientType,
      title,
      message,
      channel || "in_app",
      priority || "normal",
      relatedId,
      relatedType
    );

    // Store the notification
    const allNotifications = (await kv.get<SentNotification[]>("notifications")) || [];
    allNotifications.push(notification);
    await kv.set("notifications", allNotifications);

    return NextResponse.json({ ok: true, notification });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** PUT — mark notification as delivered/read. */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing notification ID" }, { status: 400 });
    }

    const allNotifications = (await kv.get<SentNotification[]>("notifications")) || [];
    const idx = allNotifications.findIndex((n) => n.id === id);

    if (idx === -1) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    let updated: SentNotification;

    if (status === "delivered") {
      updated = markDelivered(allNotifications[idx]);
    } else if (status === "read") {
      updated = markRead(allNotifications[idx]);
    } else {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    allNotifications[idx] = updated;
    await kv.set("notifications", allNotifications);

    return NextResponse.json({ ok: true, notification: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** DELETE — remove a notification. */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing notification ID" }, { status: 400 });
    }

    const allNotifications = (await kv.get<SentNotification[]>("notifications")) || [];
    const remaining = allNotifications.filter((n) => n.id !== id);
    await kv.set("notifications", remaining);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — get notification statistics. */
export async function GET_STATISTICS(request: NextRequest) {
  try {
    const allNotifications = (await kv.get<SentNotification[]>("notifications")) || [];

    const total = allNotifications.length;
    const byStatus = {
      sent: allNotifications.filter((n) => n.status === "sent").length,
      delivered: allNotifications.filter((n) => n.status === "delivered").length,
      read: allNotifications.filter((n) => n.status === "read").length,
      failed: allNotifications.filter((n) => n.status === "failed").length,
    };

    const byChannel = {
      in_app: allNotifications.filter((n) => n.channel === "in_app").length,
      email: allNotifications.filter((n) => n.channel === "email").length,
      whatsapp: allNotifications.filter((n) => n.channel === "whatsapp").length,
      sms: allNotifications.filter((n) => n.channel === "sms").length,
    };

    const byPriority = {
      low: allNotifications.filter((n) => n.priority === "low").length,
      normal: allNotifications.filter((n) => n.priority === "normal").length,
      high: allNotifications.filter((n) => n.priority === "high").length,
      urgent: allNotifications.filter((n) => n.priority === "urgent").length,
    };

    return NextResponse.json({
      total,
      byStatus,
      byChannel,
      byPriority,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}