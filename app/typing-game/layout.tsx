import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'The Cyber-Courier: Planet Key-Pad | Lighthouse Intel Academy',
  description: 'Immersive typing, mouse, and keyboard navigation game for children ages 7-12',
};

export default function TypingGameLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="h-full m-0 overflow-hidden bg-black" style={{ fontFamily: 'system-ui, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}