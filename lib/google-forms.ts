/**
 * Google Forms (Sheets) → score sync.
 *
 * Reads quiz/assessment responses from a Google Sheet (the response sheet of a
 * Google Form, or any tabular sheet) using a Google Cloud *service account*,
 * scores each row against an admin-defined answer key, matches the respondent
 * to a registered student (email first, then phone), and writes the mark into
 * the existing score pipeline:
 *
 *   - Redis `simple-scores` (keyed phone||id, `{ [subject]: { total } }`),
 *     which is what ScoreSheet, Transcripts and the portal consume (see
 *     lib/transcript.ts `scoresFromSimpleStore` + `subjectEarned` in
 *     lib/scores.ts, which honours a subject-level `total`).
 *   - Optionally mirrors into `student.scores[subject]` on the registration
 *     record so the student portal shows the mark immediately.
 *
 * No new npm dependencies: service-account JWT signing uses Node `crypto`
 * and the Sheets v4 REST API is called with global `fetch`.
 *
 * Redis keys:
 *   "google_forms_configs"    Record<formId, FormSyncConfig>
 *   "google_forms_sync_state" Record<formId, SyncSummary>
 *   "google_form_results"     Record<formId, Record<recKey, FormResultEntry>>
 */
import { createSign } from "crypto";
import { kv } from "./kv";

export interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export interface AnswerItem {
  /** Exact header text of the question column in the sheet. */
  header: string;
  /** Correct answer (ignored when type is "open"). */
  correct: string;
  /** Marks awarded for a correct answer. */
  marks: number;
  /** "exact" = auto-scored, "open" = skipped for manual review. */
  type: "exact" | "open";
}

export type MirrorMode = "both" | "simple-only";

export interface FormSyncConfig {
  id: string;
  /** Display name, e.g. "Week 3 Quiz — Basic Class". */
  name: string;
  /** Spreadsheet ID from the sheet URL (.../d/<SPREADSHEET_ID>/...). */
  spreadsheetId: string;
  /** Tab name. Empty = first tab. */
  tabName?: string;
  /**
   * Subject name to write the mark under in `simple-scores`, e.g.
   * "Weekly Quiz". For the mark to count toward totals/averages, add a
   * subject with this exact name to the course scoring pattern in the admin
   * Settings tab (a single `total` component is enough — `subjectEarned`
   * honours subject-level totals).
   */
  subject: string;
  answerKey: AnswerItem[];
  mirror: MirrorMode;
  updatedAt: string;
}

export interface FormResultEntry {
  mark: number;
  max: number;
  perQuestion: { header: string; earned: number; max: number; skipped: boolean }[];
  matchedPhone: string;
  matchedName: string;
  syncedAt: string;
}

export interface SyncRowDetail {
  row: number;
  name: string;
  email: string;
  phone: string;
  matched: boolean;
  matchedKey: string;
  matchedName: string;
  mark: number;
  max: number;
  perQuestion: FormResultEntry["perQuestion"];
  notes: string[];
}

export interface SyncSummary {
  formId: string;
  formName: string;
  subject: string;
  sheetTitle: string;
  tabTitle: string;
  rowsRead: number;
  rowsScored: number;
  matched: number;
  unmatched: number;
  written: number;
  skipped: number;
  dryRun: boolean;
  details: SyncRowDetail[];
  errors: string[];
  syncedAt: string;
}

export const FORMS_CONFIG_KEY = "google_forms_configs";
export const FORMS_SYNC_STATE_KEY = "google_forms_sync_state";
export const FORM_RESULTS_KEY = "google_form_results";

const GOOGLE_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SHEETS_BASE = "https://sheets.googleapis.com/v4/spreadsheets";

// ─── credentials + access token ────────────────────────────────────────────

/**
 * Resolve service-account credentials from the environment.
 *
 * Preferred: GOOGLE_SERVICE_ACCOUNT_JSON containing the full JSON key file.
 * Alternative: GOOGLE_SA_CLIENT_EMAIL + GOOGLE_SA_PRIVATE_KEY (\n-escaped OK).
 */
