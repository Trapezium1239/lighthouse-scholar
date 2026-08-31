"use client";
import { useEffect, useState, useCallback, useRef } from "react";

type AlertData = { active: boolean; message?: string; createdAt?: string; expiresAt?: string; remainingMs?: number };

export default function AlertOverlay(){
  const [alert, setAlert] = useState<AlertData | null>(null);
  const [visible, setVisible] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchAlert = useCallback(async ()=>{
    try{
      const res = await fetch("/api/alert", { cache: "no-store" });
      const data = await res.json() as AlertData;
      if(data.active && data.message){
        setAlert(data);
        setVisible(true);
        // auto-hide after 8s but will reappear in 5s
        if(timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(()=> setVisible(false), 8000);
      } else {
        setAlert(null);
        setVisible(false);
      }
    }catch{}
  },[]);

  useEffect(()=>{
    fetchAlert();
    // poll every 30s for new/expired alert
    const poll = setInterval(fetchAlert, 30000);
    return ()=> clearInterval(poll);
  },[fetchAlert]);

  useEffect(()=>{
    if(!alert?.active) return;
    // HARD TO IGNORE: reappear every 5 seconds you are on site
    if(intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(()=>{
      setVisible(true);
      if(timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(()=> setVisible(false), 8000);
      // subtle vibration if supported
      try{ (navigator as any).vibrate?.([200,100,200]); }catch{}
    }, 5000);
    return ()=>{
      if(intervalRef.current) clearInterval(intervalRef.current);
      if(timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  },[alert]);

  if(!alert?.active || !visible) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-pulse" style={{animationDuration:"1.5s"}}>
      <div className="relative bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border-4 border-red-500" style={{boxShadow:"0 0 0 8px rgba(239,68,68,0.3), 0 25px 50px rgba(0,0,0,0.5)"}}>
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-1 rounded-full text-xs font-black tracking-widest flex items-center gap-2">
          <span className="w-2 h-2 bg-white rounded-full animate-ping"></span>
          URGENT ALERT — DO NOT IGNORE
        </div>
        <div className="text-center mt-3">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3 text-3xl">⚠️</div>
          <p className="text-gray-900 font-bold text-lg leading-snug whitespace-pre-wrap">{alert.message}</p>
          <p className="text-xs text-gray-400 mt-3">Posted {alert.createdAt ? new Date(alert.createdAt).toLocaleString() : ""} • Expires {alert.expiresAt ? new Date(alert.expiresAt).toLocaleString() : ""} • Reappears every 5s for 24h</p>
          <button
            onClick={()=> setVisible(false)}
            className="mt-4 w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700"
          >
            I Understand — Dismiss (will reappear in 5s)
          </button>
          <p className="text-xs text-gray-400 mt-2">This alert is shown on every page. Super admin can remove it via /admin/alerts.</p>
        </div>
      </div>
    </div>
  );
}
