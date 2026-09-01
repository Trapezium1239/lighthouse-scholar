import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ReviewsSection } from "@/components/ReviewsSection";

export const metadata = {
  title: "Student Reviews | Lighthouse Intel Academy",
  description: "Read what our students say about their experience at Lighthouse Intel Academy.",
};

export default function ReviewsPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-white">
        <ReviewsSection />
      </main>
      <Footer />
    </>
  );
}
