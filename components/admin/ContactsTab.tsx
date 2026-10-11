"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { getAuthHeaders } from "@/lib/api";
import { Icon } from "@/components/ui/icon";

interface Submission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export function ContactsTab() {
  const [items, setItems] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const fetchSubs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/submissions", { headers: getAuthHeaders(), cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        setItems(j.submissions || []);
      }
    } catch (err) { console.error("ContactsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSubs(); }, [fetchSubs]);

  const remove = async (id: string) => {
    if (!confirm("Delete this message?")) return;
    try {
      const res = await fetch(`/api/admin/submissions?id=${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (res.ok) {
        setItems((c) => c.filter((x) => x.id !== id));
        setMsg("Message deleted");
        setTimeout(() => setMsg(null), 2000);
      }
    } catch (err) { console.error("ContactsTab load/mutation failed", err); setMsg("Failed to delete message"); }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return items;
    return items.filter((s) =>
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.subject || "").toLowerCase().includes(q) ||
      s.message.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}><Icon name="envelope" className="mr-2" />Contact Messages ({items.length})</h2>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, message…"
          style={{ padding: "8px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, width: 260, fontSize: "0.85rem" }}
        />
      </div>

      {msg && <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 14, fontSize: "0.85rem", fontWeight: 600, background: "#dcfce7", color: "#166534" }}>{msg}</div>}

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: "#9ca3af" }}>{items.length === 0 ? "No contact messages yet." : "No matches."}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.map((s) => (
            <div key={s.id} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 800, color: "#0B192C" }}>{s.name}</span>
                    <span style={{ fontSize: "0.82rem", color: "#2563eb" }}>{s.email}</span>
                  </div>
                  {s.subject && <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginTop: 2 }}>{s.subject}</div>}
                  <p style={{ fontSize: "0.85rem", color: "#4b5563", margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{s.message}</p>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 8 }}>{new Date(s.createdAt).toLocaleString()}</div>
                </div>
                <button onClick={() => remove(s.id)} style={{ padding: "6px 12px", background: "#fee2e2", color: "#991b1b", borderRadius: 6, fontSize: "0.72rem", fontWeight: 700, border: "none", cursor: "pointer", flexShrink: 0 }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
