import { kv } from "./kv";

export interface LogEntry {
  id: string;
  time: string;
  type: string;
  actor: string;
  details: string;
}

const MAX_LOG = 300;

/**
 * Append one event to the system activity log (newest first, capped).
 * Wrapped in .catch so logging never breaks a real operation.
 */
export async function logEvent(
  type: string,
  details: string,
  actor: string
): Promise<void> {
  try {
    const entry: LogEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      time: new Date().toISOString(),
      type,
      actor: actor || "system",
      details,
    };
    const list = (await kv.get<LogEntry[]>("system_log")) || [];
    list.unshift(entry);
    await kv.set("system_log", list.slice(0, MAX_LOG));
  } catch {
    /* never throw into the caller */
  }
}

export async function getLog(limit = 100): Promise<LogEntry[]> {
  try {
    const list = (await kv.get<LogEntry[]>("system_log")) || [];
    return list.slice(0, limit);
  } catch {
    return [];
  }
}

export async function clearLog(): Promise<void> {
  try {
    await kv.del("system_log");
  } catch {
    /* ignore */
  }
}