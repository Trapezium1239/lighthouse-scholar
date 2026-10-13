import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { JsonLd } from "@/components/JsonLd";
import AlertOverlay from "@/components/AlertOverlay";
import { AdminAuthProvider } from "@/lib/useSecretAuth.tsx";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://lighthouseintelacademy.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Lighthouse Intel Academy — ICT, Design, AI & Data Training in Ibadan",
    template: "%s | Lighthouse Intel Academy",
  },
  description:
    "Lighthouse Intel Academy is Ibadan's hands-on tech academy offering practical ICT, computer, graphic design, video editing, AI tools, web development and data analysis (SPSS) training for students and professionals.",
  applicationName: "Lighthouse Intel Academy",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/Logo.png", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/Logo.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Lighthouse",
  },
  keywords: [
    "ICT training Ibadan",
    "computer training Ibadan",
    "graphic design classes Ibadan",
    "video editing school Nigeria",
    "AI tools training Nigeria",
    "web development training Ibadan",
    "data analysis SPSS training Nigeria",
    "tech academy Ibadan",
    "Lighthouse Intel Academy",
  ],
  category: "Education",
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: SITE_URL,
    siteName: "Lighthouse Intel Academy",
    title: "Lighthouse Intel Academy — Practical Tech Training in Ibadan",
    description:
      "Hands-on ICT, design, AI and data skills training at Ibadan's top tech academy. Basic, Master and Professional tracks for students and career changers.",
    images: [
      {
        url: "/Logo.png",
        width: 1080,
        height: 589,
        alt: "Lighthouse Intel Academy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lighthouse Intel Academy — Practical Tech Training in Ibadan",
    description:
      "Hands-on ICT, design, AI and data skills training at Ibadan's top tech academy.",
    images: ["/Logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#0B192C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AdminAuthProvider>
          <div className="app-shell">{children}</div>
        </AdminAuthProvider>
        <AlertOverlay />
        <ServiceWorkerRegister />
        <JsonLd />
      </body>
    </html>
  );
}
