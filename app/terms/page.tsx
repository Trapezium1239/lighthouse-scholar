import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Terms of Service</h1>
          <div className="prose prose-gray max-w-none space-y-6 text-gray-700">
            <p><strong>Last updated:</strong> August 2026</p>
            <p>By enrolling in any programme at Lighthouse Intel Academy, you agree to the following terms and conditions.</p>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Registration &amp; Fees</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>A non-refundable registration fee of ₦2,500 is required to secure your spot.</li>
              <li>Course fees must be paid in full before or during the first week of classes, unless an installment plan has been arranged.</li>
              <li>Payment can be made via OPay or bank transfer to: Account 8162079136, Name: Henry Daniel Elected. Payment secures your registration.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Attendance &amp; Conduct</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Students are expected to attend classes regularly and on time.</li>
              <li>Disruptive behaviour may result in dismissal without refund.</li>
              <li>Students must treat equipment and facilities with care.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Certification</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Certificates are issued upon successful completion of the programme.</li>
              <li>Completion requires attending at least 80% of classes and submitting the final project.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Refund Policy</h2>
            <p>The registration fee is non-refundable. Course fees may be refunded within the first week if a student decides not to continue, minus administrative costs.</p>

            <h2 className="text-xl font-bold text-gray-900 mt-8">Contact</h2>
            <p>For questions about these terms, contact us at <a href="mailto:lighthouseintelacademy@gmail.com" className="text-accent hover:underline">lighthouseintelacademy@gmail.com</a> or <a href="tel:+2348162079136" className="text-accent hover:underline">+234 816 207 9136</a>.</p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
