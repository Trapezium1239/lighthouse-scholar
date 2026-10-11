"use client";
import { getAuthSecret } from '@/lib/api';
import { useState, useEffect, useCallback } from "react";

interface CloudinaryAsset {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
}

export function MediaTab({ isSuper }: { isSuper: boolean }) {
  const [assets, setAssets] = useState<CloudinaryAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<CloudinaryAsset | null>(null);
  const [autoPost, setAutoPost] = useState(true);
  const [caption, setCaption] = useState("");
  const [socialStatus, setSocialStatus] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const authHeader = (): Record<string, string> => {
    const secret = getAuthSecret();
    return secret ? { Authorization: `Bearer ${secret}` } : {};
  };

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media", { headers: authHeader(), cache: "no-store" });
      if (res.ok) { const data = await res.json(); setAssets(data.assets || []); }
    } catch (err) { console.error("MediaTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  const handleUpload = async () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*,video/*"; input.multiple = true;
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files) return;
      setUploading(true);
      setSocialStatus(null);
      for (const file of Array.from(files)) {
        try {
          const b64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(",")[1]);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const res = await fetch("/api/admin/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeader() },
            body: JSON.stringify({ file: `data:${file.type};base64,${b64}`, folder: "lighthouse-scholar/media" }),
          });
          const data = await res.json().catch(() => ({}));
          const url = data.secure_url || data.url;
          if (autoPost && url) {
            try {
              const r = await fetch("/api/social-publish", {
                method: "POST", headers: { "Content-Type": "application/json", ...authHeader() },
                body: JSON.stringify({ imageUrl: url, caption: caption || `New from Lighthouse Intel Academy ✨ ${file.name}` }),
              });
              const j = await r.json();
              const ok = j.results ? Object.entries(j.results).map(([k, v]: any) => `${k}:${v.ok ? "✅" : "❌"}`).join(" ") : "";
              setSocialStatus(`Auto-post ${file.name}: ${ok}`);
            } catch { setSocialStatus(`Uploaded ${file.name} — auto-post failed (check tokens)`); }
          }
        } catch (err) { console.error("MediaTab load/mutation failed", err); }
      }
      setUploading(false);
      setMsg("Upload complete");
      setTimeout(() => setMsg(null), 2000);
      fetchAssets();
    };
    input.click();
  };

  const deleteAsset = async (publicId: string) => {
    if (!confirm(`Delete ${publicId.split("/").pop()}?`)) return;
    const res = await fetch("/api/admin/media", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ public_id: publicId }),
    });
    if (res.ok) {
      setAssets(a => a.filter(x => x.public_id !== publicId));
      if (selectedAsset?.public_id === publicId) setSelectedAsset(null);
      setMsg("Deleted");
      setTimeout(() => setMsg(null), 2000);
    }
  };

  const handleBackup = async () => {
    try {
      const res = await fetch("/api/admin/backup", { headers: authHeader() });
      if (!res.ok) throw new Error("Backup failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lighthouse-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Backup failed: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ background: "#f0fdf4", border: "1.5px solid #bbf7d0", borderRadius: 12, padding: 12, marginBottom: 12, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: ".85rem" }}>
          <input type="checkbox" checked={autoPost} onChange={e => setAutoPost(e.target.checked)} /> Auto-post to Telegram / Facebook / Instagram
        </label>
        <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Caption for social (optional)" style={{ flex: 1, minWidth: 180, padding: "8px 10px", border: "1px solid #bbf7d0", borderRadius: 8, fontSize: ".85rem" }} />
        {socialStatus && <span style={{ fontSize: ".8rem", color: "#166534" }}>{socialStatus}</span>}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Media Library ({assets.length})</h2>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button onClick={handleBackup} title="Download full JSON backup" style={{ padding: "8px 12px", background: "#f3f4f6", border: "1px solid #e5e7eb", borderRadius: 8, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </button>
          <button onClick={handleUpload} disabled={uploading} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: 8, fontWeight: 700, border: "none", cursor: uploading ? "default" : "pointer", opacity: uploading ? 0.6 : 1 }}>
            {uploading ? "Uploading…" : "Upload Files"}
          </button>
        </div>
      </div>

      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: 8, marginBottom: 12, fontSize: "0.85rem" }}>{msg}</div>}

      {selectedAsset && (
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb", padding: "1.25rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#0B192C" }}>Preview</h3>
            <button onClick={() => setSelectedAsset(null)} style={{ width: "28px", height: "28px", borderRadius: "50%", border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" }}>X</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", alignItems: "start" }}>
            <img src={selectedAsset.secure_url} alt="" style={{ width: "100%", borderRadius: 8, maxHeight: 400, objectFit: "contain", background: "#f9fafb" }} />
            <div>
              <p style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "#334155" }}><strong>ID:</strong> {selectedAsset.public_id}</p>
              <p style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "#334155" }}><strong>Size:</strong> {selectedAsset.width}x{selectedAsset.height}px - {formatSize(selectedAsset.bytes)}</p>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem", flexWrap: "wrap" }}>
                <button onClick={() => navigator.clipboard.writeText(selectedAsset.secure_url)} style={{ padding: "6px 12px", background: "#f3f4f6", border: "1px solid #e5e7eb", borderRadius: 8, cursor: "pointer", fontSize: "0.85rem" }}>Copy URL</button>
                <button onClick={() => deleteAsset(selectedAsset.public_id)} style={{ padding: "6px 12px", color: "#991b1b", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, cursor: "pointer", fontSize: "0.85rem" }}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#6b7280", background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb" }}>Loading…</div>
      ) : assets.length === 0 ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af", background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb" }}>No media uploaded yet</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "1rem" }}>
          {assets.map(asset => (
            <div key={asset.public_id} style={{ position: "relative", borderRadius: 10, overflow: "hidden", aspectRatio: "1", cursor: "pointer", border: "1px solid #e5e7eb" }} onClick={() => setSelectedAsset(asset)}>
              <img src={asset.secure_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
