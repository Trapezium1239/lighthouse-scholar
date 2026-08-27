"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

type Track = "Basic" | "Master" | "Professional";

const TRACKS: Record<
  Track,
  { label: string; fee: number; duration: string; description: string }
> = {
  Basic: {
    label: "Basic Class",
    fee: 15000,
    duration: "12 Weeks",
    description: "Computer Fundamentals, Typing, MS Office, File Management",
  },
  Master: {
    label: "Master Class",
    fee: 20000,
    duration: "12 Weeks",
    description: "Graphic Design, Video Editing, AI Tools, Prompt Engineering",
  },
  Professional: {
    label: "Professional Class",
    fee: 30000,
    duration: "12 Weeks",
    description: "Web Dev, Video Pro, Research Methods, SPSS, Advanced Excel",
  },
};

const REGISTRATION_FEE = 2500;
const WHATSAPP_NUMBER = "2348162079136";

function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function RegisterPage() {
  const [copied, setCopied] = useState(false);
  const [track, setTrack] = useState<Track>("Basic");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [batch, setBatch] = useState<"Morning" | "Afternoon">("Morning");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string; receipt?: string }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selected = TRACKS[track];

  const whatsappMessage = useMemo(() => {
    const lines: string[] = [
      "Hello Lighthouse Intel Academy!",
      "I would like to complete my registration.",
      "",
      `Name: ${name.trim() || "[Your Name]"}`,
      `Track: ${selected.label} (${formatNaira(selected.fee)})`,
      `Batch: ${batch}`,
    ];
    if (email.trim()) lines.push(`Email: ${email.trim()}`);
    if (phone.trim()) lines.push(`Phone: ${phone.trim()}`);
    return lines.join("\n");
  }, [name, selected, batch, email, phone]);

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Please enter your full name.";
    if (!email.trim()) next.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Please enter a valid email address.";
    if (!phone.trim()) next.phone = "Please enter your phone number.";
    else if (!/^\+?\d{7,15}$/.test(phone.trim().replace(/[\s-]/g, ""))) next.phone = "Please enter a valid phone number.";
    if (!receipt) next.receipt = "Please attach your payment receipt.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText("8162079136 | OPay | Henry Daniel Elected");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReceiptFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      setErrors((prev) => ({ ...prev, receipt: "Please upload an image (PNG/JPG) or PDF receipt." }));
      return;
    }
    setErrors((prev) => ({ ...prev, receipt: undefined }));
    setReceiptName(file.name);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setReceipt(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setReceipt(null);
      setReceiptName(`${file.name} (PDF attached)`);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleReceiptFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const text = encodeURIComponent(`${whatsappMessage}\n\nI have attached my payment receipt for verification.`);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Register Now</h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              Secure your seat at Lighthouse Intel Academy. Fill in your details below to complete your registration in seconds.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-10">
              <h3 className="text-lg font-bold text-amber-800 mb-2">Important Notice</h3>
              <p className="text-amber-700">
                Classes begin <strong>Saturday, 5th September 2026</strong>. Register early to reserve your spot —
                only payment guarantees your seat!
              </p>
              <p className="text-amber-700 mt-3">
                <strong>Note:</strong> The <strong>registration fee</strong> (₦2,500) is separate from your <strong>course fee</strong> (Basic ₦15,000 / Master ₦20,000 / Professional ₦30,000). Payment secures your registration.
              </p>
              <p className="text-amber-700 mt-3">
                Follow us on WhatsApp for updates:&nbsp;
                <a
                  href="https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline text-green-700 hover:text-green-800"
                >
                  Lighthouse Intel Academy Channel
                </a>
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-8">
              {/* Step 1: Track + fee */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">1</div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Choose Your Track</h3>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {(Object.keys(TRACKS) as Track[]).map((key) => (
                      <button
                        type="button"
                        key={key}
                        onClick={() => setTrack(key)}
                        aria-pressed={track === key}
                        className={`text-left p-4 rounded-xl border-2 transition-colors ${
                          track === key
                            ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                            : "border-gray-200 bg-gray-50 hover:border-primary/50"
                        }`}
                      >
                        <h4 className="font-bold text-gray-900">{TRACKS[key].label}</h4>
                        <p className={`text-2xl font-bold my-2 ${track === key ? "text-primary" : "text-green-600"}`}>
                          {formatNaira(TRACKS[key].fee)}
                        </p>
                        <p className="text-sm text-gray-600">{TRACKS[key].duration}</p>
                        <p className="text-xs text-gray-500 mt-1">{TRACKS[key].description}</p>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
                    Selected: <strong>{selected.label}</strong> — tuition <strong>{formatNaira(selected.fee)}</strong>.
                    A one-time registration fee of <strong>{formatNaira(REGISTRATION_FEE)}</strong> + <strong>{selected.duration}</strong> batch cap applies.
                  </div>
                </div>
              </div>

              {/* Step 2: Student details */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">2</div>
                <div className="flex-1 space-y-4">
                  <h3 className="text-lg font-bold text-gray-900">Your Details</h3>
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => { setName(e.target.value); if (errors.name) setErrors((p) => ({ ...p, name: undefined })); }}
                      placeholder="Enter your full name"
                      className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 ${
                        errors.name ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-primary"
                      }`}
                      aria-invalid={!!errors.name}
                    />
                    {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors((p) => ({ ...p, email: undefined })); }}
                        placeholder="you@example.com"
                        className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 ${
                          errors.email ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-primary"
                        }`}
                        aria-invalid={!!errors.email}
                      />
                      {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
                    </div>
                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">Phone / WhatsApp Number *</label>
                      <input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => { setPhone(e.target.value); if (errors.phone) setErrors((p) => ({ ...p, phone: undefined })); }}
                        placeholder="+234 812 345 6789"
                        className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 ${
                          errors.phone ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-primary"
                        }`}
                        aria-invalid={!!errors.phone}
                      />
                      {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Batch</label>
                    <div className="grid grid-cols-2 gap-3">
                      {(["Morning", "Afternoon"] as const).map((b) => (
                        <button
                          type="button"
                          key={b}
                          onClick={() => setBatch(b)}
                          aria-pressed={batch === b}
                          className={`px-4 py-2.5 rounded-lg border-2 text-sm font-medium transition-colors ${
                            batch === b ? "border-primary bg-primary/5 text-primary" : "border-gray-300 bg-white text-gray-700 hover:border-primary/50"
                          }`}
                        >
                          {b} Batch
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 3: Pay + Receipt */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">3</div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Pay the Registration Fee</h3>
                  <p className="text-gray-600 mb-4">Pay <strong>{formatNaira(REGISTRATION_FEE)}</strong> registration fee to the account below:</p>
                  <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6">
                    <p className="text-sm text-gray-500 mb-1">Bank</p>
                    <p className="font-bold text-gray-900 text-lg">OPay</p>
                    <p className="text-sm text-gray-500 mt-3 mb-1">Account Number</p>
                    <p className="font-mono font-bold text-gray-900 text-xl">8162079136</p>
                    <p className="text-sm text-gray-500 mt-3 mb-1">Account Name</p>
                    <p className="font-bold text-gray-900">Henry Daniel Elected</p>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="mt-4 w-full bg-primary text-white py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                    >
                      {copied ? "Copied!" : "Copy Account Details"}
                    </button>
                  </div>

                  <p className="text-sm font-medium text-gray-700 mb-2">Attach Your Payment Receipt *</p>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
                    className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                      dragActive ? "border-primary bg-primary/5" : receipt ? "border-green-400 bg-green-50" : errors.receipt ? "border-red-400 bg-red-50" : "border-gray-300 bg-gray-50 hover:border-primary"
                    }`}
                  >
                    {receipt ? (
                      <div className="mx-auto max-w-xs">
                        <img src={receipt} alt="Payment receipt preview" className="w-full h-40 object-cover rounded-lg border border-gray-200" />
                        <p className="mt-3 text-sm font-medium text-green-700">✓ Receipt attached — {receiptName}</p>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setReceipt(null); setReceiptName(""); }}
                          className="mt-2 text-xs text-red-600 hover:underline"
                        >
                          Remove receipt
                        </button>
                      </div>
                    ) : (
                      <>
                        <svg className="w-10 h-10 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        <p className="text-gray-600">Drag &amp; drop your receipt here, or <span className="text-primary font-medium">click to browse</span></p>
                        <p className="text-xs text-gray-400 mt-1">PNG, JPG, or PDF</p>
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => { handleReceiptFile(e.target.files?.[0]); e.target.value = ""; }}
                    />
                  </div>
                  {errors.receipt && <p className="mt-1 text-sm text-red-600">{errors.receipt}</p>}

                  <div className="mt-4 bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-600">
                    <p className="font-semibold text-gray-900 mb-1">Your registration summary</p>
                    <p>Track: <strong>{selected.label}</strong> · Tuition {formatNaira(selected.fee)}</p>
                    <p>Registration Fee: {formatNaira(REGISTRATION_FEE)} (paid now)</p>
                    <p>Batch: {batch}</p>
                  </div>

                  <button
                    type="submit"
                    className="mt-6 w-full inline-flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.182.288-.448.396-.739.099-.297.099-.574-.058-.834-.149-.247-.394-.59-.728-.895-.333-.305-.688-.628-.94-.965-.25-.336-.47-.537-.67-.74-.199-.2-.401-.42-.607-.642-.206-.22-.418-.44-.63-.652-.21-.213-.422-.42-.636-.626-.214-.205-.425-.407-.637-.61-.212-.203-.423-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607l-.003-.003c-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444z"/>
                    </svg>
                    Send Registration &amp; Receipt via WhatsApp
                  </button>
                  <p className="mt-2 text-xs text-gray-400 text-center">
                    This opens a pre-filled WhatsApp message with your details. Follow up by sending your receipt photo in the chat.
                  </p>
                </div>
              </div>

              {/* Step 4: Confirmation */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">4</div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Get Confirmed</h3>
                  <p className="text-gray-600">
                    Once your payment is verified, you&apos;ll receive a confirmation message with your batch details (Morning or Afternoon) and everything you need to start.
                  </p>
                </div>
              </div>

              <div className="pt-4 text-center text-sm text-gray-500">
                Prefer to do it manually?{" "}
                <Link href="/contact/" className="text-primary hover:underline">Contact us directly</Link> instead.
              </div>
            </form>
          </div>
        </section>

        <section className="py-16 bg-gray-50">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Have Questions?</h2>
            <p className="text-gray-600 mb-6">Contact us directly and we&apos;ll be happy to help.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="tel:+2348162079136"
                className="inline-flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors"
              >
                Call: +234 816 207 9136
              </a>
              <a
                href="mailto:lighthouseintelacademy@gmail.com"
                className="inline-flex items-center justify-center gap-2 bg-white text-primary border-2 border-primary px-6 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                Email Us
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
