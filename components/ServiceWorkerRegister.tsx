"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") return;

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        await reg.update();
      } catch (err) {
        // Service worker registration failed - non-fatal, continue without offline support.
        if (process.env.NODE_ENV === "development") console.warn("SW registration failed", err);
      }
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register);
    }
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
