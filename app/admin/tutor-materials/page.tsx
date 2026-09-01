"use client";
import { useState, useEffect } from "react";

const STUDENT_SCRIPT_URL = (process.env.NEXT_PUBLIC_STUDENT_SCRIPT_URL as string) || "";
const TUTOR_SCRIPT_URL = (process.env.NEXT_PUBLIC_TUTOR_SCRIPT_URL as string) || STUDENT_SCRIPT_URL;

export default function AdminTutorMaterials(){
  const [adminKey,setAdminKey]=useState("");
  const [superKey,setSuperKey]=useState("");
  const [isAdmin,setIsAdmin]=useState(false);
  const [isSuper,setIsSuper]=useState(false);
  const [codes,setCodes]=useState<any[]>([]);
  const [materials,setMaterials]=useState<any[]>([]);
  const [msg,setMsg]=useState<string|null>(null);
  const [loading,setLoading]=useState(false);

  useEffect(()=>{
    const a=localStorage.getItem("adminSecret")||"";
    const s=localStorage.getItem("superSecret")||"";
    if(a) { setAdminKey(a); setIsAdmin(true); }
    if(s) { setSuperKey(s); setIsSuper(true); }
  },[]);

  async function loginAdmin(){
    if(!adminKey.trim()){ setMsg("Enter ADMIN_SECRET"); return; }
    try{
      const res = await fetch("/api/admin/courses",{headers:{Authorization:`Bearer ${adminKey.trim()}`}});
      if(!res.ok){ setMsg("❌ Invalid admin secret."); return; }
    }catch{ setMsg("❌ Validation failed — network error."); return; }
    localStorage.setItem("adminSecret", adminKey.trim());
    setIsAdmin(true); setMsg("✅ Admin authenticated — Approve enabled. Code generation still Super-only.");
    fetchCodes();
    fetchMaterials();
  }
  async function loginSuper(){
    if(!superKey.trim()){ setMsg("Enter SUPER_ADMIN_SECRET"); return; }
    try{
      const res = await fetch("/api/admin/courses",{headers:{Authorization:`Bearer ${superKey.trim()}`}});
      if(!res.ok){ setMsg("❌ Invalid super secret."); return; }
    }catch{ setMsg("❌ Validation failed — network error."); return; }
    localStorage.setItem("superSecret", superKey.trim());
    setIsSuper(true); setIsAdmin(true);
    setMsg("✅ Super Admin — generate/delete enabled. Keep super 999… isolated as paygate only.");
    fetchCodes();
    fetchMaterials();
  }
  function logout(){
    localStorage.removeItem("adminSecret"); localStorage.removeItem("superSecret");
    setIsAdmin(false); setIsSuper(false); setCodes([]); setMaterials([]); setMsg("Logged out.");
  }

  async function fetchCodes(){
    if(!STUDENT_SCRIPT_URL || STUDENT_SCRIPT_URL.includes("XXXXX")){ setMsg("Demo — set STUDENT_SCRIPT_URL to load UnlockCodes"); return; }
    setLoading(true);
    try{
      const res=await fetch(`${STUDENT_SCRIPT_URL}?action=listCodes&admin=${encodeURIComponent(localStorage.getItem("adminSecret")||adminKey)}&super=${encodeURIComponent(localStorage.getItem("superSecret")||superKey)}`, {headers:{"Content-Type":"text/plain;charset=utf-8"}});
      const txt=await res.text(); let j:any; try{ j=JSON.parse(txt);}catch{ j={codes:[]}}
      if(j.codes) setCodes(j.codes);
      else setMsg(j.message||"No codes or not authorized.");
    }catch(e:any){ setMsg("Network error loading codes: "+e.message); }
    setLoading(false);
  }
  async function fetchMaterials(){
    const url = TUTOR_SCRIPT_URL;
    if(!url || url.includes("XXXXX")) return;
    try{
      const res=await fetch(`${url}?action=listMaterials`, {headers:{"Content-Type":"text/plain;charset=utf-8"}});
      const txt=await res.text(); let j:any; try{ j=JSON.parse(txt);}catch{ j={materials:[]}}
      if(j.materials) setMaterials(j.materials);
    }catch{}
  }
  async function generateCodes(){
    if(!isSuper){ setMsg("Only Super Admin can generate."); return; }
    setLoading(true);
    try{
      const res=await fetch(STUDENT_SCRIPT_URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify({action:"generateCodes", count:50, superSecret: superKey||localStorage.getItem("superSecret")})});
      const txt=await res.text(); let j:any; try{ j=JSON.parse(txt);}catch{ j={result:"error",message:txt};}
      setMsg(j.message||j.result||"Generated 50 codes");
      fetchCodes();
    }catch(e:any){ setMsg(e.message); }
    setLoading(false);
  }
  async function approveRow(idx:number){
    if(!isAdmin){ setMsg("Admin required to approve."); return; }
    // TutorUpload.gs handles status toggle via sheet; we simulate via super/admin approve endpoint
    setMsg("Approve requires TutorUpload.gs approve endpoint — ensure sheet Status column toggled Pending→Approved.");
  }
  async function deleteRow(idx:number){
    if(!isSuper){ setMsg("Only Super can delete."); return; }
    if(!confirm("Delete this tutor file? Super only.")) return;
    setMsg("Delete via DriveApp — implement in TutorUpload.gs doPost action=delete with superSecret.");
  }

  return (
    <main style={{maxWidth:900,margin:"0 auto",padding:"24px 14px"}}>
      <h1 style={{fontSize:"1.6rem",fontWeight:800,color:"#0B192C"}}>Admin — Tutor Materials & Unlock Codes</h1>
      <p style={{color:"#6b7280",fontSize:".9rem",marginTop:4}}>Admin: approve tutor uploads, view codes read-only. Super: generate 50 codes, revoke, delete any.</p>

      {!isAdmin && (
        <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:16,padding:16,marginTop:16}}>
          <h3 style={{fontWeight:700}}>Admin Login</h3>
          <div style={{display:"flex",gap:8,marginTop:8}}>
            <input value={adminKey} onChange={e=>setAdminKey(e.target.value)} placeholder="ADMIN_SECRET" style={{flex:1,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}} />
            <button onClick={loginAdmin} style={{padding:"10px 16px",background:"#0B192C",color:"#fff",borderRadius:10,fontWeight:700}}>Login Admin</button>
          </div>
          <div style={{display:"flex",gap:8,marginTop:8}}>
            <input value={superKey} onChange={e=>setSuperKey(e.target.value)} placeholder="SUPER_ADMIN_SECRET (separate from 999… paygate)" style={{flex:1,padding:"10px 12px",border:"1.5px solid #C9A227",borderRadius:10}} />
            <button onClick={loginSuper} style={{padding:"10px 16px",background:"#C9A227",color:"#0B192C",borderRadius:10,fontWeight:700}}>Login Super</button>
          </div>
          <p style={{fontSize:".75rem",color:"#9ca3af",marginTop:6}}>Super 999999999999999999 is paygate bypass only — not admin auth. Use SUPER_ADMIN_SECRET here.</p>
        </div>
      )}

      {isAdmin && (
        <div style={{display:"flex",gap:8,marginTop:12}}>
          <button onClick={logout} style={{padding:"8px 14px",background:"#f3f4f6",border:"1px solid #e5e7eb",borderRadius:10}}>Logout</button>
          <button onClick={fetchCodes} style={{padding:"8px 14px",background:"#0B192C",color:"#fff",borderRadius:10}}>Refresh Codes</button>
          <button onClick={fetchMaterials} style={{padding:"8px 14px",background:"#0B192C",color:"#fff",borderRadius:10}}>Refresh Materials</button>
          {isSuper && <button onClick={generateCodes} disabled={loading} style={{padding:"8px 14px",background:"#C9A227",color:"#0B192C",borderRadius:10,fontWeight:800,opacity:loading?0.6:1}}>Generate 50 Codes (Super Only)</button>}
        </div>
      )}
      {msg&&<div style={{marginTop:12,padding:"10px 12px",borderRadius:10,background:isSuper?"#FFF3CD":"#f0fdf4",color:isSuper?"#92400e":"#166534",fontSize:".85rem"}}>{msg}</div>}

      <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:16,padding:16,marginTop:16}}>
        <h3 style={{fontWeight:800,color:"#0B192C"}}>Unlock Codes — {codes.length?`${codes.length} codes`:"No codes loaded"}</h3>
        <p style={{fontSize:".8rem",color:"#6b7280"}}>Admin: read-only for distribution (copy unused). Super: generate/revoke. Super paygate `999999999999999999` never expires, never burned.</p>
        <div style={{maxHeight:320,overflow:"auto",marginTop:10,border:"1px solid #e5e7eb",borderRadius:10}}>
          <table style={{width:"100%",fontSize:".82rem",borderCollapse:"collapse"}}>
            <thead style={{background:"#f9fafb",position:"sticky",top:0}}><tr><th style={{padding:"8px 10px",textAlign:"left"}}>Code</th><th>ExpiresAt</th><th>Used</th><th>UsedBy</th><th>IsSuper</th></tr></thead>
            <tbody>
              {codes.length? codes.map((c,i)=>(
                <tr key={i} style={{borderTop:"1px solid #f3f4f6", background: c.IsSuper?"#FFF3CD":"transparent"}}>
                  <td style={{padding:"8px 10px",fontFamily:"monospace"}}>{c.Code}</td>
                  <td style={{padding:"8px 10px",fontSize:".75rem"}}>{c.ExpiresAt? new Date(c.ExpiresAt).toLocaleString():"—"}</td>
                  <td style={{padding:"8px 10px",textAlign:"center"}}>{c.Used?"✅":"—"}</td>
                  <td style={{padding:"8px 10px"}}>{c.UsedBy||"—"}</td>
                  <td style={{padding:"8px 10px",textAlign:"center"}}>{c.IsSuper?"★":""}</td>
                </tr>
              )) : <tr><td colSpan={5} style={{padding:16,textAlign:"center",color:"#9ca3af"}}>No codes — Super: Generate 50</td></tr>}
            </tbody>
          </table>
        </div>
        {!isSuper&&<p style={{fontSize:".75rem",color:"#9ca3af",marginTop:6}}>Generate blocked — Super only. Admin can copy unused codes.</p>}
      </div>

      <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:16,padding:16,marginTop:16}}>
        <h3 style={{fontWeight:800,color:"#0B192C"}}>Tutor Materials — Pending → Approved</h3>
        <p style={{fontSize:".8rem",color:"#6b7280"}}>Admin: toggle Pending→Approved. Super: delete any. Tagged `COURSE_WEEK_TITLE__Tutor.ext`.</p>
        <div style={{marginTop:10,border:"1px solid #e5e7eb",borderRadius:10,overflow:"auto",maxHeight:320}}>
          <table style={{width:"100%",fontSize:".82rem",borderCollapse:"collapse"}}>
            <thead style={{background:"#f9fafb",position:"sticky",top:0}}><tr><th style={{padding:"8px 10px",textAlign:"left"}}>File</th><th>Status</th><th>Course/Week</th><th>Action</th></tr></thead>
            <tbody>
              {materials.length? materials.map((m,i)=>(
                <tr key={i} style={{borderTop:"1px solid #f3f4f6"}}>
                  <td style={{padding:"8px 10px"}}>{m.FileName}<div style={{fontSize:".7rem",color:"#6b7280"}}>{m.TutorEmail}</div></td>
                  <td style={{padding:"8px 10px"}}><span style={{padding:"2px 8px",borderRadius:999,background:m.Status==="Approved"?"#dcfce7":"#fef3c7",fontSize:".7rem"}}>{m.Status||"Pending"}</span></td>
                  <td style={{padding:"8px 10px",fontSize:".75rem"}}>{m.Course}/{m.Week}</td>
                  <td style={{padding:"8px 10px",display:"flex",gap:6}}>
                    <button onClick={()=>approveRow(i)} disabled={!isAdmin} style={{padding:"4px 10px",background:isAdmin?"#0B192C":"#e5e7eb",color:isAdmin?"#fff":"#9ca3af",borderRadius:8,fontSize:".75rem"}}>Approve</button>
                    <button onClick={()=>deleteRow(i)} disabled={!isSuper} style={{padding:"4px 10px",background:isSuper?"#dc2626":"#e5e7eb",color:isSuper?"#fff":"#9ca3af",borderRadius:8,fontSize:".75rem"}}>Delete</button>
                  </td>
                </tr>
              )) : <tr><td colSpan={4} style={{padding:16,textAlign:"center",color:"#9ca3af"}}>No materials — whitelisted tutors upload at /tutor → Pending</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
