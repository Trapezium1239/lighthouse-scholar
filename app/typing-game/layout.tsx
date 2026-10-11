import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'The Cyber-Courier: Planet Key-Pad | Lighthouse Intel Academy',
  description: 'Immersive typing, mouse, and keyboard navigation game for children ages 7-12',
};

export default function TypingGameLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: '#000',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {children}
    </div>
  );
}