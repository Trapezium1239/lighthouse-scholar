'use client';

import { useState, useEffect } from 'react';
import { HeatmapKeyboard } from '@/components/typing-game/dashboard/HeatmapKeyboard';
import { FingerEfficiencyMatrix } from '@/components/typing-game/dashboard/FingerEfficiencyMatrix';
import { CoachingInsights } from '@/components/typing-game/dashboard/CoachingInsights';
import { SessionTimeline } from '@/components/typing-game/dashboard/SessionTimeline';
import { ExportPanel } from '@/components/typing-game/dashboard/ExportPanel';
import { getAllStudents, getStudentRecord, getStudentSessions } from '@/lib/typing-game/indexed-db';
import { Icon } from '@/components/ui/icon';
import { CollapsibleSidebar, type SidebarItem } from '@/components/ui/CollapsibleSidebar';
import { createEmptyHeatmap } from '@/lib/typing-game/key-map';
import type { StudentTypingGameRecord, GameSession, KeyHeatmap } from '@/lib/typing-game/types';

const ZONE_NAMES = { 1: 'Mouse Academy', 2: 'Alpha Asteroid Belt', 3: 'Zero-G Spacewalk', 4: 'Numeric Trench', 5: 'Boss Grid' };

const ANALYTICS_TABS: SidebarItem[] = [
  { id: 'heatmap', label: 'Heatmap', icon: 'table' },
  { id: 'fingers', label: 'Fingers', icon: 'keyboard' },
  { id: 'insights', label: 'Insights', icon: 'lightbulb' },
  { id: 'timeline', label: 'Timeline', icon: 'stopwatch' },
  { id: 'export', label: 'Export', icon: 'download' },
];

export default function TypingGameDashboardPage() {
  const [students, setStudents] = useState<StudentTypingGameRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentRecord, setStudentRecord] = useState<StudentTypingGameRecord | null>(null);
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [activeTab, setActiveTab] = useState<'heatmap' | 'fingers' | 'insights' | 'timeline' | 'export'>('heatmap');
  const [selectedZone, setSelectedZone] = useState<1|2|3|4|5|'all'>('all');
  
  useEffect(() => {
    loadStudents();
  }, []);
  
  const loadStudents = async () => {
    const allStudents = await getAllStudents();
    setStudents(allStudents);
    if (allStudents.length > 0 && !selectedStudentId) {
      setSelectedStudentId(allStudents[0].studentId);
    }
  };
  
  useEffect(() => {
    if (selectedStudentId) {
      loadStudentData(selectedStudentId);
    }
  }, [selectedStudentId]);
  
  const loadStudentData = async (studentId: string) => {
    const [record, studentSessions] = await Promise.all([
      getStudentRecord(studentId),
      getStudentSessions(studentId),
    ]);
    setStudentRecord(record);
    setSessions(studentSessions);
  };
  
  const getHeatmap = (): KeyHeatmap => {
    if (!studentRecord) return createEmptyHeatmap();
    return selectedZone === 'all' ? studentRecord.globalHeatmap : studentRecord.zones.find(z => z.zone === selectedZone)?.heatmap || createEmptyHeatmap();
  };
  
  return (
    <CollapsibleSidebar
      title="Cyber-Courier"
      subtitle="Analytics"
      groups={[{ items: ANALYTICS_TABS }]}
      active={activeTab}
      onSelect={(id) => setActiveTab(id as typeof activeTab)}
      storageKey="typing-game-dashboard-sidebar"
    >
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}><Icon name="keyboard" className="mr-2" />Cyber-Courier Analytics Dashboard</h1>
          <div style={styles.studentSelect}>
            <label htmlFor="student-select" style={styles.label}>Student:</label>
            <select id="student-select" style={styles.select} value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
              {students.map(s => (
                <option key={s.studentId} value={s.studentId}>
                  {s.studentName || s.studentId} — Zone {s.currentZone} — {s.totalSessions} sessions
                </option>
              ))}
            </select>
          </div>
        </div>

        {studentRecord && (
          <div style={styles.summaryBar}>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Current Zone</span>
              <span style={styles.summaryValue}>{ZONE_NAMES[studentRecord.currentZone as keyof typeof ZONE_NAMES]}</span>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Total Play Time</span>
              <span style={styles.summaryValue}>{Math.round(studentRecord.totalPlayTimeMs / 60000)} min</span>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Sessions</span>
              <span style={styles.summaryValue}>{studentRecord.totalSessions}</span>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Best WPM</span>
              <span style={styles.summaryValue}>{Math.max(...studentRecord.zones.map(z => z.bestWpm))}</span>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Zone Filter</span>
              <select style={styles.smallSelect} value={selectedZone} onChange={e => setSelectedZone(e.target.value as any)}>
                <option value="all">All Zones</option>
                <option value="1">Zone 1: Mouse Academy</option>
                <option value="2">Zone 2: Alpha Asteroid</option>
                <option value="3">Zone 3: Zero-G Spacewalk</option>
                <option value="4">Zone 4: Numeric Trench</option>
                <option value="5">Zone 5: Boss Grid</option>
              </select>
            </div>
          </div>
        )}

        <div style={styles.content}>
          {activeTab === 'heatmap' && studentRecord && (
            <HeatmapKeyboard heatmap={getHeatmap()} selectedZone={selectedZone === 'all' ? undefined : selectedZone} />
          )}
          {activeTab === 'fingers' && studentRecord && (
            <FingerEfficiencyMatrix fingerEfficiency={selectedZone === 'all' ? studentRecord.globalFingerEfficiency : studentRecord.zones.find(z => z.zone === selectedZone)?.fingerEfficiency || []} />
          )}
          {activeTab === 'insights' && studentRecord && (
            <CoachingInsights insights={studentRecord.achievements.length > 0 ? [] : []} />
          )}
          {activeTab === 'timeline' && (
            <SessionTimeline sessions={sessions} />
          )}
          {activeTab === 'export' && (
            <ExportPanel studentId={selectedStudentId} />
          )}
        </div>
      </div>
    </CollapsibleSidebar>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { padding: '24px', maxWidth: '1400px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 },
  title: { fontSize: 28, fontWeight: 800, color: '#0B192C', margin: 0 },
  studentSelect: { display: 'flex', alignItems: 'center', gap: 12 },
  label: { fontSize: 14, fontWeight: 600, color: '#333' },
  select: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 16px', fontSize: 14, minWidth: 300 },
  summaryBar: { display: 'flex', gap: 24, marginBottom: 24, padding: 16, background: '#f8fafc', borderRadius: 12, flexWrap: 'wrap' },
  summaryItem: { display: 'flex', flexDirection: 'column', gap: 4, minWidth: 120 },
  summaryLabel: { fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' },
  summaryValue: { fontSize: 18, fontWeight: 700, color: '#0B192C' },
  smallSelect: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '8px 12px', fontSize: 13 },
  content: { minHeight: 500 },
};