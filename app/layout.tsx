import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { JsonLd } from "@/components/JsonLd";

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
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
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
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "Lighthouse Intel Academy",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Lighthouse Intel Academy — Practical Tech Training in Ibadan",
    description:
      "Hands-on ICT, design, AI and data skills training at Ibadan's top tech academy.",
    images: ["/icons/icon-512.png"],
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
        {children}
        <ServiceWorkerRegister />
        <JsonLd />
      </body>
    </html>
  );
}
