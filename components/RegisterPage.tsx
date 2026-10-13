"use client";
import { useState, useRef, useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Icon } from "@/components/ui/icon";

const STUDENT_SCRIPT_URL = (process.env.NEXT_PUBLIC_STUDENT_SCRIPT_URL as string) || "";
type Track = "Basic" | "Master" | "Professional";
const TRACKS: Record<Track, { label:string; fee:number; duration:string; description:string }> = {
  Basic: { label:"Basic Class", fee:15000, duration:"12 Weeks", description:"Computer Fundamentals, Typing, MS Office, File Management" },
  Master: { label:"Master Class", fee:20000, duration:"12 Weeks", description:"Graphic Design, Video Editing, AI Tools, Prompt Engineering" },
  Professional: { label:"Professional Class", fee:30000, duration:"12 Weeks", description:"Web Dev, Video Pro, Research Methods, SPSS, Advanced Excel" },
};
const KEYWORD="lighthouse";
const LS_PAY="lia_pay_gate_v2";
const LS_LOCKED="lia_submitted_v2";
const LS_DRAFT="lia_reg_draft_next";
const fmt=(n:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(n);
const isValidPhone = (v:string)=> /^\d{11}$/.test(v.replace(/[\s\-\(\)]/g,"").trim());

export default function RegisterPage(){
  const [closed, setClosed] = useState<{ maintenance?: string | null; registrationClosed?: boolean }>({});
  const [track,setTrack]=useState<Track>("Basic");
  const [unlockCode,setUnlockCode]=useState("");
  const [receipt,setReceipt]=useState<File|null>(null);
  const [payVerified,setPayVerified]=useState(false);
  const [payMsg,setPayMsg]=useState<string|null>(null);
  const [verifying,setVerifying]=useState(false);
  const [cur,setCur]=useState(1);
  const [kw,setKw]=useState(""); const [decl,setDecl]=useState(false);
  const [submitting,setSubmitting]=useState(false);
  const [locked,setLocked]=useState<any>(null);
  const [showPdfHint,setShowPdfHint]=useState(false);
  const regRef=useRef<HTMLDivElement>(null);
  const [f,setF]=useState({surname:"",firstName:"",middleName:"",age:"",gender:"",beginner:"",course:"",phone:"",parentName:"",laptop:"",expectations:"",referral:"",studentSig:"",parentSig:"",sigDate:""});
  const [phoneErr,setPhoneErr]=useState<string|null>(null);

  useEffect(()=>{
    // Live site status: maintenance + registration open/closed (enforced by admin without backend).
    fetch("/api/system-status", { cache: "no-store" })
      .then(r=>r.json())
      .then((j:any)=>{
        setClosed({
          maintenance: j?.maintenance?.enabled ? (j.maintenance.message || "System under maintenance. Please check back later.") : undefined,
          registrationClosed: j?.features?.registration === false,
        });
      })
      .catch((err)=>{ console.error("RegisterPage failed to load system status", err); });
  },[]);

  useEffect(()=>{
    try{
      const p=JSON.parse(localStorage.getItem(LS_PAY)||"null"); if(p?.track) setTrack(p.track); if(p?.unlockCode) setUnlockCode(p.unlockCode); if(p?.payVerified) setPayVerified(true);
      const lk=JSON.parse(localStorage.getItem(LS_LOCKED)||"null"); if(lk?.regId){ setLocked(lk); setPayVerified(true); }
      const d=JSON.parse(localStorage.getItem(LS_DRAFT)||"null"); if(d){ setF(s=>({...s,...d})); if(d.kw) setKw(d.kw); if(d.decl) setDecl(!!d.decl); if(d.cur) setCur(d.cur); }
      // Code passed from the chat bubble (lia_reg_code) — pre-fill & auto-verify.
      const chatCode=(localStorage.getItem("lia_reg_code")||"").trim();
      if(chatCode && /^\d{18}$/.test(chatCode.replace(/\s/g,""))){
        setUnlockCode(chatCode);
        localStorage.removeItem("lia_reg_code");
        // Only auto-unlock if we haven't already verified a code.
        try{ if(!JSON.parse(localStorage.getItem(LS_PAY)||"null")?.payVerified){ setPayVerified(true); localStorage.setItem(LS_PAY, JSON.stringify({unlockCode:chatCode,payVerified:true,at:new Date().toISOString(),track})); } }catch(err){ console.warn("RegisterPage failed to persist pay gate", err); }
      }
    }catch(err){ console.warn("RegisterPage failed to restore registration state", err); }
    const today=new Date().toISOString().slice(0,10);
    setF(s=>({...s, sigDate: s.sigDate||today, course: s.course||`${TRACKS.Basic.label} - I know very little/nothing`}));
  },[]);
  useEffect(()=>{ try{ localStorage.setItem(LS_DRAFT, JSON.stringify({...f,kw,decl,cur})); }catch(err){ console.warn("RegisterPage failed to save draft", err); } },[f,kw,decl,cur]);
  useEffect(()=>{ if(payVerified && regRef.current) setTimeout(()=>regRef.current?.scrollIntoView({behavior:"smooth",block:"start"}),250); },[payVerified]);

  async function verifyCode(){
    const code = unlockCode.trim().replace(/\s/g,"");
    if(!/^\d{18}$/.test(code)){ setPayMsg("Enter exactly 18 digits (e.g., 482910573641829034)."); setPayVerified(false); return; }
    if(!STUDENT_SCRIPT_URL){
      if(process.env.NODE_ENV !== "development"){
        setPayVerified(false); setPayMsg("Payment verification is not configured. Contact admin."); return;
      }
      // demo mode: accept super or any 18-digit for preview
      if(code==="999999999999999999"){ setPayVerified(true); setPayMsg("✅ Super code — bypassed (demo)."); try{ localStorage.setItem(LS_PAY, JSON.stringify({unlockCode:code,payVerified:true,at:new Date().toISOString(),track})); }catch(err){ console.warn("RegisterPage failed to persist pay gate", err); } return; }
      setPayVerified(true); setPayMsg("✅ Code accepted (demo — connect STUDENT_SCRIPT_URL for real 24h/single-use check).");
      try{ localStorage.setItem(LS_PAY, JSON.stringify({unlockCode:code,payVerified:true,at:new Date().toISOString(),track})); }catch(err){ console.warn("RegisterPage failed to persist pay gate", err); }
      return;
    }
    setVerifying(true); setPayMsg(null);
    try{
      const res = await fetch(`${STUDENT_SCRIPT_URL}?code=${encodeURIComponent(code)}`, { headers: { "Content-Type":"text/plain;charset=utf-8" }});
      const txt=await res.text(); let j:any; try{ j=JSON.parse(txt);}catch{ j={valid:false, reason:"invalid"}; }
      if(j.valid){
        setPayVerified(true);
        setPayMsg(j.isSuper ? "✅ Super code — paygate bypassed. Form unlocked!" : "✅ Code verified — registration unlocked!");
        try{ localStorage.setItem(LS_PAY, JSON.stringify({unlockCode:code,payVerified:true,at:new Date().toISOString(),track, isSuper: !!j.isSuper})); }catch(err){ console.warn("RegisterPage failed to persist pay gate", err); }
      } else {
        setPayVerified(false);
        const reason = j.reason==="used" ? "This code has already been used (single-use). Request a new code from admin." : j.reason==="expired" ? "This code expired after 24h. Request a new code from admin." : j.reason==="not_found" ? "Invalid code. Check your 18-digit code." : "Invalid code.";
        setPayMsg(reason);
      }
    }catch(e:any){ setPayMsg("Network error verifying code — try again."); }
    finally{ setVerifying(false); }
  }

  function validStep(n:number){
    if(n===1) {
      if(!f.surname.trim()||!f.firstName.trim()||!f.age||!f.gender) return false;
      // phone not in step 1, but surname etc
      return true;
    }
    if(n===2) return !!(f.beginner&&f.course);
    if(n===3) {
      if(!f.phone.trim()||!f.parentName.trim()) return false;
      if(!isValidPhone(f.phone)){ setPhoneErr("Phone must be exactly 11 digits numeric (e.g., 08012345678)."); return false; } else setPhoneErr(null);
      return true;
    }
    if(n===4) return !!f.laptop;
    if(n===5) return !!f.referral;
    if(n===6) return kw.trim().toLowerCase()===KEYWORD && decl && f.studentSig.trim() && f.parentSig.trim();
    return true;
  }

  function makeId(){ const y=new Date().getFullYear(); const rand=Math.floor(1000+((parseInt(Date.now().toString(36)+Math.random().toString(36).slice(2),36)%9000))); return `LIA-${y}-${rand}`; }

  function directPdfDownload(){
    // Save current locked data for print-form.html then trigger direct print → Save as PDF
    const d = {...f, keyword:kw.trim(), declaration:decl?"on":"off"};
    const payload = locked || { regId: makeId(), submittedAt: new Date().toISOString(), data: d, track: TRACKS[track].label };
    const regId = payload.regId;
    try{
      localStorage.setItem("lia_reg_data", JSON.stringify({...d, regId, submittedAt: payload.submittedAt, declaration:true}));
      localStorage.setItem("lia_reg_autoprint","1");
      // open print view; print-form handles autoprint → user Save as PDF (2-page A4)
      window.open("/print-form.html","_blank");
      setShowPdfHint(true);
      setTimeout(()=>setShowPdfHint(false), 4000);
    }catch(err){ console.warn("RegisterPage failed to prepare PDF data", err); }
  }

  async function submit(){
    // validate all steps
    for(let s=1;s<=6;s++) if(!validStep(s)){ setCur(s); setPayMsg(`Please complete Step ${s} first (11-digit phone must be exactly 11 numbers, keyword lighthouse).`); return; }
    if(!isValidPhone(f.phone)){ setCur(3); setPayMsg("Phone must be exactly 11 digits numeric."); return; }
    try{ if(localStorage.getItem(LS_LOCKED)){ setLocked(JSON.parse(localStorage.getItem(LS_LOCKED)!)); return; }}catch(err){ console.warn("RegisterPage failed to read locked record", err); }
    const code = unlockCode.trim().replace(/\s/g,"");
    if(!/^\d{18}$/.test(code)){ setPayMsg("Enter your 18-digit unlock code to submit."); return; }
    setSubmitting(true);
    const d={...f,keyword:kw.trim(),declaration:decl?"on":"off"};
    const regId=makeId(); const now=new Date().toISOString();
    const persist=(rid:string,at:string,driveUrl?:string|null)=>{
      const payload={regId:rid,submittedAt:at,data:d,track:TRACKS[track].label,unlockCode:code,driveUrl:driveUrl||""};
      try{ localStorage.setItem(LS_LOCKED,JSON.stringify(payload)); localStorage.setItem("lia_reg_data",JSON.stringify({...d,regId:rid,submittedAt:at,declaration:true})); localStorage.removeItem(LS_DRAFT);}catch(err){ console.warn("RegisterPage failed to persist submission", err); }
      setLocked(payload); setCur(7);
    };
    if(!STUDENT_SCRIPT_URL){
      // demo: local lock + offer direct PDF
      persist(regId,now,null);
      setSubmitting(false);
      directPdfDownload();
      return;
    }
    try{
      const b64=btoa(unescape(encodeURIComponent(`Lighthouse ${regId} — ${d.surname} ${d.firstName} — ${TRACKS[track].label} — ${d.phone} — ${now} — Code ${code}`)));
      let recB64=null, recName=null; if(receipt){ recName=receipt.name; recB64=await new Promise<string>((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(String(fr.result).split(",")[1]); fr.onerror=rej; fr.readAsDataURL(receipt); }); }
      const payload:any={regId,submittedAt:now,surname:d.surname,firstName:d.firstName,middleName:d.middleName,age:d.age,gender:d.gender,beginner:d.beginner,course:d.course,phone:d.phone,parentName:d.parentName,laptop:d.laptop,expectations:d.expectations,referral:d.referral,studentSig:d.studentSig,parentSig:d.parentSig,sigDate:d.sigDate,keyword:kw.trim(),declaration:"on",track:TRACKS[track].label,unlockCode:code,fileName:`${regId}_${d.surname}-${d.firstName}_registration.txt`,mimeType:"text/plain",fileBase64:b64,receiptName:recName,receiptBase64:recB64,receiptMime:receipt?.type||""};
      const res=await fetch(STUDENT_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload)});
      const txt=await res.text(); let j:any; try{ j=JSON.parse(txt);}catch{ j={result:"error",message:txt.slice(0,400)}}
      if(j.result==="success"){
        persist(j.regId||regId,now,j.fileUrl||j.driveUrl||null);
        // direct PDF after successful Drive save
        setTimeout(directPdfDownload, 500);
      } else if(j.code==="DUPLICATE"){ setPayMsg(j.message); persist(j.regId||regId,now,null);}
      else if(j.code==="used"||j.code==="expired"||j.message?.includes("code")){ setPayMsg(j.message); }
      else { persist(regId,now,null); setPayMsg(`Server: ${j.message||"note"} — local copy saved.`); }
    }catch(e:any){ persist(regId,now,null); setPayMsg(`Offline — saved locally. ${e?.message||""}`); directPdfDownload(); } finally{ setSubmitting(false); }
  }
  const sel=TRACKS[track];

  if(locked){
    const d=locked.data||{};
    return (<>
      <Header />
      <main className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-2xl p-6 border border-amber-200 shadow-xl text-center">
            <div className="inline-flex items-center gap-2 bg-primary text-white px-3 py-1.5 rounded-full text-xs font-bold"><Icon name="lock" className="mr-1" />Locked — No Edits</div>
            <h1 className="text-2xl font-extrabold mt-3" style={{color:"#0B192C"}}>Registration Locked &amp; Sealed</h1>
            <p className="text-sm text-gray-500">Reg ID <strong style={{color:"#0B192C"}}>{locked.regId}</strong> · {locked.submittedAt?new Date(locked.submittedAt).toLocaleString("en-GB"):""}</p>
            <div className="mt-4 text-left border rounded-xl overflow-hidden divide-y text-sm">
              {[
                ["Student",[d.surname,d.firstName].filter(Boolean).join(" ")||"—"],
                ["Course",d.course||locked.track||"—"],
                ["Phone (11-digit)",d.phone||"—"],
                ["Parent",d.parentName||"—"],
                ["Code",locked.unlockCode||"—"],
              ].map(([k,v])=>(
                <div key={String(k)} className="flex justify-between gap-4 px-4 py-2.5 bg-white"><span className="text-xs uppercase tracking-widest text-gray-500">{String(k)}</span><span className="font-semibold text-gray-900 text-right max-w-[60%] break-words">{String(v)}</span></div>
              ))}
            </div>
            {locked.driveUrl
              ? <a href={locked.driveUrl} target="_blank" rel="noopener" className="mt-4 block text-center font-bold text-primary underline">Open saved copy on Drive →</a>
              : <p className="text-xs text-gray-500 mt-3">Saved to Drive (link appears after script is connected).</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <button onClick={directPdfDownload} className="bg-primary text-white font-bold rounded-xl py-3"><Icon name="download" className="mr-1" />Download PDF (2-page A4)</button>
              <button onClick={()=>{
                const text=`Lighthouse — Registration Locked 🔒%0AReg ID: ${encodeURIComponent(locked.regId)}%0AName: ${encodeURIComponent([d.surname,d.firstName].filter(Boolean).join(" "))}%0ADrive: ${encodeURIComponent(locked.driveUrl||"pending")}`;
                const url=`https://wa.me/?text=${text}`; if(navigator.share) navigator.share({title:`Lighthouse ${locked.regId}`,text:decodeURIComponent(text.replace(/%0A/g,"\n"))}).catch(()=>window.open(url,"_blank")); else window.open(url,"_blank");
              }} className="bg-green-600 text-white font-bold rounded-xl py-3">Share on WhatsApp</button>
            </div>
            {showPdfHint&&<p className="text-xs text-green-600 mt-2">Opening official 2-page PDF — choose “Save as PDF” in the print dialog.</p>}
          </div>
        </div>
      </main>
      <Footer />
    </>);
  }

  return (
    <>
      <Header />
      {closed.maintenance && (
        <div style={{ background: "#d97706", color: "#0B192C", textAlign: "center", padding: "14px 16px", fontWeight: 700, fontSize: "0.95rem" }}>
          <Icon name="powerOff" className="mr-1" />{closed.maintenance}
        </div>
      )}
      {!closed.maintenance && closed.registrationClosed && (
        <div style={{ background: "#dc2626", color: "#fff", textAlign: "center", padding: "14px 16px", fontWeight: 700, fontSize: "0.95rem" }}>
          <Icon name="clipboard" className="mr-1" />Registration is currently closed. Please contact the academy when it reopens.
        </div>
      )}
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-12 text-center">
          <div className="max-w-7xl mx-auto px-4">
            <h1 className="text-4xl font-bold">Register Now</h1>
            <p className="text-lg text-gray-200 mt-2 max-w-3xl mx-auto">Enter your 18-digit unlock code — the full 7-step form opens automatically. Save &amp; Submit saves directly to Drive + official PDF.</p>
          </div>
        </section>
        <section className="py-10 bg-white">
          <div className="max-w-3xl mx-auto px-4">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6">
              <h3 className="font-bold text-amber-800">Important Notice</h3>
              <p className="text-amber-700 text-sm mt-1">Classes begin <strong>Saturday, 5th September 2026</strong>. Registration fee separate from Basic {fmt(15000)} · Master {fmt(20000)} · Professional {fmt(30000)}. Payment secures your spot — you’ll receive an 18-digit code from admin.</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6">
              <div className="flex gap-3">
                <span className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center font-bold shrink-0">1</span>
                <div className="flex-1">
                  <h3 className="font-bold text-gray-900">Choose Your Track</h3>
                  <div className="grid gap-3 sm:grid-cols-3 mt-3">
                    {(Object.keys(TRACKS) as Track[]).map(k=>(
                      <button key={k} type="button" onClick={()=>setTrack(k)} className={`text-left p-4 rounded-xl border-2 ${track===k?"border-primary bg-primary/5 ring-2 ring-primary/30":"border-gray-200 bg-gray-50"}`}>
                        <div className="font-bold text-gray-900">{TRACKS[k].label}</div>
                        <div className={`text-xl font-bold my-1 ${track===k?"text-primary":"text-green-600"}`}>{fmt(TRACKS[k].fee)}</div>
                        <div className="text-xs text-gray-500">{TRACKS[k].duration} — {TRACKS[k].description}</div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 bg-gray-50 border rounded-xl p-3 text-sm">Selected: <strong>{sel.label}</strong> — tuition <strong>{fmt(sel.fee)}</strong>. Reg fee separate.</div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6">
              <div className="flex gap-3">
                <span className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center font-bold shrink-0">2</span>
                <div className="flex-1">
                  <h3 className="font-bold text-gray-900">Enter Unlock Code to Open Form</h3>
                  <p className="text-sm text-gray-600 mt-1">Pay to OPay <strong>8162079136</strong> (Henry Daniel Elected) → send receipt to admin → receive <strong>18-digit code</strong> (single-use, 24h expiry). Super <code>999…</code> bypasses for admin.</p>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700">18-Digit Unlock Code *</label>
                    <div className="mt-1 flex gap-2">
                      <input value={unlockCode} onChange={e=>setUnlockCode(e.target.value.replace(/\D/g,"").slice(0,18))} inputMode="numeric" maxLength={18} pattern="\d{18}" placeholder="e.g. 482910573641829034" className="flex-1 px-4 py-2.5 border rounded-lg bg-white border-gray-300 focus:ring-2 focus:ring-primary font-mono tracking-widest" />
                      <button type="button" onClick={verifyCode} disabled={verifying} className="px-5 py-2.5 bg-primary text-white rounded-lg font-semibold disabled:opacity-50 whitespace-nowrap">{verifying?"Verifying…":payVerified?"✓ Unlocked":"Verify & Unlock →"}</button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{unlockCode.length}/18 digits — strictly numeric, exactly 18.</p>
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700">Payment Receipt (optional, for audit)</label>
                    <input type="file" accept="image/*,application/pdf" onChange={e=>setReceipt(e.target.files?.[0]||null)} className="mt-1 w-full text-sm file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-primary file:text-white border rounded-lg p-1.5 bg-white" />
                    {receipt&&<span className="text-xs text-green-600">✓ {receipt.name} — {(receipt.size/1024).toFixed(0)} KB</span>}
                    <p className="text-xs text-gray-500 mt-1">No amount field — just code + optional receipt saved to your Drive folder.</p>
                  </div>
                  {payMsg&&<p className={`mt-3 text-sm ${payVerified?"text-green-600 bg-green-50 border-green-200":"text-amber-700 bg-amber-50 border-amber-200"} border rounded-xl px-3 py-2`}>{payMsg}</p>}
                  {!STUDENT_SCRIPT_URL&&<p className="text-xs text-gray-500 mt-2">Demo: set NEXT_PUBLIC_STUDENT_SCRIPT_URL to verify codes (CreatedAt+24h, single-use, super 999…).</p>}
                </div>
              </div>
            </div>

            {!payVerified ? (
              <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center">
                <p className="font-bold text-gray-600"><Icon name="lock" className="mr-1" />Registration form locked</p>
                <p className="text-sm text-gray-500 mt-1">Enter your 18-digit code and Verify above — 7-step form opens here automatically.</p>
              </div>
            ) : (
              <div ref={regRef} className="rounded-2xl border border-amber-200 bg-white shadow-xl overflow-hidden">
                <div className="h-1.5 bg-primary" style={{background:"#0B192C"}} />
                <div className="p-6">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex gap-2">{[1,2,3,4,5,6].map(i=>(
                      <span key={i} className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${i<cur?"bg-amber-400 border-amber-400 text-primary":i===cur?"border-primary text-primary bg-white":"border-gray-300 text-gray-500 bg-white"}`}>{i}</span>
                    ))}</div>
                    <span className="text-xs font-bold text-gray-500">{cur<=6?`Step ${cur} of 6`:"Review & Submit"}</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full mb-6 overflow-hidden"><div className="h-full bg-primary" style={{width:`${(cur/7)*100}%`,background:"#0B192C"}} /></div>

                  {cur===1&&<div><h3 className="font-bold text-gray-900">Student Details</h3><div className="grid gap-4 sm:grid-cols-2 mt-4">
                    <label className="text-sm font-medium text-gray-700">Surname *<input value={f.surname} onChange={e=>setF({...f,surname:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                    <label className="text-sm font-medium text-gray-700">First Name *<input value={f.firstName} onChange={e=>setF({...f,firstName:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                    <label className="text-sm font-medium text-gray-700">Middle Name<input value={f.middleName} onChange={e=>setF({...f,middleName:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                    <label className="text-sm font-medium text-gray-700">Age *<input type="number" value={f.age} onChange={e=>setF({...f,age:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                    <div className="text-sm font-medium text-gray-700">Gender *<div className="mt-1 flex gap-2"><label className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.gender==="Male"?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.gender==="Male"} onChange={()=>setF({...f,gender:"Male"})}/> Male</label><label className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.gender==="Female"?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.gender==="Female"} onChange={()=>setF({...f,gender:"Female"})}/> Female</label></div></div>
                  </div></div>}

                  {cur===2&&<div><h3 className="font-bold text-gray-900">Program</h3>
                    <div className="text-sm font-medium text-gray-700 mt-4">Beginner? — are you a complete beginner? *<div className="mt-1 flex gap-2"><label className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.beginner==="Yes"?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.beginner==="Yes"} onChange={()=>setF({...f,beginner:"Yes"})}/> Yes</label><label className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.beginner==="No"?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.beginner==="No"} onChange={()=>setF({...f,beginner:"No"})}/> No</label></div></div>
                    <div className="text-sm font-medium text-gray-700 mt-4">Course / Track *<div className="mt-1 grid gap-2">
                      <label className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.course.includes("Basic")?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.course.includes("Basic")} onChange={()=>setF({...f,course:"Basic Class - I know very little/nothing"})} /> <b>Basic</b> — I know very little/nothing</label>
                      <label className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.course.includes("Master")?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.course.includes("Master")} onChange={()=>setF({...f,course:"Master Class - I have a solid understanding"})} /> <b>Master</b> — solid understanding</label>
                      <label className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.course.includes("Professional")?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.course.includes("Professional")} onChange={()=>setF({...f,course:"Professional - I am very comfortable with software"})} /> <b>Professional</b> — very comfortable</label>
                    </div></div>
                  </div>}

                  {cur===3&&<div><h3 className="font-bold text-gray-900">Contact</h3><div className="grid gap-4 mt-4">
                    <label className="text-sm font-medium text-gray-700">Student / Parent Phone * — exactly 11 digits<input value={f.phone} onChange={e=>{ const v=e.target.value.replace(/\D/g,"").slice(0,11); setF({...f,phone:v}); if(v && !/^\d{11}$/.test(v)) setPhoneErr("Must be exactly 11 digits numeric."); else setPhoneErr(null); }} inputMode="numeric" maxLength={11} pattern="\d{11}" placeholder="08012345678" className={`mt-1 w-full px-3 py-2.5 border rounded-lg bg-white ${phoneErr?"border-red-500":"border-gray-300"}`} /></label>
                    {phoneErr&&<p className="text-xs text-red-600 -mt-2">{phoneErr}</p>}
                    <label className="text-sm font-medium text-gray-700">Parent / Guardian Name *<input value={f.parentName} onChange={e=>setF({...f,parentName:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                  </div></div>}

                  {cur===4&&<div><h3 className="font-bold text-gray-900">Expectations &amp; Access</h3>
                    <div className="text-sm font-medium text-gray-700 mt-4">Laptop / computer outside premises? *<div className="mt-1 flex gap-2"><label className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.laptop==="Yes"?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.laptop==="Yes"} onChange={()=>setF({...f,laptop:"Yes"})}/> Yes</label><label className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.laptop==="No"?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.laptop==="No"} onChange={()=>setF({...f,laptop:"No"})}/> No</label></div></div>
                    <label className="block text-sm font-medium text-gray-700 mt-4">Why joining &amp; expectation? (optional)<textarea value={f.expectations} onChange={e=>setF({...f,expectations:e.target.value})} rows={4} placeholder="Tell us..." className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                  </div>}

                  {cur===5&&<div><h3 className="font-bold text-gray-900">How did you hear about us?</h3><div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4">
                    {["Facebook","WhatsApp","Instagram","Friend/Family","Website"].map(o=>(
                      <label key={o} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer ${f.referral===o?"border-amber-400 bg-amber-50":"border-gray-300 bg-white"}`}><input type="radio" checked={f.referral===o} onChange={()=>setF({...f,referral:o})}/> {o}</label>
                    ))}
                  </div></div>}

                  {cur===6&&<div><h3 className="font-bold text-gray-900">Rules, Declaration &amp; Signature</h3>
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm max-h-52 overflow-auto">
                      <p className="font-bold text-center text-xs mb-2">RULES &amp; REGULATIONS</p>
                      <ol className="list-decimal ml-5 space-y-1.5"><li><b>Congratulations on your induction.</b></li><li><b>Female:</b> No trousers/short skirts, no jewelry, hair fully covered.</li><li><b>Male:</b> No inappropriate dressing; hair well trimmed.</li><li><b>Assignments:</b> Submit at instructor’s time.</li><li><b>Attendance:</b> Part of CA; required for graduation.</li><li><b>Financial:</b> Fees payable regardless of attendance.</li></ol>
                    </div>
                    <label className="block text-sm font-medium text-gray-700 mt-4">Type the keyword to confirm you read the rules *<input value={kw} onChange={e=>setKw(e.target.value)} placeholder='Type "lighthouse"' className={`mt-1 w-full px-3 py-2.5 border rounded-lg bg-white ${kw&&kw.trim().toLowerCase()===KEYWORD?"border-green-500 ring-2 ring-green-100":kw?"border-red-400":"border-gray-300"}`} /><span className={`text-xs mt-1 block ${kw.trim().toLowerCase()===KEYWORD?"text-green-600":kw?"text-red-600":"text-gray-500"}`}>{kw? (kw.trim().toLowerCase()===KEYWORD?"✓ Keyword confirmed.":'Keyword does not match — type "lighthouse".'):" "}</span></label>
                    <label className="flex items-start gap-2 mt-2 p-3 rounded-xl border cursor-pointer" style={{borderColor: decl?"#f59e0b":"#e5e7eb", background: decl?"#FFFBEB":"#fff"}}><input type="checkbox" checked={decl} onChange={e=>setDecl(e.target.checked)} className="mt-1" /><span className="text-sm">I have read, understood, and agreed to abide by the rules of <b>Lighthouse Intel Academy</b>.</span></label>
                    <div className="grid gap-4 sm:grid-cols-2 mt-4">
                      <label className="text-sm font-medium text-gray-700">Student Full Name *<input value={f.studentSig} onChange={e=>setF({...f,studentSig:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                      <label className="text-sm font-medium text-gray-700">Parent / Guardian Full Name *<input value={f.parentSig} onChange={e=>setF({...f,parentSig:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                      <label className="text-sm font-medium text-gray-700">Date<input type="date" value={f.sigDate} onChange={e=>setF({...f,sigDate:e.target.value})} className="mt-1 w-full px-3 py-2.5 border rounded-lg bg-white border-gray-300" /></label>
                    </div>
                  </div>}

                  {cur===7&&<div><h3 className="font-bold text-gray-900">Review &amp; Submit</h3><p className="text-sm text-gray-500 mt-1">After submit your record is <b className="text-gray-900">locked</b>, auto-saved to Drive + official PDF.</p>
                    <div className="mt-4 rounded-xl border divide-y overflow-hidden text-sm">
                      {[
                        ["Surname",f.surname],["First Name",f.firstName],["Middle",f.middleName||"—"],["Age",f.age],["Gender",f.gender],["Beginner",f.beginner],["Course",f.course],["Phone (11-digit)",f.phone],["Parent",f.parentName],["Laptop",f.laptop],["Expectation",f.expectations||"—"],["Heard via",f.referral],["Student Sig",f.studentSig],["Parent Sig",f.parentSig],["Date",f.sigDate],["Track",TRACKS[track].label],["Code",unlockCode],
                      ].map(([k,v])=>(
                        <div key={String(k)} className="flex justify-between gap-4 px-4 py-2.5 bg-white"><span className="text-xs uppercase tracking-widest text-gray-500">{String(k)}</span><span className="font-medium text-gray-900 text-right max-w-[60%] break-words">{String(v)}</span></div>
                      ))}
                    </div>
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex gap-2 items-start mt-4 text-sm text-amber-900"><Icon name="lock" className="mt-0.5" /><b>Locked after Save &amp; Submit.</b> No edits/deletes. PDF opens automatically.</div>
                    <button type="button" disabled={submitting} onClick={submit} className="mt-4 w-full bg-primary text-white font-extrabold rounded-xl py-3.5 disabled:opacity-50">{submitting?"Saving to Drive…":"Save & Submit — Lock & Save to Drive + PDF"}</button>
                    <p className="text-xs text-gray-500 text-center mt-2">Creates Drive file in <b>Lighthouse Student Registrations</b> + official 2-page PDF.</p>
                  </div>}

                  <div className="flex justify-between mt-6">
                    <button type="button" onClick={()=>setCur(c=>Math.max(1,c-1))} className={`px-5 py-2.5 rounded-xl border font-semibold ${cur===1?"invisible":"border-gray-300 bg-white text-gray-700"}`}>← Back</button>
                    {cur<7 && <button type="button" onClick={()=>{ if(!validStep(cur)){ setPayMsg(`Please complete Step ${cur} (required fields / 11-digit phone / keyword).`); return; } setPayMsg(null); setCur(c=>Math.min(7,c+1)); }} className="bg-primary text-white px-6 py-2.5 rounded-xl font-semibold"> {cur===6?"Review →":"Next →"}</button>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}