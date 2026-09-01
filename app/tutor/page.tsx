"use client";
import { useState, useEffect } from "react";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

const TUTOR_SCRIPT_URL = (process.env.NEXT_PUBLIC_TUTOR_SCRIPT_URL as string) || "https://script.google.com/macros/s/XXXXX_TUTOR/exec";
const DRIVE_FOLDER = "https://drive.google.com/drive/folders/1LnfiyKLC-vF0r18NYKVZdfyzeFvxSrTm";

export default function TutorPage(){
  const { isSuper } = useSecretAuth();
  const [email,setEmail]=useState("");
  const [isTutor,setIsTutor]=useState(false);
  const [checking,setChecking]=useState(false);
  const [msg,setMsg]=useState<string|null>(null);
  const [course,setCourse]=useState("Basic Class");
  const [week,setWeek]=useState("Week 1");
  const [title,setTitle]=useState("");
  const [desc,setDesc]=useState("");
  const [videoLink,setVideoLink]=useState("");
  const [audioLink,setAudioLink]=useState("");
  const [file,setFile]=useState<File|null>(null);
  const [uploading,setUploading]=useState(false);

  useEffect(()=>{
    if(isSuper){ setIsTutor(true); setMsg("★ Super Admin — bypass whitelist, can upload as any tutor."); return; }
    
    // Check if tutor mode was activated via chat box
    const isTutorMode = localStorage.getItem("isTutor") === "true";
    const savedEmail = localStorage.getItem("lia_tutor_email");
    
    if (isTutorMode && savedEmail) {
      setEmail(savedEmail);
      setIsTutor(true);
      setMsg("✅ Tutor mode active from chat — you can upload.");
      return;
    }
    
    const saved=localStorage.getItem("lia_tutor_email");
    if(saved){ setEmail(saved); checkWhitelist(saved); }
  },[isSuper]);

  async function checkWhitelist(e?:string){
    const em=(e||email).trim().toLowerCase();
    if(!em || !em.includes("@")){ setMsg("Enter a valid email."); return; }
    if(!TUTOR_SCRIPT_URL.includes("XXXXX")){
      setChecking(true);
      try{
        const res=await fetch(`${TUTOR_SCRIPT_URL}?checkTutor=${encodeURIComponent(em)}`, {headers:{"Content-Type":"text/plain;charset=utf-8"}});
        const txt=await res.text(); let j:any; try{ j=JSON.parse(txt);}catch{ j={allowed:false};}
        if(j.allowed){ setIsTutor(true); localStorage.setItem("lia_tutor_email",em); setMsg("✅ Whitelisted — you can upload."); }
        else { setIsTutor(false); setMsg("Not whitelisted — contact Super Admin to add your email to Tutors sheet."); }
      }catch{ setIsTutor(false); setMsg("Network error checking whitelist."); }
      setChecking(false);
    } else {
      if(process.env.NODE_ENV !== "development"){
        setIsTutor(false); setMsg("Tutor verification is not configured. Contact admin."); setChecking(false); return;
      }
      // demo mode: allow any email for preview
      setIsTutor(true); localStorage.setItem("lia_tutor_email",em); setMsg("✅ Demo — whitelisted (connect TUTOR_SCRIPT_URL for real check).");
    }
  }

  async function handleUpload(){
    if(!file){ setMsg("Choose a file first (pdf/doc/docx/ppt/pptx/txt…)."); return; }
    const ext=(file.name.split(".").pop()||"").toLowerCase();
    const blocked=["mp4","mov","avi","mkv","webm","mp3","wav","m4a","ogg","flac","aac","wma"];
    if(blocked.includes(ext)){ setMsg("Video/audio files not allowed. Only pptx, word, pdf, or text formats. Use video/audio links fields for links."); return; }
    const allowed=["pdf","doc","docx","ppt","pptx","txt","rtf","odt","csv"];
    if(!allowed.includes(ext)){ setMsg("Only allowed: pdf, doc, docx, ppt, pptx, txt, rtf, odt, csv. No videos/audio files."); return; }
    if(file.size > 5 * 1024 * 1024){ setMsg("File too large. Maximum size is 5MB."); return; }
    if(!title.trim()){ setMsg("Enter a Title."); return; }
    setUploading(true); setMsg("Uploading…");
    try{
      const b64=await new Promise<string>((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(String(fr.result).split(",")[1]); fr.onerror=rej; fr.readAsDataURL(file); });
      const payload:any={tutorName: email.split("@")[0], tutorEmail: email, tutorPhone: "", course, week, title, description: desc, videoLink, audioLink, fileName: file.name, mimeType: file.type, fileBase64: b64};
      if(TUTOR_SCRIPT_URL.includes("XXXXX")){
        setMsg(`✅ Demo: ${file.name} would be tagged COURSE_WEEK_TITLE__Tutor.ext and saved to Drive ${DRIVE_FOLDER} as Pending (connect TUTOR_SCRIPT_URL for real).`);
        setUploading(false); return;
      }
      const res=await fetch(TUTOR_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload)});
      const txt=await res.text(); let j:any; try{ j=JSON.parse(txt);}catch{ j={result:"error",message:txt};}
      if(j.result==="success"){ setMsg(`✅ Uploaded — ${j.fileName} → ${j.folder} as Pending. Await admin Approve. Drive: ${j.fileUrl}`); }
      else setMsg(j.message||"Upload failed.");
    }catch(e:any){ setMsg("Network error: "+(e?.message||e)); }
    setUploading(false);
  }

  return (
    <main style={{maxWidth:720,margin:"0 auto",padding:"24px 14px"}}>
      <h1 style={{fontSize:"1.6rem",fontWeight:800,color:"#0B192C"}}>Tutor Materials — Upload</h1>
      <p style={{color:"#6b7280",fontSize:".9rem",marginTop:4}}>Whitelisted tutors upload here. Files are <strong>Pending</strong> until admin approves. Only <strong>pptx, word, pdf, or any text format</strong> — no video/audio files (use links fields for video/audio URLs).</p>

      <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:16,padding:16,marginTop:16}}>
        <label style={{fontSize:".82rem",fontWeight:700,color:"#374151"}}>Your Email (whitelisted) *</label>
        <div style={{display:"flex",gap:8,marginTop:6}}>
          <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="tutor@lighthouse.edu" style={{flex:1,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}} />
          <button onClick={()=>checkWhitelist()} disabled={checking} style={{padding:"10px 16px",background:"#0B192C",color:"#fff",borderRadius:10,fontWeight:700,opacity:checking?0.6:1}}>{checking?"Checking…":"Verify"}</button>
        </div>
        {msg&&<div style={{marginTop:10,padding:"10px 12px",borderRadius:10,background:isTutor?"#dcfce7":"#fef3c7",color:isTutor?"#166534":"#92400e",fontSize:".85rem"}}>{msg}</div>}
        <div style={{marginTop:12,display:"flex",gap:8}}>
          <a href={DRIVE_FOLDER} target="_blank" rel="noopener" style={{fontSize:".8rem",color:"#0B192C",fontWeight:700}}>View Drive Folder →</a>
          <span style={{fontSize:".8rem",color:"#9ca3af"}}>Students see only Approved materials.</span>
        </div>
      </div>

      {isTutor && (
        <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:16,padding:16,marginTop:16}}>
          <h3 style={{fontWeight:800,color:"#0B192C"}}>Upload Material</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:12}}>
            <label style={{fontSize:".82rem",fontWeight:600}}>Course *<select value={course} onChange={e=>setCourse(e.target.value)} style={{width:"100%",marginTop:4,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}}><option>Basic Class</option><option>Master Class</option><option>Professional Class</option></select></label>
            <label style={{fontSize:".82rem",fontWeight:600}}>Week *<select value={week} onChange={e=>setWeek(e.target.value)} style={{width:"100%",marginTop:4,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}}>{Array.from({length:12},(_,i)=><option key={i}>Week {i+1}</option>)}</select></label>
          </div>
          <label style={{fontSize:".82rem",fontWeight:600,display:"block",marginTop:12}}>Title *<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g., Intro to HTML — Week 3" style={{width:"100%",marginTop:4,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}} /></label>
          <label style={{fontSize:".82rem",fontWeight:600,display:"block",marginTop:12}}>Description<textarea value={desc} onChange={e=>setDesc(e.target.value)} rows={3} placeholder="Learning objectives…" style={{width:"100%",marginTop:4,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}} /></label>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:12}}>
            <label style={{fontSize:".82rem",fontWeight:600}}>Video Link (optional)<input value={videoLink} onChange={e=>setVideoLink(e.target.value)} placeholder="https://youtube.com/..." style={{width:"100%",marginTop:4,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}} /></label>
            <label style={{fontSize:".82rem",fontWeight:600}}>Audio Link (optional)<input value={audioLink} onChange={e=>setAudioLink(e.target.value)} placeholder="https://...mp3" style={{width:"100%",marginTop:4,padding:"10px 12px",border:"1.5px solid #e5e7eb",borderRadius:10}} /></label>
          </div>
          <label style={{fontSize:".82rem",fontWeight:600,display:"block",marginTop:12}}>File * — pdf/doc/docx/ppt/pptx/txt… (no video/audio)<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.rtf,.odt,.csv" onChange={e=>setFile(e.target.files?.[0]||null)} style={{width:"100%",marginTop:4,padding:"8px",border:"1.5px solid #e5e7eb",borderRadius:10}} />{file&&<span style={{fontSize:".75rem",color:"#16a34a"}}>✓ {file.name} — {(file.size/1024).toFixed(0)} KB → will be tagged COURSE_WEEK_TITLE__Tutor.ext</span>}</label>
          <button onClick={handleUpload} disabled={uploading} style={{marginTop:14,width:"100%",padding:"12px",background:"#0B192C",color:"#fff",borderRadius:10,fontWeight:800,opacity:uploading?0.6:1}}>{uploading?"Uploading…":"Upload → Pending (Admin Approve)"}</button>
          <p style={{fontSize:".75rem",color:"#9ca3af",marginTop:6}}>Blocked: mp4, mov, avi, mkv, webm, mp3, wav, m4a… Use links fields for those.</p>
        </div>
      )}
    </main>
  );
}
