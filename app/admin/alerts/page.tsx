"use client";
import { getAuthSecret } from '@/lib/api';
import { useState, useEffect, useCallback } from "react";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

export default function AdminAlertsPage(){
  const { isAdmin, isSuper, hydrated } = useSecretAuth();
  const [message,setMessage]=useState("");
  const [status,setStatus]=useState<string|null>(null);
  const [activeAlert,setActiveAlert]=useState<any>(null);
  const [sending,setSending]=useState(false);
  const [editing,setEditing]=useState(false);

  const fetchAlert = useCallback(async ()=>{
    try{
      const r=await fetch("/api/alert",{cache:"no-store"});
      const j=await r.json();
      if(j.active) setActiveAlert(j);
      else setActiveAlert(null);
    }catch{}
  },[]);
  useEffect(()=>{ fetchAlert(); },[fetchAlert]);

  async function sendAlert(){
    if(!message.trim()){ setStatus("Enter a message."); return; }
    const secret = getAuthSecret();
    if(!secret){ setStatus("Not authenticated."); return; }
    setSending(true);
    try{
      const r=await fetch("/api/alert",{method:"POST",headers:{"Content-Type":"application/json", Authorization:`Bearer ${secret}`}, body: JSON.stringify({message: message.trim()})});
      const j=await r.json();
      if(!r.ok) throw new Error(j.error||"Failed");
      setStatus(`✅ Alert live — drop-down banner on every page for 24h. Expires ${new Date(j.expiresAt).toLocaleString()}`);
      setMessage("");
      setEditing(false);
      fetchAlert();
    }catch(e:any){ setStatus("Error: "+(e.message||e)); }
    setSending(false);
  }

  async function deleteAlert(){
    const secret = localStorage.getItem("superSecret") || "";
    if(!secret){ setStatus("Not authorized — super only."); return; }
    try{
      const r=await fetch("/api/alert",{method:"DELETE",headers:{Authorization:`Bearer ${secret}`}});
      const j=await r.json();
      if(!r.ok) throw new Error(j.error||"Failed");
      setStatus("🗑️ Alert removed everywhere.");
      setActiveAlert(null);
      setEditing(false);
      setMessage("");
    }catch(e:any){ setStatus("Error: "+(e.message||e)); }
  }

  function startEdit(){
    if(!activeAlert) return;
    setMessage(activeAlert.message);
    setEditing(true);
    setStatus(null);
  }
  function cancelEdit(){
    setEditing(false);
    setMessage("");
  }

  async function saveEdit(){
    if(!message.trim()) return;
    const secret = getAuthSecret();
    if(!secret){ setStatus("Not authenticated."); return; }
    setSending(true);
    try{
      const r=await fetch("/api/alert",{method:"PATCH",headers:{"Content-Type":"application/json", Authorization:`Bearer ${secret}`}, body: JSON.stringify({message: message.trim(), extend:false})});
      const j=await r.json();
      if(!r.ok) throw new Error(j.error||"Failed");
      setStatus("✏️ Alert updated everywhere.");
      setEditing(false);
      setMessage("");
      fetchAlert();
    }catch(e:any){ setStatus("Error: "+(e.message||e)); }
    setSending(false);
  }

  async function extendAlert(){
    if(!activeAlert) return;
    const secret = getAuthSecret();
    if(!secret){ setStatus("Not authenticated."); return; }
    try{
      const r=await fetch("/api/alert",{method:"PATCH",headers:{"Content-Type":"application/json", Authorization:`Bearer ${secret}`}, body: JSON.stringify({message: activeAlert.message, extend:true})});
      const j=await r.json();
      if(!r.ok) throw new Error(j.error||"Failed");
      setStatus("⏱️ Extended — fresh 24h from now.");
      fetchAlert();
    }catch(e:any){ setStatus("Error: "+(e.message||e)); }
  }

  if (!hydrated) return <main style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",color:"#6b7280"}}>Loading…</main>;

  if(!isAdmin && !isSuper){
    return (
      <main style={{maxWidth:600,margin:"0 auto",padding:"3rem 14px",textAlign:"center"}}>
        <h1 style={{fontSize:"1.6rem",fontWeight:800,color:"#0B192C"}}>Admin Alerts</h1>
        <p style={{color:"#6b7280",marginTop:8}}>This page is for admin/super only. Sign in with your secret code via the 💬 chat bubble to manage alerts.</p>
        <a href="/" style={{display:"inline-block",marginTop:16,padding:"10px 16px",background:"#0B192C",color:"#fff",borderRadius:10,fontWeight:700}}>Back to Registration</a>
      </main>
    );
  }

  return (
    <main style={{maxWidth:640,margin:"0 auto",padding:"24px 14px"}}>
      <h1 style={{fontSize:"1.6rem",fontWeight:800,color:"#0B192C"}}>🚨 Global Alert — Everywhere, Hard to Ignore</h1>
      <p style={{color:"#6b7280",fontSize:".9rem",marginTop:4}}>Posts show as a drop-down banner on <strong>every page</strong> for <strong>24 hours</strong>. Add, edit, extend, or delete at any time.</p>

      {activeAlert?.active && (
        <div style={{marginTop:16,background:"#fef2f2",border:"2px solid #ef4444",borderRadius:16,padding:16}}>
          <div style={{fontSize:".75rem",fontWeight:800,color:"#dc2626",letterSpacing:".08em"}}>● LIVE ALERT — DROP-DOWN BANNER</div>
          <p style={{fontWeight:700,marginTop:6,whiteSpace:"pre-wrap"}}>{activeAlert.message}</p>
          <p style={{fontSize:".75rem",color:"#6b7280",marginTop:6}}>Created {new Date(activeAlert.createdAt).toLocaleString()} • Expires {new Date(activeAlert.expiresAt).toLocaleString()}</p>
          {isSuper && (
            <button onClick={deleteAlert} style={{marginTop:10,padding:"8px 14px",background:"#dc2626",color:"#fff",borderRadius:10,fontWeight:700}}>🗑️ Delete Alert (Super Only)</button>
          )}
        </div>
      )}

      <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:16,padding:16,marginTop:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <label style={{fontSize:".82rem",fontWeight:700}}>{editing ? "✏️ Edit Alert" : "📝 Add / Send New Alert"}</label>
          {editing && (
            <span style={{display:"flex",gap:8}}>
              <button onClick={cancelEdit} style={{padding:"6px 12px",background:"#f3f4f6",color:"#374151",borderRadius:6,fontWeight:600,border:"1px solid #d1d5db",cursor:"pointer",fontSize:".8rem"}}>Cancel</button>
              <button onClick={deleteAlert} style={{padding:"6px 12px",background:"#fee2e2",color:"#b91c1c",borderRadius:6,fontWeight:600,border:"1px solid #fecaca",cursor:"pointer",fontSize:".8rem"}}>🗑️ Delete</button>
            </span>
          )}
        </div>
        <textarea value={message} onChange={e=>setMessage(e.target.value)} rows={4} maxLength={500} placeholder="e.g., URGENT: Registration closes today 5pm — pay now to secure your seat!" style={{width:"100%",marginTop:8,padding:"12px",border:"1.5px solid #e5e7eb",borderRadius:10}} />
        <div style={{fontSize:".75rem",color:"#9ca3af",marginTop:4}}>{message.length}/500 — shows as a drop-down banner on every page for 24h.</div>
        <div style={{display:"flex",gap:8,marginTop:12}}>
          {editing ? (
            <button onClick={saveEdit} disabled={sending || !message.trim()} style={{flex:1,padding:"12px",background:"#0B192C",color:"#fff",borderRadius:10,fontWeight:800,opacity:sending?0.6:1}}>{sending?"Saving…":"💾 Save Changes"}</button>
          ) : (
            <button onClick={sendAlert} disabled={sending || !message.trim()} style={{flex:1,padding:"12px",background:isSuper?"#dc2626":"#0B192C",color:"#fff",borderRadius:10,fontWeight:800,opacity:sending?0.6:1}}>{sending?"Sending…": isSuper ? "🚀 Add / Send Everywhere (Super) — 24h" : "Add / Send Everywhere (Admin) — 24h"}</button>
          )}
          {activeAlert?.active && (
            <button onClick={extendAlert} style={{padding:"12px 16px",background:"#059669",color:"#fff",borderRadius:10,fontWeight:700,opacity:sending?0.6:1}}>⏱️ Extend 24h</button>
          )}
        </div>
        {status&&<div style={{marginTop:10,padding:"10px 12px",borderRadius:10,background:status.startsWith("✅")||status.startsWith("✏️")||status.startsWith("⏱️")?"#dcfce7":"#fef3c7",color:status.startsWith("✅")||status.startsWith("✏️")||status.startsWith("⏱️")?"#166534":"#92400e",fontSize:".85rem"}}>{status}</div>}
      </div>

      {activeAlert?.active && (
        <div style={{marginTop:12,textAlign:"center"}}>
          <button onClick={startEdit} style={{padding:"8px 16px",background:"#0B192C",color:"#fff",borderRadius:10,fontWeight:700}}>✏️ Edit Current Alert</button>
        </div>
      )}
    </main>
  );
}