'use client';

import { useState, useMemo } from 'react';
import type { GameSession } from '@/lib/typing-game/types';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

interface SessionTimelineProps {
  sessions: GameSession[];
  onSessionSelect?: (session: GameSession) => void;
}

export function SessionTimeline({ sessions, onSessionSelect }: SessionTimelineProps) {
  const [filterZone, setFilterZone] = useState<1|2|3|4|5|'all'>('all');
  const [sortBy, setSortBy] = useState<'date'|'wpm'|'accuracy'|'zone'>('date');
  
  const zoneNames = { 1: 'Mouse Academy', 2: 'Alpha Asteroid', 3: 'Zero-G Spacewalk', 4: 'Numeric Trench', 5: 'Boss Grid' };
  
  const filteredSessions = useMemo(() => {
    let result = [...sessions];
    
    if (filterZone !== 'all') {
      result = result.filter(s => s.zone === filterZone);
    }
    
    result.sort((a, b) => {
      switch (sortBy) {
        case 'date': return b.startedAt - a.startedAt;
        case 'wpm': return b.finalStats.wpm - a.finalStats.wpm;
        case 'accuracy': return b.finalStats.accuracy - a.finalStats.accuracy;
        case 'zone': return b.zone - a.zone;
      }
    });
    
    return result;
  }, [sessions, filterZone, sortBy]);
  
  const formatDate = (ts: number) => new Date(ts).toLocaleDateString('en-US', { 
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
  });
  
  const getStars = (session: GameSession) => {
    const thresholds = GAME_CONSTANTS.STAR_THRESHOLDS;
    if (session.finalStats.wpm >= thresholds[3].wpm && session.finalStats.accuracy >= thresholds[3].accuracy && session.finalStats.fluency >= thresholds[3].fluency) return 3;
    if (session.finalStats.wpm >= thresholds[2].wpm && session.finalStats.accuracy >= thresholds[2].accuracy && session.finalStats.fluency >= thresholds[2].fluency) return 2;
    if (session.finalStats.wpm >= thresholds[1].wpm && session.finalStats.accuracy >= thresholds[1].accuracy && session.finalStats.fluency >= thresholds[1].fluency) return 1;
    return 0;
  };
  
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Session History</h3>
        <div style={styles.filters}>
          <select style={styles.select} value={filterZone} onChange={e => setFilterZone(e.target.value as any)}>
            <option value="all">All Zones</option>
            <option value="1">Zone 1: Mouse Academy</option>
            <option value="2">Zone 2: Alpha Asteroid</option>
            <option value="3">Zone 3: Zero-G Spacewalk</option>
            <option value="4">Zone 4: Numeric Trench</option>
            <option value="5">Zone 5: Boss Grid</option>
          </select>
          <select style={styles.select} value={sortBy} onChange={e => setSortBy(e.target.value as any)}>
            <option value="date">Sort by Date</option>
            <option value="wpm">Sort by WPM</option>
            <option value="accuracy">Sort by Accuracy</option>
            <option value="zone">Sort by Zone</option>
          </select>
        </div>
      </div>
      
      <div style={styles.timeline}>
        {filteredSessions.length === 0 ? (
          <div style={styles.emptyState}>No sessions found</div>
        ) : (
          filteredSessions.map((session, index) => (
            <SessionRow
              key={session.id}
              session={session}
              index={index}
              zoneName={zoneNames[session.zone]}
              stars={getStars(session)}
              onClick={() => onSessionSelect?.(session)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function SessionRow({ session, index, zoneName, stars, onClick }: any) {
  const starsDisplay = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  const date = new Date(session.startedAt).toLocaleDateString('en-US', { 
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
  });
  
  return (
    <div style={styles.row} onClick={onClick}>
      <div style={styles.rowLeft}>
        <div style={styles.rowZone}>{zoneName}</div>
        <div style={styles.rowDate}>{date}</div>
      </div>
      <div style={styles.rowCenter}>
        <div style={styles.metric}>
          <span style={styles.metricValue}>{session.finalStats.wpm}</span>
          <span style={styles.metricLabel}>WPM</span>
        </div>
        <div style={styles.metric}>
          <span style={styles.metricValue}>{Math.round(session.finalStats.accuracy * 100)}%</span>
          <span style={styles.metricLabel}>ACC</span>
        </div>
        <div style={styles.metric}>
          <span style={styles.metricValue}>{Math.round(session.finalStats.fluency * 100)}%</span>
          <span style={styles.metricLabel}>FLUENCY</span>
        </div>
      </div>
      <div style={styles.rowRight}>
        <div style={styles.stars}>{starsDisplay}</div>
        <div style={styles.duration}>{Math.round((session.endedAt! - session.startedAt) / 60000)}m</div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 18, fontWeight: 700, color: '#fff', margin: 0 },
  filters: { display: 'flex', gap: 12 },
  select: { 
    background: 'rgba(0,0,0,0.3)', 
    border: '1px solid rgba(255,255,255,0.2)', 
    borderRadius: 8, 
    padding: '8px 12px', 
    color: '#fff', 
    fontSize: 13 
  },
  timeline: { display: 'flex', flexDirection: 'column', gap: 8 },
  emptyState: { textAlign: 'center', padding: 48, color: '#888' },
  row: { 
    display: 'flex', 
    alignItems: 'center', 
    gap: 16, 
    padding: '16px 20px', 
    background: 'rgba(11, 25, 44, 0.6)', 
    border: '1px solid rgba(255,255,255,0.1)', 
    borderRadius: 12,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  rowLeft: { minWidth: 180 },
  rowZone: { fontSize: 14, fontWeight: 600, color: '#fff' },
  rowDate: { fontSize: 12, color: '#888', marginTop: 2 },
  rowCenter: { display: 'flex', gap: 24, flex: 1 },
  metric: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 },
  metricValue: { fontSize: 20, fontWeight: 700, color: '#00D4FF', fontFamily: 'monospace' },
  metricLabel: { fontSize: 10, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' },
  rowRight: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, minWidth: 100 },
  stars: { fontSize: 18, color: '#FFD700', letterSpacing: 2 },
  duration: { fontSize: 12, color: '#888' },
};