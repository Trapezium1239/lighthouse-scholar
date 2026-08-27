import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Privacy Policy</h1>
          <div className="prose prose-gray max-w-none space-y-6 text-gray-700">
            <p><strong>Last updated:</strong> August 2026</p>
            <p>Lighthouse Intel Academy (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) operates the website. This page informs you of our policies regarding the collection, use, and disclosure of personal information when you use our service.</p>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Information We Collect</h2>
            <p>We collect information you provide directly, including:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Name, email address, and phone number (via registration form)</li>
              <li>Payment information (processed securely via OPay)</li>
              <li>Communication you send to us (contact forms, emails)</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 mt-8">How We Use Your Information</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>To provide and maintain our training programmes</li>
              <li>To process your registration and payments</li>
              <li>To communicate with you about courses and updates</li>
              <li>To issue certificates upon programme completion</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Data Security</h2>
            <p>We implement appropriate security measures to protect your personal information. However, no method of transmission over the Internet is 100% secure.</p>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Contact Us</h2>
            <p>If you have questions about this Privacy Policy, please contact us at <a href="mailto:lighthouseintelacademy@gmail.com" className="text-accent hover:underline">lighthouseintelacademy@gmail.com</a> or call <a href="tel:+2348162079136" className="text-accent hover:underline">+234 816 207 9136</a>.</p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
