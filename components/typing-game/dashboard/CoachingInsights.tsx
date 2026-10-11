'use client';

import { useState } from 'react';
import type { CoachingInsight } from '@/lib/typing-game/types';
import { Icon, type IconName } from '@/components/ui/icon';

interface CoachingInsightsProps {
  insights: CoachingInsight[];
  onDrillStart?: (drill: CoachingInsight['actionableDrill']) => void;
}

const TYPE_ICONS: Record<CoachingInsight['type'], IconName> = {
  strength: 'dumbbell',
  weakness: 'triangleExclamation',
  pattern: 'chart',
  milestone: 'trophy',
  recommendation: 'lightbulb',
};

const TYPE_COLORS = {
  strength: '#059669',
  weakness: '#EF4444',
  pattern: '#F59E0B',
  milestone: '#FFD700',
  recommendation: '#00D4FF',
};

export function CoachingInsights({ insights, onDrillStart }: CoachingInsightsProps) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<string | null>(null);
  
  const visibleInsights = insights.filter(i => !dismissed.has(i.id));
  
  if (visibleInsights.length === 0) {
    return (
      <div style={styles.emptyState}>
        <div style={styles.emptyIcon}><Icon name="sparkles" /></div>
        <div style={styles.emptyText}>All caught up! No new insights at this time.</div>
      </div>
    );
  }
  
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Coaching Insights</h3>
        <span style={styles.count}>{visibleInsights.length} insight{visibleInsights.length !== 1 ? 's' : ''}</span>
      </div>
      
      <div style={styles.grid}>
        {visibleInsights.map(insight => (
          <InsightCard
            key={insight.id}
            insight={insight}
            isExpanded={expanded === insight.id}
            onToggleExpand={() => setExpanded(expanded === insight.id ? null : insight.id)}
            onDismiss={() => setDismissed(d => new Set(d).add(insight.id))}
            onDrillStart={onDrillStart}
          />
        ))}
      </div>
    </div>
  );
}

function InsightCard({ insight, isExpanded, onToggleExpand, onDismiss, onDrillStart }: {
  insight: CoachingInsight;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onDismiss: () => void;
  onDrillStart?: (drill: CoachingInsight['actionableDrill']) => void;
}) {
  const color = TYPE_COLORS[insight.type];
  const icon = TYPE_ICONS[insight.type];
  
  return (
    <div style={{ 
      ...styles.card, 
      borderLeft: `4px solid ${color}`,
    }}>
      <div style={styles.cardHeader} onClick={onToggleExpand}>
        <div style={{ ...styles.cardIcon, background: color }}><Icon name={icon} /></div>
        <div style={styles.cardTitle}>
          <div style={{ ...styles.titleText, color }}>{insight.title}</div>
          <div style={{ ...styles.priorityBadge, background: color }}>{insight.priority.toUpperCase()}</div>
        </div>
        <button style={styles.dismissBtn} onClick={(e) => { e.stopPropagation(); onDismiss(); }}>×</button>
      </div>
      
      <div style={styles.cardBody}>
        <p style={styles.description}>{insight.description}</p>
        
        {isExpanded && (
          <>
            {insight.relatedKeys.length > 0 && (
              <div style={styles.relatedSection}>
                <div style={styles.relatedLabel}>Related Keys</div>
                <div style={styles.keyTags}>
                  {insight.relatedKeys.map(k => (
                    <span key={k} style={styles.keyTag}>{k}</span>
                  ))}
                </div>
              </div>
            )}
            
            {insight.relatedFingers.length > 0 && (
              <div style={styles.relatedSection}>
                <div style={styles.relatedLabel}>Related Fingers</div>
                <div style={styles.fingerTags}>
                  {insight.relatedFingers.map(f => (
                    <span key={f} style={styles.fingerTag}>{f}</span>
                  ))}
                </div>
              </div>
            )}
            
            {insight.actionableDrill && (
              <button 
                style={{ ...styles.drillBtn, background: color }}
                onClick={() => onDrillStart?.(insight.actionableDrill!)}
              >
                <Icon name="bullseye" className="mr-2" />Start Drill: {insight.actionableDrill.name}
              </button>
            )}
          </>
        )}
      </div>
      
      <button style={{ ...styles.expandBtn, color }} onClick={(e) => { e.stopPropagation(); onToggleExpand(); }}>
        {isExpanded ? '▲ Show Less' : '▼ Show Details'}
      </button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 18, fontWeight: 700, color: '#fff', margin: 0 },
  count: { fontSize: 13, color: '#888', background: 'rgba(255,255,255,0.1)', padding: '4px 12px', borderRadius: 20 },
  emptyState: { textAlign: 'center', padding: 48, color: '#888' },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 16 },
  grid: { display: 'flex', flexDirection: 'column', gap: 12 },
  card: { 
    background: 'rgba(11, 25, 44, 0.8)', 
    border: '1px solid rgba(255,255,255,0.1)', 
    borderRadius: 16, 
    overflow: 'hidden',
    transition: 'all 0.3s ease',
  },
  cardHeader: { 
    display: 'flex', 
    alignItems: 'center', 
    gap: 12, 
    padding: 16, 
    cursor: 'pointer',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
  },
  cardIcon: { width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 },
  cardTitle: { flex: 1, display: 'flex', flexDirection: 'column', gap: 4 },
  titleText: { fontSize: 15, fontWeight: 600 },
  priorityBadge: { fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 10, color: '#0B192C', textTransform: 'uppercase', width: 'fit-content' },
  dismissBtn: { 
    width: 28, height: 28, borderRadius: '50%', 
    background: 'rgba(239,68,68,0.2)', 
    border: '1px solid rgba(239,68,68,0.4)', 
    color: '#EF4444', 
    fontSize: 16, 
    cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  cardBody: { padding: '0 16 16' },
  description: { color: '#ccc', lineHeight: 1.6, margin: '12px 0' },
  relatedSection: { marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' },
  relatedLabel: { fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 },
  keyTags: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  keyTag: { background: 'rgba(0,212,255,0.2)', border: '1px solid rgba(0,212,255,0.4)', color: '#00D4FF', padding: '4px 10px', borderRadius: 12, fontSize: 11, fontFamily: 'monospace' },
  fingerTags: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  fingerTag: { background: 'rgba(201,162,39,0.2)', border: '1px solid rgba(201,162,39,0.4)', color: '#FFD700', padding: '4px 10px', borderRadius: 12, fontSize: 11 },
  drillBtn: { 
    width: '100%', 
    padding: '12px', 
    border: 'none', 
    borderRadius: 10, 
    color: '#0B192C', 
    fontWeight: 700, 
    fontSize: 13, 
    cursor: 'pointer',
    marginTop: 12,
    transition: 'transform 0.2s',
  },
  expandBtn: { 
    width: '100%', 
    padding: '8px', 
    background: 'transparent', 
    border: 'none', 
    fontSize: 12, 
    fontWeight: 600, 
    cursor: 'pointer',
    marginTop: 8,
  },
};