export function getServiceAccountCreds(): ServiceAccountCreds {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "";
  if (raw.trim()) {
    let j: any;
    try {
      j = JSON.parse(raw);
    } catch (e: any) {
      throw new Error(`GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON: ${String(e?.message || e)}`);
    }
    if (!j.client_email || !j.private_key) {
      throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is missing client_email/private_key");
    }
    return {
      client_email: String(j.client_email),
      private_key: String(j.private_key),
      token_uri: String(j.token_uri || TOKEN_URL),
    };
  }
  const email = process.env.GOOGLE_SA_CLIENT_EMAIL || "";
  const key = (process.env.GOOGLE_SA_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  if (!email || !key) {
    throw new Error(
      "Google service-account credentials are not configured. Set GOOGLE_SERVICE_ACCOUNT_JSON (or GOOGLE_SA_CLIENT_EMAIL + GOOGLE_SA_PRIVATE_KEY) in the environment."
    );
  }
  return { client_email: email, private_key: key };
}

function b64url(input: Buffer | string): string {
  const b = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/**
 * Mint a short-lived access token from a service-account key (server-to-server
 * OAuth2 JWT bearer flow). No external dependency — uses Node crypto.
 */
export async function mintAccessToken(creds?: ServiceAccountCreds): Promise<string> {
  const sa = creds || getServiceAccountCreds();
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: GOOGLE_SCOPE,
      aud: TOKEN_URL,
      exp: now + 3600,
      iat: now,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const assertion = `${unsigned}.${b64url(signer.sign(sa.private_key))}`;

  const res = await fetch(sa.token_uri || TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Google token exchange failed (${res.status}): ${text.slice(0, 300)}`);
  }
  const j = (await res.json()) as any;
  if (!j.access_token) throw new Error("Google token exchange returned no access_token");
  return String(j.access_token);
}

// ─── Sheets reading ────────────────────────────────────────────────────────

export interface SheetInfo {
  title: string;
  tabs: string[];
  activeTab: string;
  headers: string[];
  rowCount: number;
  sampleRows: string[][];
}

async function sheetsFetch(path: string, token: string): Promise<any> {
  const res = await fetch(`${SHEETS_BASE}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status === 404) {
      throw new Error(
        `Spreadsheet not found (404). Check the spreadsheet ID and make sure it is shared with the service-account email (Viewer is enough). ${text.slice(0, 160)}`
      );
    }
    if (res.status === 403) {
      throw new Error(
        `Access denied (403). Share the spreadsheet with the service-account email as Viewer. ${text.slice(0, 160)}`
      );
    }
    throw new Error(`Sheets API error (${res.status}): ${text.slice(0, 300)}`);
  }
  return res.json();
}

/** Fetch spreadsheet title + tab names. */
export async function fetchSpreadsheetMeta(
  spreadsheetId: string,
  token: string
): Promise<{ title: string; tabs: string[] }> {
  const j = await sheetsFetch(
    `${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`,
    token
  );
  const title = String(j?.properties?.title || "");
  const tabs: string[] = Array.isArray(j?.sheets)
    ? j.sheets.map((s: any) => String(s?.properties?.title || "")).filter(Boolean)
    : [];
  return { title, tabs };
}

/** Fetch raw values (row-major) for one tab. */
export async function fetchTabValues(
  spreadsheetId: string,
  tab: string,
  token: string
): Promise<string[][]> {
  const range = encodeURIComponent(`'${tab.replace(/'/g, "''")}'`);
  const j = await sheetsFetch(
    `${encodeURIComponent(spreadsheetId)}/values/${range}?majorDimension=ROWS`,
    token
  );
  const values: any[][] = Array.isArray(j?.values) ? j.values : [];
  return values.map((r) =>
    Array.isArray(r) ? r.map((c) => (c === null || c === undefined ? "" : String(c))) : []
  );
}

/**
 * "Test connection" helper: returns the sheet title, tab list, detected
 * headers (first non-empty row) and a few sample rows so the admin can pick
 * the right tab and build the answer key.
 */
export async function getSheetInfo(spreadsheetId: string, tabName?: string): Promise<SheetInfo> {
  const id = String(spreadsheetId || "").trim();
  if (!id) throw new Error("spreadsheetId is required");
  const token = await mintAccessToken();
  const meta = await fetchSpreadsheetMeta(id, token);
  if (!meta.tabs.length) throw new Error("Spreadsheet has no tabs");
  const wanted = String(tabName || "").trim();
  const activeTab = wanted || meta.tabs[0];
  if (wanted && !meta.tabs.includes(wanted)) {
    throw new Error(`Tab "${wanted}" not found. Tabs: ${meta.tabs.join(", ")}`);
  }
  const values = await fetchTabValues(id, activeTab, token);
  const headerIdx = values.findIndex((r) => r.some((c) => String(c || "").trim() !== ""));
  const headers = headerIdx >= 0 ? values[headerIdx].map((c) => String(c || "").trim()) : [];
  const dataRows =
    headerIdx >= 0
      ? values.slice(headerIdx + 1).filter((r) => r.some((c) => String(c || "").trim() !== ""))
      : [];
  return {
    title: meta.title,
    tabs: meta.tabs,
    activeTab,
    headers,
    rowCount: dataRows.length,
    sampleRows: dataRows.slice(0, 3),
  };
}

// ─── normalisation / matching / scoring ─────────────────────────────────────

/** Normalise a phone to 11 digits (mirrors import-students/route.ts). */
export function normalizePhone(raw: unknown): string {
  let phone = String(raw ?? "").replace(/[\s\-()]/g, "").replace(/^\+234/, "0");
  if (phone.startsWith("234")) phone = "0" + phone.slice(3);
  return phone;
}

export function isValidPhone(phone: string): boolean {
  return /^\d{11}$/.test(phone);
}

export function normalizeEmail(raw: unknown): string {
  return String(raw ?? "").trim().toLowerCase();
}

/**
 * Normalise a header or response value for matching.
 * Trims, lower-cases, collapses internal whitespace and strips diacritics
 * so that "Phone Number ", "phone number" and "phonenumber" all match.
 */
export function normalizeText(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Header aliases recognised for respondent identity columns. */
const EMAIL_HEADERS = new Set([
  "email", "email address", "emailaddress", "e-mail", "respondent email",
]);
const PHONE_HEADERS = new Set([
  "phone", "phone number", "phonenumber", "mobile", "number", "contact",
  "whatsapp", "telephone", "tel",
]);
const NAME_HEADERS = new Set([
  "name", "full name", "fullname", "student name", "studentname", "names",
  "respondent name", "your name",
]);

/** Pick out the identity columns from raw sheet headers. */
export function detectIdentityColumns(headers: string[]): {
  email: number;
  phone: number;
  name: number;
} {
  let email = -1;
  let phone = -1;
  let name = -1;
  headers.forEach((h, i) => {
    const n = normalizeText(h);
    if (email === -1 && EMAIL_HEADERS.has(n)) email = i;
    else if (phone === -1 && PHONE_HEADERS.has(n)) phone = i;
    else if (name === -1 && NAME_HEADERS.has(n)) name = i;
  });
  return { email, phone, name };
}

/**
 * Score one response row against the answer key.
 * Exact-match questions are auto-marked (case/space-insensitive); "open"
 * questions are skipped for manual review and are not counted in `max`.
 */
export function scoreRow(
  values: Record<string, string>,
  answerKey: AnswerItem[]
): { mark: number; max: number; perQuestion: FormResultEntry["perQuestion"] } {
  const perQuestion: FormResultEntry["perQuestion"] = [];
  let mark = 0;
  let max = 0;
  const byLower: Record<string, string> = {};
  for (const [h, v] of Object.entries(values)) byLower[normalizeText(h)] = String(v ?? "");
  for (const item of answerKey) {
    const m = Number(item.marks) || 0;
    if (item.type === "open") {
      perQuestion.push({ header: item.header, earned: 0, max: 0, skipped: true });
      continue;
    }
    max += m;
    const given = byLower[normalizeText(item.header)] ?? "";
    const earned = normalizeText(given) !== "" && normalizeText(given) === normalizeText(item.correct) ? m : 0;
    mark += earned;
    perQuestion.push({ header: item.header, earned, max: m, skipped: false });
  }
  return { mark, max, perQuestion };
}

// ─── the sync engine ────────────────────────────────────────────────────────

export interface SyncOptions {
  dryRun?: boolean;
}

/**
 * Record key for a student's score entry: the phone when it uniquely
 * identifies the student, else the id (siblings may share one phone line).
 */
function recKeyFor(students: any[], s: any): string {
  const phone = String(s.phone || "");
  if (!phone) return String(s.id || "");
  const dup = students.filter((x) => String(x.phone || "") === phone).length > 1;
  return dup ? String(s.id || phone) : phone;
}

function displayName(s: any): string {
  return (
    `${s.firstName || ""} ${s.surname || ""}`.trim() ||
    s.name ||
    String(s.phone || s.id || "")
  );
}

/**
 * Run one form sync: read the sheet, score every row, match respondents to
 * students, write the marks. Pass `dryRun: true` for a preview that writes
 * nothing.
 *
 * A cron route can reuse this with a single call — the manual admin route is
 * just a thin wrapper around it.
 */
export async function runFormSync(config: FormSyncConfig, opts?: SyncOptions): Promise<SyncSummary> {
  const dryRun = !!opts?.dryRun;
  const errors: string[] = [];
  const details: SyncRowDetail[] = [];
  const syncedAt = new Date().toISOString();

  const summary = (partial: Partial<SyncSummary>): SyncSummary => ({
    formId: config.id,
    formName: config.name,
    subject: config.subject,
    sheetTitle: "",
    tabTitle: "",
    rowsRead: 0,
    rowsScored: 0,
    matched: 0,
    unmatched: 0,
    written: 0,
    skipped: 0,
    dryRun,
    details,
    errors,
    syncedAt,
    ...partial,
  });

  if (!config.spreadsheetId?.trim()) throw new Error("Form config has no spreadsheetId");
  if (!config.subject?.trim()) throw new Error("Form config has no subject");

  // 1. Read the sheet.
  const token = await mintAccessToken();
  const meta = await fetchSpreadsheetMeta(config.spreadsheetId.trim(), token);
  if (!meta.tabs.length) throw new Error("Spreadsheet has no tabs");
  const tab = config.tabName?.trim() ? config.tabName.trim() : meta.tabs[0];
  if (config.tabName?.trim() && !meta.tabs.includes(tab)) {
    throw new Error(`Tab "${tab}" not found. Tabs: ${meta.tabs.join(", ")}`);
  }
  const values = await fetchTabValues(config.spreadsheetId.trim(), tab, token);
  const headerIdx = values.findIndex((r) => r.some((c) => String(c || "").trim() !== ""));
  if (headerIdx < 0) {
    return summary({
      sheetTitle: meta.title,
      tabTitle: tab,
      errors: ["Sheet is empty — no header row found."],
    });
  }

  // 2. Load students + the score stores we write into.
  const headers = values[headerIdx].map((c) => String(c || "").trim());
  const dataRows = values
    .slice(headerIdx + 1)
    .filter((r) => r.some((c) => String(c || "").trim() !== ""));
  const ident = detectIdentityColumns(headers);

  const students: any[] = (await kv.get<any[]>("registrations")) || [];
  const simpleScores: Record<string, any> = (await kv.get<Record<string, any>>("simple-scores")) || {};
  const priorResults: Record<string, Record<string, FormResultEntry>> =
    (await kv.get<Record<string, Record<string, FormResultEntry>>>(FORM_RESULTS_KEY)) || {};

  const byEmail = new Map<string, any>();
  const byPhone = new Map<string, any[]>();
  for (const s of students) {
    const em = normalizeEmail(s.email);
    if (em && !byEmail.has(em)) byEmail.set(em, s);
    const ph = normalizePhone(s.phone);
    if (isValidPhone(ph)) {
      const list = byPhone.get(ph) || [];
      list.push(s);
      byPhone.set(ph, list);
    }
  }

  // 3. Score + match every response row.
  const formResults: Record<string, FormResultEntry> = {
    ...(priorResults[config.id] || {}),
  };
  let rowsScored = 0;
  let matched = 0;
  let unmatched = 0;
  let written = 0;
  let skipped = 0;

  dataRows.forEach((rowArr, i) => {
    const rowNum = headerIdx + 2 + i; // 1-based sheet row
    const rowObj: Record<string, string> = {};
    headers.forEach((h, ci) => {
      rowObj[h] = String(rowArr[ci] ?? "");
    });

    const email = normalizeEmail(ident.email >= 0 ? rowArr[ident.email] : "");
    const phone = normalizePhone(ident.phone >= 0 ? rowArr[ident.phone] : "");
    const name = String(ident.name >= 0 ? rowArr[ident.name] ?? "" : "").trim();
    const notes: string[] = [];

    const { mark, max, perQuestion } = scoreRow(rowObj, config.answerKey || []);
    rowsScored += 1;

    // Match: email first, then phone.
    let student: any = null;
    let via = "";
    if (email && byEmail.has(email)) {
      student = byEmail.get(email);
      via = "email";
    } else if (isValidPhone(phone) && byPhone.has(phone)) {
      const cands = byPhone.get(phone)!;
      student = cands[0];
      via = "phone";
      if (cands.length > 1) {
        notes.push(`Phone shared by ${cands.length} students — matched ${displayName(student)}.`);
      }
    }
    if (email && !byEmail.has(email)) notes.push(`Email "${email}" not in registrations.`);
    if (!email && ident.email < 0) notes.push("Sheet has no recognised email column.");
    if (!isValidPhone(phone) && ident.phone >= 0) {
      notes.push(`Phone "${String(rowArr[ident.phone] ?? "").trim()}" is not a valid 11-digit number.`);
    }
    if (!isValidPhone(phone) && ident.phone < 0) notes.push("Sheet has no recognised phone column.");

    if (!student) {
      unmatched += 1;
      details.push({
        row: rowNum, name, email, phone,
        matched: false, matchedKey: "", matchedName: "",
        mark, max, perQuestion,
        notes: notes.length ? notes : ["No matching student (email first, then phone)."],
      });
      return;
    }

    matched += 1;
    const key = recKeyFor(students, student);
    const matchedName = displayName(student);
    notes.unshift(`Matched ${matchedName} via ${via}.`);

    if (!dryRun) {
      // Write into simple-scores as { [subject]: { total: mark } }.
      // `subjectEarned` honours a subject-level `total`, and
      // `scoresFromSimpleStore` folds it into transcripts.
      if (!simpleScores[key] || typeof simpleScores[key] !== "object") {
        simpleScores[key] = { subjects: {}, attendance: 0, total: 0, grade: "F" };
      }
      const entry = simpleScores[key];
      if (!entry.subjects || typeof entry.subjects !== "object") entry.subjects = {};
      entry.subjects[config.subject] = { total: mark };

      // Mirror into student.scores so the student portal shows the mark too
      // (portal/scores reads student.scores, not simple-scores).
      if (config.mirror === "both") {
        if (!student.scores || typeof student.scores !== "object") student.scores = {};
        student.scores[config.subject] = { total: mark };
      }

      formResults[key] = {
        mark, max, perQuestion,
        matchedPhone: String(student.phone || ""),
        matchedName,
        syncedAt,
      };
      written += 1;
    } else {
      skipped += 1;
    }

    details.push({
      row: rowNum, name, email, phone,
      matched: true, matchedKey: key, matchedName,
      mark, max, perQuestion, notes,
    });
  });

  // 4. Persist (unless this was a preview).
  if (!dryRun) {
    await kv.set("simple-scores", simpleScores);
    if (config.mirror === "both") {
      await kv.set("registrations", students);
    }
    priorResults[config.id] = formResults;
    await kv.set(FORM_RESULTS_KEY, priorResults);
  }

  return summary({
    sheetTitle: meta.title,
    tabTitle: tab,
    rowsRead: dataRows.length,
    rowsScored,
    matched,
    unmatched,
    written,
    skipped,
    errors,
  });
}

// ─── config registry helpers ────────────────────────────────────────────────

export function newFormId(): string {
  return `form-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Normalise + validate a config coming from the admin Forms tab.
 * Returns `{ config }` on success, or `{ config, error }` when a required
 * field is missing (the route turns `error` into a 400).
 */
export function validateConfig(body: any): { config: FormSyncConfig; error?: string } {
  const answerKey: AnswerItem[] = Array.isArray(body?.answerKey)
    ? body.answerKey
        .filter((a: any) => a && String(a.header || "").trim() !== "")
        .map((a: any) => ({
          header: String(a.header || "").trim(),
          correct: String(a.correct ?? ""),
          marks: Math.max(0, Number(a.marks) || 0),
          type: a.type === "open" ? ("open" as const) : ("exact" as const),
        }))
    : [];
  const config: FormSyncConfig = {
    id: String(body?.id || newFormId()),
    name: String(body?.name || "").trim(),
    spreadsheetId: String(body?.spreadsheetId || "").trim(),
    tabName: String(body?.tabName || "").trim(),
    subject: String(body?.subject || "").trim(),
    answerKey,
    mirror: body?.mirror === "simple-only" ? "simple-only" : "both",
    updatedAt: new Date().toISOString(),
  };
  if (!config.name) return { config, error: "Name is required" };
  if (!config.spreadsheetId) return { config, error: "Spreadsheet ID is required" };
  if (!config.subject) return { config, error: "Subject is required" };
  return { config };
}
