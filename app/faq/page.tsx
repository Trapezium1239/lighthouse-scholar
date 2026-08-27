"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useState } from "react";

const faqs = [
  {
    q: "What is the registration fee?",
    a: "The registration fee is ₦2,500. This is a one-time fee that secures your spot in the programme.",
  },
  {
    q: "When do classes start?",
    a: "Classes start Saturday, 5th September 2026. Register early to secure your preferred batch (Morning or Afternoon).",
  },
  {
    q: "What are the available programmes?",
    a: "We offer three tracks: Basic Class (12 weeks, ₦15,000), Master Class (12 weeks, ₦20,000), and Professional Class (12 weeks, ₦30,000).",
  },
  {
    q: "Do I need any prior experience?",
    a: "No! Our Basic Class is designed for complete beginners. Each track is tailored to different experience levels.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept bank transfers and OPay payments. Account details: 8162079136 (OPay), Name: Henry Daniel Elected. Payment secures your registration. Note the course fee is separate from the ₦2,500 registration fee.",
  },
  {
    q: "Are there installment payment plans?",
    a: "Yes! We offer flexible payment plans. Ask about instalment options when you register.",
  },
  {
    q: "Where are you located?",
    a: "Behind Danax, Adamasingba, Mokola, Ibadan, Oyo State, Nigeria.",
  },
  {
    q: "How do I contact you?",
    a: "Call us at +234 816 207 9136, email lighthouseintelacademy@gmail.com, or chat with us on WhatsApp. Follow our WhatsApp Channel for updates: https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j. You can also find us on Facebook (lighthouseintelacademy) and Instagram (@lighthouse_intel_academy).",
  },
];

export default function FAQPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Frequently Asked Questions</h1>
          <p className="text-gray-600 mb-8">Everything you need to know about Lighthouse Intel Academy.</p>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenIdx(openIdx === i ? null : i)}
                  className="w-full text-left px-6 py-4 flex items-center justify-between font-medium text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  {faq.q}
                  <span className={`transition-transform ${openIdx === i ? "rotate-180" : ""}`}>▾</span>
                </button>
                {openIdx === i && (
                  <div className="px-6 pb-4 text-gray-600">{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
