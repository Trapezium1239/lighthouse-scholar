"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AdminFloatingPill } from "@/components/ui";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";
import { InstructorDirectory } from "@/components/team/InstructorDirectory";
import { OperationsTeam } from "@/components/team/OperationsTeam";
import { StaffAccessChat } from "@/components/team/StaffAccessChat";

export default function TeamPage() {
  const { isAdmin } = useSecretAuth();

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">The People Behind Every Light</h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              From the founder casting the vision to the instructors in the lab and the operations team keeping every session on track — meet the crew that makes Lighthouse Intel Academy shine.
            </p>
          </div>
        </section>

        <InstructorDirectory isAdmin={isAdmin} />
        <OperationsTeam />
        <StaffAccessChat />
      </main>
      <Footer />

      {isAdmin && <AdminFloatingPill onExit={() => { localStorage.removeItem("adminSecret"); window.location.reload(); }} />}
    </>
  );
}
