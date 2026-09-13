import type { ShowcaseCategory, ShowcaseItem } from "@/types";
import { kv } from "./kv";

export const SHOWCASE_CATEGORIES: ShowcaseCategory[] = [
  "Word Processing",
  "Presentations",
  "Spreadsheets",
];

export const CATEGORY_META: Record<
  ShowcaseCategory,
  { tile: string; badge: string; icon: string }
> = {
  "Word Processing": {
    tile: "from-blue-600 to-indigo-700",
    badge: "bg-blue-100 text-blue-800",
    icon: "📄",
  },
  Presentations: {
    tile: "from-purple-600 to-fuchsia-700",
    badge: "bg-purple-100 text-purple-800",
    icon: "🖥️",
  },
  Spreadsheets: {
    tile: "from-emerald-600 to-teal-700",
    badge: "bg-emerald-100 text-emerald-800",
    icon: "📊",
  },
};

/** Infer the showcase category + subject label from a file's extension. */
export function classifyFile(fileName: string): { category: ShowcaseCategory; subject: string } {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  if (ext === "xlsx" || ext === "xls" || ext === "csv") return { category: "Spreadsheets", subject: "Excel" };
  if (ext === "pptx" || ext === "ppt") return { category: "Presentations", subject: "PowerPoint" };
  return { category: "Word Processing", subject: "Word" };
}

/** Derive initials from a full name, e.g. "Adeleke Blessing" -> "A.B.". */
export function toInitials(fullName: string): string {
  const parts = String(fullName || "")
    .split(/[^A-Za-z]+/)
    .filter(Boolean)
    .slice(0, 3);
  if (parts.length === 0) return "S.";
  if (parts.length === 1) return parts[0][0].toUpperCase() + ".";
  return parts.map((p) => p[0].toUpperCase()).join(".") + ".";
}

/** Compute the next sequential serial number (LIA-0001 ...). */
export function nextSerial(items: ShowcaseItem[]): string {
  let max = 0;
  for (const it of items) {
    const m = /(\d+)$/.exec(it.serial || "");
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > max) max = n;
    }
  }
  return `LIA-${String(max + 1).padStart(4, "0")}`;
}

export function extractBase64(
  fileBase64: string
): { base64: string; mime: string | null; err: string | null } {
  const m = String(fileBase64 || "").match(/^data:([^;]+);base64,(.+)$/);
  if (m) return { base64: m[2].replace(/\s+/g, ""), mime: m[1], err: null };
  if (/^[A-Za-z0-9+/=\s]+$/.test(String(fileBase64)))
    return { base64: String(fileBase64).replace(/\s+/g, ""), mime: null, err: null };
  return { base64: "", mime: null, err: "File data was not a valid base64 blob." };
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
  csv: "text/csv",
};

export function mimeFor(fileName: string): string {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  return MIME_BY_EXT[ext] || "application/octet-stream";
}

/**
 * Store a base64 blob in Upstash Redis, split into chunks under
 * `prefix:id:0..n-1`. Upstash caps a single REST command at ~10MB, so
 * large student files are chunked. Returns the number of chunks written.
 */
const CHUNK_BYTES = 6 * 1024 * 1024;

export async function storeBlob(
  prefix: string,
  id: string,
  base64: string
): Promise<number> {
  let written = 0;
  for (let start = 0; start < base64.length; start += CHUNK_BYTES) {
    const chunk = base64.slice(start, start + CHUNK_BYTES);
    await kv.set(`${prefix}:${id}:${written}`, chunk);
    written++;
  }
  return written;
}

/** Read back a chunked blob stored with `storeBlob`. */
export async function readBlob(prefix: string, id: string, chunks: number): Promise<string | null> {
  if (chunks <= 1) {
    const single = await kv.get<string>(`${prefix}:${id}`);
    if (single) return single;
    const chunk0 = await kv.get<string>(`${prefix}:${id}:0`);
    if (chunk0) return chunk0;
    return null;
  }
  const parts: string[] = [];
  for (let i = 0; i < chunks; i++) {
    const part = await kv.get<string>(`${prefix}:${id}:${i}`);
    if (!part) return null;
    parts.push(part);
  }
  return parts.join("");
}

/** Delete a chunked blob written with `storeBlob`. */
export async function deleteBlob(prefix: string, id: string, chunks: number): Promise<void> {
  await kv.del(prefix + ":" + id);
  for (let i = 0; i < chunks; i++) {
    await kv.del(`${prefix}:${id}:${i}`);
  }
}
