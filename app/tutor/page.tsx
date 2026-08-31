"use client";
import { useEffect } from "react";
export default function TutorRedirect(){
  useEffect(()=>{ window.location.href="https://drive.google.com/drive/folders/1LnfiyKLC-vF0r18NYKVZdfyzeFvxSrTm"; },[]);
  return (<main style={{maxWidth:720,margin:"0 auto",padding:"3rem 14px",textAlign:"center"}}><h1 style={{fontSize:"1.4rem",fontWeight:800,color:"#0B192C"}}>Redirecting to Drive…</h1><p style={{marginTop:8}}><a href="https://drive.google.com/drive/folders/1LnfiyKLC-vF0r18NYKVZdfyzeFvxSrTm" style={{color:"#0B192C",fontWeight:700}}>Click here if not redirected</a></p></main>);
}
