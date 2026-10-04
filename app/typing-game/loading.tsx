export default function TypingGameLoading() {
  return (
    <div style={styles.container}>
      <div style={styles.logo}>
        <svg viewBox="0 0 120 120" style={styles.logoSvg}>
          <circle cx="60" cy="60" r="50" fill="none" stroke="#00D4FF" strokeWidth="4" strokeDasharray="314" style={styles.logoRing} />
          <path d="M60 25 L60 55 M50 45 L60 55 L70 45" stroke="#00D4FF" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h1 style={styles.title}>THE CYBER-COURIER</h1>
      <p style={styles.subtitle}>Planet Key-Pad</p>
      <div style={styles.progressBar}>
        <div style={styles.progressFill} />
      </div>
      <p style={styles.loadingText}>Initializing courier systems...</p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    background: 'linear-gradient(180deg, #0a0f1a 0%, #1a2a3a 100%)',
    fontFamily: 'system-ui, sans-serif',
    color: '#fff',
  },
  logo: { marginBottom: 24 },
  logoSvg: { width: 120, height: 120 },
  logoRing: { animation: 'dash 2s linear infinite' },
  title: { fontSize: 32, fontWeight: 800, letterSpacing: '0.1em', marginBottom: 4, background: 'linear-gradient(90deg, #00D4FF, #FFD700)', backgroundClip: 'text', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  subtitle: { fontSize: 18, color: '#FFD700', marginBottom: 48, letterSpacing: '0.2em' },
  progressBar: { width: 300, height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden', marginBottom: 24 },
  progressFill: { height: '100%', background: 'linear-gradient(90deg, #00D4FF, #FFD700)', borderRadius: 2, animation: 'fill 3s ease-in-out infinite' },
  loadingText: { fontSize: 14, color: '#888', fontFamily: 'monospace' },
};