"use client";
import { useState, useEffect, useCallback } from "react";

interface Asset {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
}

export function MediaTab({ isSuper }: { isSuper: boolean }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchAssets = useCallback(async (c?: string) => {
    setLoading(true);
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const url = c ? `/api/admin/media?cursor=${c}` : "/api/admin/media";
      const res = await fetch(url, { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
        setCursor(data.next_cursor || null);
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  const deleteAsset = async (publicId: string) => {
    if (!confirm(`Delete ${publicId.split("/").pop()}?`)) return;
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ public_id: publicId }),
      });
      if (!res.ok) throw new Error("Failed");
      setAssets(a => a.filter(x => x.public_id !== publicId));
      setMsg("Deleted");
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Media Library ({assets.length})</h2>
        <div style={{ display: "flex", gap: "8px" }}>
          <a href="/admin/media" style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none", textDecoration: "none" }}>Upload New</a>
          {cursor && <button onClick={() => fetchAssets(cursor)} style={{ padding: "8px 16px", background: "#f3f4f6", borderRadius: "8px", fontWeight: 600, border: "1px solid #e5e7eb" }}>Load More</button>}
        </div>
      </div>
      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}
      {loading ? (
        <div style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</div>
      ) : assets.length === 0 ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af", background: "#fff", borderRadius: "12px", border: "1px solid #e5e7eb" }}>No media uploaded yet</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "12px" }}>
          {assets.map(a => (
            <div key={a.public_id} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "10px", overflow: "hidden", position: "relative" }}>
              <div style={{ aspectRatio: "1", background: "#f9fafb", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                <img src={a.secure_url} alt={a.public_id.split("/").pop()} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
              </div>
              <div style={{ padding: "8px 10px" }}>
                <div style={{ fontSize: "0.7rem", color: "#6b7280", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.public_id.split("/").pop()}</div>
                <div style={{ fontSize: "0.65rem", color: "#9ca3af", marginTop: "2px" }}>{a.width}x{a.height} · {formatSize(a.bytes)}</div>
              </div>
              {isSuper && (
                <button onClick={() => deleteAsset(a.public_id)} style={{ position: "absolute", top: "6px", right: "6px", width: "24px", height: "24px", borderRadius: "50%", background: "rgba(0,0,0,0.6)", color: "#fff", border: "none", cursor: "pointer", fontSize: "0.7rem", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
