"use client";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/AdminLayout";

interface CloudinaryAsset {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
}

export default function MediaAdminPage() {
  const [assets, setAssets] = useState<CloudinaryAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<CloudinaryAsset | null>(null);
  const [autoPost, setAutoPost] = useState(true);
  const [caption, setCaption] = useState("");
  const [socialStatus, setSocialStatus] = useState<string|null>(null);

  const authHeader = (): Record<string, string> => {
    const secret = localStorage.getItem("adminSecret");
    return secret ? { Authorization: `Bearer ${secret}` } : {};
  };

  const fetchAssets = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/media", { headers: authHeader() });
      if (res.ok) { const data = await res.json(); setAssets(data.assets || []); }
    } catch (err) { console.error(err); } finally { setLoading(false); }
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
        const data = await res.json().catch(()=>({}));
        const url = data.secure_url || data.url;
        if (autoPost && url) {
          try{
            const r = await fetch("/api/social-publish", { method:"POST", headers:{"Content-Type":"application/json", ...authHeader()}, body: JSON.stringify({ imageUrl: url, caption: caption || `New from Lighthouse Intel Academy ✨ ${file.name}` })});
            const j = await r.json();
            const ok = j.results ? Object.entries(j.results).map(([k,v]:any)=> `${k}:${v.ok?"✅":"❌"}`).join(" ") : "";
            setSocialStatus(`Auto-post ${file.name}: ${ok}`);
          }catch{ setSocialStatus(`Uploaded ${file.name} — auto-post failed (check tokens)`); }
        }
      }
      setUploading(false);
      fetchAssets();
    };
    input.click();
  };

  const handleDelete = async (publicId: string) => {
    if (!window.confirm("Delete permanently?")) return;
    await fetch("/api/admin/media", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ public_id: publicId }),
    });
    setAssets(prev => prev.filter(a => a.public_id !== publicId));
    if (selectedAsset?.public_id === publicId) setSelectedAsset(null);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(1) + " MB";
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

  if (loading) return <AdminLayout isAdmin={true} onLogout={() => {}}><div style={{ textAlign: "center", padding: "4rem", color: "#6b7280" }}>Loading...</div></AdminLayout>;

  return (
    <AdminLayout isAdmin={true} onLogout={() => {}}>
      <div style={{background:"#f0fdf4",border:"1.5px solid #bbf7d0",borderRadius:12,padding:12,marginBottom:12, display:"flex", flexWrap:"wrap", gap:10, alignItems:"center"}}>
        <label style={{display:"flex",alignItems:"center",gap:8, fontWeight:700, fontSize:".85rem"}}>
          <input type="checkbox" checked={autoPost} onChange={e=>setAutoPost(e.target.checked)} /> Auto-post to Telegram / Facebook / Instagram
        </label>
        <input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Caption for social (optional)" style={{flex:1, minWidth:180, padding:"8px 10px", border:"1px solid #bbf7d0", borderRadius:8, fontSize:".85rem"}} />
        {socialStatus && <span style={{fontSize:".8rem", color:"#166534"}}>{socialStatus}</span>}
      </div>
      <div style={styles.headerActions}>
        <h2 style={styles.sectionTitle}>Media Library</h2>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <button onClick={handleBackup} style={styles.backupBtn} title="Download full JSON backup">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </button>
          <button onClick={handleUpload} disabled={uploading} style={styles.addBtn}>{uploading ? "Uploading..." : "Upload Files"}</button>
        </div>
      </div>

      {selectedAsset && (
        <div style={styles.previewPanel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ margin: 0, fontSize: "1rem" }}>Preview</h3>
            <button onClick={() => setSelectedAsset(null)} style={styles.closeBtn}>X</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
            <img src={selectedAsset.secure_url} alt="" style={{ width: "100%", borderRadius: "8px", maxHeight: "400px", objectFit: "contain", background: "#f9fafb" }} />
            <div>
              <p style={{ margin: "0 0 0.5rem", fontSize: "0.9rem" }}><strong>ID:</strong> {selectedAsset.public_id}</p>
              <p style={{ margin: "0 0 0.5rem", fontSize: "0.9rem" }}><strong>Size:</strong> {selectedAsset.width}x{selectedAsset.height}px - {formatBytes(selectedAsset.bytes)}</p>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem" }}>
                <button onClick={() => navigator.clipboard.writeText(selectedAsset.secure_url)} style={styles.actionBtn}>Copy URL</button>
                <button onClick={() => handleDelete(selectedAsset.public_id)} style={{ ...styles.actionBtn, color: "#991b1b", background: "#fef2f2" }}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {assets.length === 0 ? (
        <div style={styles.emptyState}><p>No images yet</p></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "1rem" }}>
          {assets.map(asset => (
            <div key={asset.public_id} style={{ position: "relative", borderRadius: "10px", overflow: "hidden", aspectRatio: "1", cursor: "pointer", border: "1px solid #e5e7eb" }} onClick={() => setSelectedAsset(asset)}>
              <img src={asset.secure_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

const styles: Record<string, React.CSSProperties> = {
  headerActions: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" },
  sectionTitle: { margin: 0, fontSize: "1.75rem", fontWeight: 700, color: "#111827" },
  addBtn: { padding: "0.75rem 1.5rem", background: "#0B192C", color: "#fff", border: "none", borderRadius: "10px", fontWeight: 600, cursor: "pointer" },
  backupBtn: { padding: "0.5rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.2s" },
  closeBtn: { width: "28px", height: "28px", borderRadius: "50%", border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
  previewPanel: { background: "#fff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "1.25rem", marginBottom: "1.5rem" },
  emptyState: { textAlign: "center", padding: "4rem 2rem", color: "#6b7280" },
  actionBtn: { padding: "0.5rem 1rem", background: "#f3f4f6", border: "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 500 },
};
