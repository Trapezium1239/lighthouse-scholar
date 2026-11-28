/**
 * Notification and Alert System for Lighthouse Scholar.
 *
 * Features:
 * - In-app notifications for students, tutors, and admins.
 * - Email notifications (configured via SMTP or transactional service).
 * - WhatsApp notifications (integrated with existing WhatsApp module).
 * - SMS notifications (optional, via gateway).
 * - Notification templates and scheduling.
 * - Priority levels (low, normal, high, urgent).
 * - Read receipts and expiration.
 * - Targeted delivery (by role, course, intake, or individual).
 * - Notification history and analytics.
 *
 * Delivery channels:
 * - In-app: All users with session.
 * - Email: Configured via environment variables.
 * - WhatsApp: Via existing WhatsApp API integration.
 * - SMS: Optional gateway integration.
 */

// ── Notification Priority ───────────────────────────────────────────────────

export type NotificationPriority = "low" | "normal" | "high" | "urgent";

// ── Notification Channel ────────────────────────────────────────────────────

export type NotificationChannel =
  | "in_app"
  | "email"
  | "whatsapp"
  | "sms";

// ── Notification Template ──────────────────────────────────────────────────

export interface NotificationTemplate {
  id: string;
  name: string;
  subject?: string; // for email/WhatsApp
  body: string; // template with placeholders {{placeholder}}
  channel: NotificationChannel;
  priority: NotificationPriority;
  /** Placeholder names that can be substituted. */
  placeholders: string[];
}

/** A sent notification. */
export interface SentNotification {
  id: string;
  recipientId: string; // student ID, staff ID, etc.
  recipientType: "student" | "tutor" | "admin" | "parent";
  title: string;
  message: string;
  channel: NotificationChannel;
  priority: NotificationPriority;
  relatedId?: string; // e.g., assignmentId, examId, paymentId
  relatedType?: "assignment" | "exam" | "payment" | "attendance" | "enrollment";
  status: "sent" | "delivered" | "read" | "failed";
  sentAt: string;
  deliveredAt?: string;
  readAt?: string;
  error?: string;
}

/** Create a notification. */
export function createNotification(
  recipientId: string,
  recipientType: "student" | "tutor" | "admin" | "parent",
  title: string,
  message: string,
  channel: NotificationChannel = "in_app",
  priority: NotificationPriority = "normal",
  relatedId?: string,
  relatedType?: "assignment" | "exam" | "payment" | "attendance" | "enrollment"
): SentNotification {
  const id = `NOTIF-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const now = new Date().toISOString();

  const notification: SentNotification = {
    id,
    recipientId,
    recipientType,
    title,
    message,
    channel,
    priority,
    relatedId,
    relatedType,
    status: "sent",
    sentAt: now,
  };

  return notification;
}

/** Mark notification as delivered. */
export function markDelivered(notification: SentNotification): SentNotification {
  const updated: SentNotification = {
    ...notification,
    status: "delivered",
    deliveredAt: new Date().toISOString(),
  };
  return updated;
}

/** Mark notification as read. */
export function markRead(notification: SentNotification): SentNotification {
  const updated: SentNotification = {
    ...notification,
    status: "read",
    readAt: new Date().toISOString(),
  };
  return updated;
}

// ── Export types ────────────────────────────────────────────────────────────
export type {
  NotificationPriority,
  NotificationChannel,
  NotificationTemplate,
  SentNotification,
};