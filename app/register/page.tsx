"use client";

import { useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function RegisterPage() {
  const [copied, setCopied] = useState(false);

  const handleCopyAccount = () => {
    navigator.clipboard.writeText("8125472584 | OPay | Lighthouse Intel Academy");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Register Now</h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              Secure your seat at Lighthouse Intel Academy. Follow the steps below to complete your registration.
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
            </div>

            <h2 className="text-2xl font-bold text-gray-900 mb-8">Step-by-Step Registration</h2>

            <div className="space-y-8">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">1</div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Choose Your Track</h3>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                      <h4 className="font-bold text-gray-900">Basic Class</h4>
                      <p className="text-2xl font-bold text-green-600 my-2">₦15,000</p>
                      <p className="text-sm text-gray-600">8 Weeks — Computer Fundamentals, Typing, MS Office, File Management</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                      <h4 className="font-bold text-gray-900">Master Class</h4>
                      <p className="text-2xl font-bold text-green-600 my-2">₦20,000</p>
                      <p className="text-sm text-gray-600">12 Weeks — Graphic Design, Video Editing, AI Tools, Prompt Engineering</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                      <h4 className="font-bold text-gray-900">Professional Class</h4>
                      <p className="text-2xl font-bold text-green-600 my-2">₦30,000</p>
                      <p className="text-sm text-gray-600">16 Weeks — Web Dev, Video Pro, Research Methods, SPSS, Advanced Excel</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">2</div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Pay the Registration Fee</h3>
                  <p className="text-gray-600 mb-4">Pay <strong>₦2,500</strong> registration fee to the account below:</p>
                  <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                    <p className="text-sm text-gray-500 mb-1">Bank</p>
                    <p className="font-bold text-gray-900 text-lg">OPay</p>
                    <p className="text-sm text-gray-500 mt-3 mb-1">Account Number</p>
                    <p className="font-mono font-bold text-gray-900 text-xl">8125472584</p>
                    <p className="text-sm text-gray-500 mt-3 mb-1">Account Name</p>
                    <p className="font-bold text-gray-900">Lighthouse Intel Academy</p>
                    <button
                      onClick={handleCopyAccount}
                      className="mt-4 w-full bg-primary text-white py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                    >
                      {copied ? "Copied!" : "Copy Account Details"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">3</div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Send Your Payment Receipt</h3>
                  <p className="text-gray-600 mb-4">After payment, send your receipt to confirm your registration:</p>
                  <a
                    href="https://wa.me/2348162079136?text=Hello%2C%20I%20have%20made%20payment%20for%20registration.%20Here%20is%20my%20receipt."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.182.288-.448.396-.739.099-.297.099-.574-.058-.834-.149-.247-.394-.59-.728-.895-.333-.305-.688-.628-.94-.965-.25-.336-.47-.537-.67-.74-.199-.2-.401-.42-.607-.642-.206-.22-.418-.44-.63-.652-.21-.213-.422-.42-.636-.626-.214-.205-.425-.407-.637-.61-.212-.203-.423-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607l-.003-.003c-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444z"/>
                    </svg>
                    Send Receipt to WhatsApp
                  </a>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">4</div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Get Confirmed</h3>
                  <p className="text-gray-600">
                    Once your payment is verified, you&apos;ll receive a confirmation message with your batch details (Morning or Afternoon) and everything you need to start.
                  </p>
                </div>
              </div>
            </div>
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
