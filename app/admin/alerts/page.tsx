"use client";
import { useState, useEffect } from "react";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

export default function AdminAlertsPage(){
  const { isAdmin, isSuper } = useSecretAuth();
  const [message,setMessage]=useState("");
  const [status,setStatus]=useState<string|null>(null);
  const [activeAlert,setActiveAlert]=useState<any>(null);
  const [sending,setSending]=useState(false);

  async function fetchAlert(){
    try{
      const r=await fetch("/api/alert",{cache:"no-store"});
      const j=await r.json();
      if(j.active) setActiveAlert(j);
      else setActiveAlert(null);
    }catch{}
  }
  useEffect(()=>{ fetchAlert(); },[]);

  async function sendAlert(){
    if(!message.trim()){ setStatus("Enter a message."); return; }
    const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
    if(!secret){ setStatus("Not authenticated — use Team chat: Admin / Superluminous, or login via 5/8 taps."); return; }
    setSending(true);
    try{
      const r=await fetch("/api/alert",{method:"POST",headers:{"Content-Type":"application/json", Authorization:`Bearer ${secret}`}, body: JSON.stringify({message: message.trim()})});
      const j=await r.json();
      if(!r.ok) throw new Error(j.error||"Failed");
      setStatus(`✅ Alert live — will show every 5s for 24h on every page. Expires ${new Date(j.expiresAt).toLocaleString()}`);
      setMessage("");
      fetchAlert();
    }catch(e:any){ setStatus("Error: "+(e.message||e)); }
    setSending(false);
  }
  async function deleteAlert(){
    const secret = localStorage.getItem("superSecret") || "";
    if(!secret){ setStatus("Only super can delete — use Superluminous code."); return; }
    try{
      const r=await fetch("/api/alert",{method:"DELETE",headers:{Authorization:`Bearer ${secret}`}});
      const j=await r.json();
      if(!r.ok) throw new Error(j.error||"Failed");
      setStatus("🗑️ Alert removed everywhere.");
      setActiveAlert(null);
    }catch(e:any){ setStatus("Error: "+(e.message||e)); }
  }

  if(!isAdmin && !isSuper){
    return (
      <main style={{maxWidth:600,margin:"0 auto",padding:"3rem 14px",textAlign:"center"}}>
        <h1 style={{fontSize:"1.6rem",fontWeight:800,color:"#0B192C"}}>Admin Alerts</h1>
        <p style={{color:"#6b7280",marginTop:8}}>This page is for admin/super only. Go to <strong>Team</strong> → bottom chat → type <code>Admin</code> or <code>Superluminous</code> to unlock.</p>
        <a href="/team" style={{display:"inline-block",marginTop:16,padding:"10px 16px",background:"#0B192C",color:"#fff",borderRadius:10,fontWeight:700}}>Go to Team → Chat Box</a>
      </main>
    );
  }

  return (
    <main style={{maxWidth:640,margin:"0 auto",padding:"24px 14px"}}>
      <h1 style={{fontSize:"1.6rem",fontWeight:800,color:"#0B192C"}}>🚨 Global Alert — Everywhere, Hard to Ignore</h1>
      <p style={{color:"#6b7280",fontSize:".9rem",marginTop:4}}>Super posts → shows on <strong>every page</strong>, reappears <strong>every 5 seconds</strong> for <strong>24 hours</strong>. Admin can also post; only super can delete.</p>

      {activeAlert?.active && (
        <div style={{marginTop:16,background:"#fef2f2",border:"2px solid #ef4444",borderRadius:16,padding:16}}>
          <div style={{fontSize:".75rem",fontWeight:800,color:"#dc2626",letterSpacing:".08em"}}>● LIVE NOW — HARD TO IGNORE</div>
          <p style={{fontWeight:700,marginTop:6,whiteSpace:"pre-wrap"}}>{activeAlert.message}</p>
          <p style={{fontSize:".75rem",color:"#6b7280",marginTop:6}}>Created {new Date(activeAlert.createdAt).toLocaleString()} • Expires {new Date(activeAlert.expiresAt).toLocaleString()}</p>
          {isSuper && <button onClick={deleteAlert} style={{marginTop:10,padding:"8px 14px",background:"#dc2626",color:"#fff",borderRadius:10,fontWeight:700}}>Delete Alert (Super Only)</button>}
        </div>
      )}

      <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:16,padding:16,marginTop:16}}>
        <label style={{fontSize:".82rem",fontWeight:700}}>Alert Message *</label>
        <textarea value={message} onChange={e=>setMessage(e.target.value)} rows={4} maxLength={500} placeholder="e.g., URGENT: Registration closes today 5pm — pay now to secure your seat!" style={{width:"100%",marginTop:6,padding:"12px",border:"1.5px solid #e5e7eb",borderRadius:10}} />
        <div style={{fontSize:".75rem",color:"#9ca3af",marginTop:4}}>{message.length}/500 — will show every 5s, hard to ignore, for 24h.</div>
        <button onClick={sendAlert} disabled={sending || !message.trim()} style={{marginTop:12,width:"100%",padding:"12px",background:isSuper?"#dc2626":"#0B192C",color:"#fff",borderRadius:10,fontWeight:800,opacity:sending?0.6:1}}>
          {sending?"Sending…": isSuper ? "🚀 Send Everywhere (Super) — 24h" : "Send Everywhere (Admin) — 24h"}
        </button>
        {status&&<div style={{marginTop:10,padding:"10px 12px",borderRadius:10,background:status.startsWith("✅")?"#dcfce7":"#fef3c7",color:status.startsWith("✅")?"#166534":"#92400e",fontSize:".85rem"}}>{status}</div>}
        <p style={{fontSize:".75rem",color:"#9ca3af",marginTop:8}}>Tip: You must be logged in via Team chat (<code>Admin</code> or <code>Superluminous</code>) before sending. Super’s alert cannot be removed by admin.</p>
      </div>
    </main>
  );
}
