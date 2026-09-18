/**
 * Fixup: the initial import's phone-matching had a name-order bug, so the four
 * imported students who are already on file got their own serial instead of
 * sharing the person's serial + phone. This re-links them via the admin
 * students API (which keeps the phone → serial map consistent), then backfills
 * serials for the remaining phone-less legacy records.
 *
 * Run: node scripts/link-duplicate-students.mjs
 */
const BASE = "https://lighthouse-scholar.vercel.app";
const HEADERS = { Authorization: "Bearer Esther", "Content-Type": "application/json" };

const api = async (path, body) => {
  const res = await fetch(`${BASE}${path}`, {
    method: body ? "POST" : "GET",
    headers: HEADERS,
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json();
  if (!res.ok) throw new Error(`${path}: ${j.error || res.status}`);
  return j;
};

const lev1 = (a, b) => {
  a = String(a || "").trim().toLowerCase();
  b = String(b || "").trim().toLowerCase();
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let diff = 0;
  for (let i = 0, j = 0; i < a.length || j < b.length; ) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length >= b.length) i++; else j++;
  }
  return true;
};

(async () => {
  // The four imported records that matched someone already on file.
  const imported = [
    { year: "2025", name: "Adeleke Blessing Ifeoluwa" },
    { year: "2025", name: "Adeyinka Timilehin Grace" },
    { year: "2025", name: "Peter Ezekiel Isoiza" },
    { year: "2023", name: "Michael Elected Irenimoyan" },
  ];

  // Build a full index of every record on file (any year, any course).
  const onFile = [];
  const base = await api("/api/admin/past-students", { action: "roster", intake: "", course: "Basic Class" });
  for (const intake of new Set([...(base.intakes || []), ""])) {
    for (const course of ["Basic Class", "Master Class", "Professional Class"]) {
      const j = await api("/api/admin/past-students", { action: "roster", intake, course }).catch(() => null);
      if (j) onFile.push(...j.students);
    }
  }
  console.log("records on file:", onFile.length);

  for (const imp of imported) {
    const roster = await api("/api/admin/past-students", { action: "roster", intake: imp.year, course: "Basic Class" });
    const impTok = imp.name.toLowerCase().split(/\s+/).filter(Boolean);
    const me = roster.students.find((s) => {
      const t = s.name.toLowerCase().split(/\s+/).filter(Boolean);
      return t.length === impTok.length && impTok.every((x) => t.includes(x));
    });
    if (!me) { console.log(`?? imported record not found: ${imp.name}`); continue; }

    const myTok = me.name.toLowerCase().split(/\s+/);
    // Another record (not this one) whose name shares two tokens
    // (one may differ by a single letter).
    const twin = onFile.find((o) => {
      if (o.id === me.id) return false;
      const ot = o.name.toLowerCase().split(/\s+/);
      const hits = myTok.filter((t) => ot.some((u) => lev1(t, u))).length;
      return hits >= 2;
    });
    if (!twin || !twin.phone) {
      console.log(`- ${me.serial} ${me.name}: no phone-bearing twin on file (twin=${twin ? twin.name + "/" + twin.serial : "none"})`);
      continue;
    }
    // Share the twin's phone + serial so the person keeps one identity.
    const res = await fetch(`${BASE}/api/admin/students`, {
      method: "PUT",
      headers: HEADERS,
      body: JSON.stringify({ id: me.id, phone: twin.phone, serial: twin.serial }),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(`students PUT: ${j.error}`);
    console.log(`✓ ${me.name} (${me.serial}) → now ${twin.serial}, phone ${twin.phone} (same person as ${twin.name})`);
  }

  // Legacy records with no phone and no serial: same-person twins inherit the
  // imported record's serial; the rest take the numbers freed up above.
  const fresh = [];
  for (const intake of new Set([...(base.intakes || []), ""])) {
    for (const course of ["Basic Class", "Master Class", "Professional Class"]) {
      const j = await api("/api/admin/past-students", { action: "roster", intake, course }).catch(() => null);
      if (j) fresh.push(...j.students.map((s) => ({ ...s, course })));
    }
  }

  // "Peter Ezekiel" (Master, phone-less) is the same person as the 2025 import.
  const srcName = "Peter Ezekiel Isoiza";
  const srcRoster = await api("/api/admin/past-students", { action: "roster", intake: "2025", course: "Basic Class" });
  const srcTok = srcName.toLowerCase().split(/\s+/);
  const srcRec = srcRoster.students.find((s) => {
    const t = s.name.toLowerCase().split(/\s+/);
    return t.length === srcTok.length && srcTok.every((x) => t.includes(x));
  });
  for (const o of fresh) {
    if (o.serial || o.phone) continue;
    const ot = o.name.toLowerCase().split(/\s+/);
    const isTwin = srcRec && ot.length === srcTok.length && srcTok.every((x) => ot.includes(x));
    if (isTwin && srcRec && srcRec.serial) {
      await fetch(`${BASE}/api/admin/students`, {
        method: "PUT",
        headers: HEADERS,
        body: JSON.stringify({ id: o.id, serial: srcRec.serial }),
      });
      console.log(`OK ${o.name} (${o.course}) shares ${srcRec.serial} with the 2025 import`);
    }
  }

  // Numbers freed by the re-links above go to the remaining phone-less records.
  const freed = ["LHS-0022", "LHS-0030", "LHS-0032"];
  const taken = new Set(fresh.filter((o) => o.serial).map((o) => o.serial));
  const freeNow = freed.filter((s) => !taken.has(s)).sort();
  const orphans = fresh.filter((o) => !o.serial && !o.phone);
  for (let i = 0; i < orphans.length && i < freeNow.length; i++) {
    await fetch(`${BASE}/api/admin/students`, {
      method: "PUT",
      headers: HEADERS,
      body: JSON.stringify({ id: orphans[i].id, serial: freeNow[i] }),
    });
    console.log(`OK ${orphans[i].name} (${orphans[i].course}) -> ${freeNow[i]}`);
  }
  const leftFree = freeNow.slice(orphans.length);
  if (leftFree.length) console.log("left free for the next new student:", leftFree.join(", "));

  const backfill = await api("/api/admin/past-students", { action: "serials" });
  console.log("serial backfill:", JSON.stringify(backfill));

  const cov = await (await fetch(`${BASE}/api/admin/past-students`, { headers: HEADERS })).json();
  console.log("coverage:", JSON.stringify(cov));
})().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
