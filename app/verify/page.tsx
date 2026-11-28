"use client";

import { useState, useEffect, useRef } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useRouter } from "next/navigation";

export default function VerifyPage() {
  const [certId, setCertId] = useState("");
  const [result, setResult] = useState<{ found: boolean; data?: Record<string, string> } | null>(null);
  const [loading, setLoading] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const router = useRouter();

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certId.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`/api/verify?certId=${encodeURIComponent(certId.trim())}`);
      const data = await res.json();
      setResult(data);

      // Generate shareable link when certificate is found
      if (data.found && data.data) {
        const base = router.pathname.split("/").slice(0, -1).join("/") || "/";
        const share = `${base}/verify?certId=${certId.trim()}`;
        setShareLink(share);
      }
    } catch (err) {
      console.error("VerifyPage failed", err);
      setResult({ found: false });
    } finally {
      setLoading(false);
    }
  };

  // Generate QR code on mount if shareLink exists
  useEffect(() => {
    if (shareLink) {
      generateQRCode(shareLink);
    }
  }, [shareLink]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Verify Certificate</h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              Enter a certificate ID to verify its authenticity and view graduate details.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
            <form onSubmit={handleVerify} className="bg-gray-50 p-8 rounded-2xl border border-gray-200">
              <label htmlFor="certId" className="block text-sm font-medium text-gray-700 mb-2">
                Certificate ID
              </label>
              <input
                id="certId"
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="e.g. LIA-2026-00123"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-lg"
                required
              />
              <button
                type="submit"
                disabled={loading || !certId.trim()}
                className="w-full mt-4 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Verify Certificate"}
              </button>
            </form>

            {shareLink && (
              <div className="mt-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-slate-500">Share Verification</span>
                    <a
                      href={shareLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline text-primary hover:text-primary/90"
                      title="Copy verification link"
                    >
                      Copy Link
                    </a>
                  </div>
                  <div>
                    <span className="text-sm text-slate-500">QR Code</span>
                    <div
                      ref={qrRef}
                      className="relative inline-block"
                      style={{
                        width: 120,
                        height: 120,
                        background: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                      }}
                    >
                      <canvas
                        ref={qrRef.current}
                        width={120}
                        height={120}
                        style={{ display: "block" }}
                        aria-label="QR code for certificate verification"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {result && (
              <div className={`mt-8 p-6 rounded-2xl border ${result.found ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
                {result.found && result.data ? (
                  <>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-bold text-green-800">Certificate Verified</h3>
                    </div>
                    <div className="space-y-3">
                      {Object.entries(result.data).filter(([key]) => key !== "file").map(([key, value]) => (
                        <div key={key} className="flex justify-between border-b border-green-100 pb-2">
                          <span className="text-gray-600 capitalize">{key.replace(/([A-Z])/g, " $1")}</span>
                          <span className="font-medium text-gray-900">{value}</span>
                        </div>
                      ))}
                    </div>
                    {result.data.file && (
                      <a
                        href={result.data.file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex items-center justify-center gap-2 w-full bg-green-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        View Certificate
                      </a>
                    )}
                  </>
                ) : (
                  <div className="text-center py-4">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-red-800 mb-2">Certificate Not Found</h3>
                    <p className="text-red-600">
                      No certificate matches the ID you entered. Please check and try again.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="py-16 bg-gray-50 text-center">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Need Help?</h2>
            <p className="text-gray-600 mb-6">
              If you believe your certificate should be verified, contact us directly.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="mailto:lighthouseintelacademy@gmail.com"
                className="inline-flex items-center justify-center gap-2 bg-white text-primary border-2 border-primary px-6 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                Email Support
              </a>
              <a
                href="https://wa.me/2348162079136"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                WhatsApp Support
              </a>
              <a
                href="https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-green-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors"
              >
                Follow Our Channel
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
