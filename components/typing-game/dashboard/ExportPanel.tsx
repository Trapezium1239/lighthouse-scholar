'use client';

import { useState, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { exportAllData, getAllStudents } from '@/lib/typing-game/indexed-db';
import type { StudentTypingGameRecord, GameSession, TelemetryEvent } from '@/lib/typing-game/types';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';
import { Icon } from '@/components/ui/icon';

interface ExportPanelProps {
  studentId?: string;
}

export function ExportPanel({ studentId }: ExportPanelProps) {
  const [exporting, setExporting] = useState(false);
  const [exportType, setExportType] = useState<'json' | 'pdf' | 'csv' | 'ghost'>('json');
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({ start: null, end: null });
  const [includeRawEvents, setIncludeRawEvents] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [availableStudents, setAvailableStudents] = useState<StudentTypingGameRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState(studentId || '');
  
  const loadStudents = useCallback(async () => {
    const students = await getAllStudents();
    setAvailableStudents(students);
    if (!selectedStudentId && students.length > 0) {
      setSelectedStudentId(students[0].studentId);
    }
  }, [selectedStudentId]);
  
  const handleExport = async () => {
    if (!selectedStudentId) return;
    
    setExporting(true);
    setMessage(null);
    
    try {
      const { student, sessions, events } = await exportAllData(selectedStudentId);
      if (!student) throw new Error('Student not found');
      
      let filteredSessions = sessions;
      let filteredEvents = events;
      
      if (dateRange.start) {
        const startTs = dateRange.start.getTime();
        filteredSessions = filteredSessions.filter(s => s.startedAt >= startTs);
        filteredEvents = filteredEvents.filter(e => e.timestamp >= startTs);
      }
      if (dateRange.end) {
        const endTs = dateRange.end.getTime();
        filteredSessions = filteredSessions.filter(s => s.startedAt <= endTs);
        filteredEvents = filteredEvents.filter(e => e.timestamp <= endTs);
      }
      
      if (!includeRawEvents) {
        filteredEvents = [];
      }
      
      const exportData = {
        version: GAME_CONSTANTS.EXPORT_VERSION,
        exportedAt: new Date().toISOString(),
        student,
        sessions: filteredSessions,
        events: filteredEvents,
      };
      
      switch (exportType) {
        case 'json':
          downloadFile(JSON.stringify(exportData, null, 2), `typing-game-${selectedStudentId}-${Date.now()}.json`, 'application/json');
          break;
        case 'csv':
          downloadFile(generateCSV(filteredSessions), `typing-game-sessions-${selectedStudentId}-${Date.now()}.csv`, 'text/csv');
          break;
        case 'pdf':
          await generatePDF(student, filteredSessions);
          break;
        case 'ghost':
          downloadFile(JSON.stringify({ ghostReplays: student.zones.map(z => ({ zone: z.zone, events: z.ghostReplay })) }, null, 2), `ghost-replays-${selectedStudentId}-${Date.now()}.json`, 'application/json');
          break;
      }
      
      setMessage({ type: 'success', text: `${exportType.toUpperCase()} exported successfully!` });
    } catch (error) {
      setMessage({ type: 'error', text: `Export failed: ${error instanceof Error ? error.message : 'Unknown error'}` });
    } finally {
      setExporting(false);
    }
  };
  
  const generateCSV = (sessions: GameSession[]): string => {
    const headers = ['Date', 'Zone', 'Duration (min)', 'WPM', 'Accuracy (%)', 'Fluency (%)', 'Stars', 'Total Keystrokes', 'Correct Keystrokes'];
    const rows = sessions.map(s => [
      new Date(s.startedAt).toISOString(),
      s.zone.toString(),
      Math.round((s.endedAt! - s.startedAt) / 60000).toString(),
      s.finalStats.wpm.toString(),
      Math.round(s.finalStats.accuracy * 100).toString(),
      Math.round(s.finalStats.fluency * 100).toString(),
      getStars(s).toString(),
      s.finalStats.totalKeystrokes.toString(),
      s.finalStats.correctKeystrokes.toString(),
    ]);
    return [headers, ...rows].map(r => r.join(',')).join('\n');
  };
  
  const getStars = (session: GameSession): number => {
    const thresholds = GAME_CONSTANTS.STAR_THRESHOLDS;
    if (session.finalStats.wpm >= thresholds[3].wpm && session.finalStats.accuracy >= thresholds[3].accuracy && session.finalStats.fluency >= thresholds[3].fluency) return 3;
    if (session.finalStats.wpm >= thresholds[2].wpm && session.finalStats.accuracy >= thresholds[2].accuracy && session.finalStats.fluency >= thresholds[2].fluency) return 2;
    if (session.finalStats.wpm >= thresholds[1].wpm && session.finalStats.accuracy >= thresholds[1].accuracy && session.finalStats.fluency >= thresholds[1].fluency) return 1;
    return 0;
  };
  
  const generatePDF = async (student: StudentTypingGameRecord, sessions: GameSession[]) => {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    let y = 20;
    
    pdf.setFontSize(24);
    pdf.setTextColor(11, 25, 44);
    pdf.text('CYBER-COURIER TYPING GAME REPORT', pageWidth / 2, y, { align: 'center' });
    y += 10;
    
    pdf.setFontSize(12);
    pdf.setTextColor(100);
    pdf.text(`Student: ${student.studentId}`, 20, y);
    y += 6;
    pdf.text(`Total Play Time: ${Math.round(student.totalPlayTimeMs / 60000)} minutes`, 20, y);
    y += 6;
    pdf.text(`Total Sessions: ${student.totalSessions}`, 20, y);
    y += 6;
    pdf.text(`Current Zone: ${student.currentZone}`, 20, y);
    y += 6;
    pdf.text(`Last Played: ${new Date(student.lastPlayedAt).toLocaleDateString()}`, 20, y);
    y += 16;
    
    pdf.setFontSize(16);
    pdf.setTextColor(11, 25, 44);
    pdf.text('Zone Progress', 20, y);
    y += 10;
    
    for (const zone of student.zones) {
      if (y > 270) { pdf.addPage(); y = 20; }
      
      const stars = '★'.repeat(zone.stars) + '☆'.repeat(3 - zone.stars);
      pdf.setFontSize(12);
      pdf.setTextColor(0);
      pdf.text(`Zone ${zone.zone}: ${stars}  |  Best: ${zone.bestWpm} WPM / ${Math.round(zone.bestAccuracy * 100)}% / ${Math.round(zone.bestFluency * 100)}%`, 20, y);
      y += 7;
      pdf.setFontSize(10);
      pdf.setTextColor(100);
      pdf.text(`  Attempts: ${zone.attempts}  |  Completed: ${zone.completed ? 'Yes' : 'No'}  |  Time: ${Math.round(zone.totalPlayTimeMs / 60000)}m`, 20, y);
      y += 10;
    }
    
    y += 10;
    pdf.setFontSize(16);
    pdf.setTextColor(11, 25, 44);
    pdf.text('Recent Sessions', 20, y);
    y += 10;
    
    const recentSessions = sessions.slice(-10).reverse();
    for (const session of recentSessions) {
      if (y > 270) { pdf.addPage(); y = 20; }
      
      pdf.setFontSize(10);
      pdf.setTextColor(0);
      pdf.text(`${new Date(session.startedAt).toLocaleDateString()}  |  Zone ${session.zone}  |  ${session.finalStats.wpm} WPM  |  ${Math.round(session.finalStats.accuracy * 100)}%  |  ${getStars(session)}★  |  ${Math.round((session.endedAt! - session.startedAt) / 60000)}m`, 20, y);
      y += 7;
    }
    
    pdf.save(`typing-game-report-${selectedStudentId}-${Date.now()}.pdf`);
  };
  
  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };
  
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Export Data</h3>
      </div>
      
      {availableStudents.length > 1 && (
        <div style={styles.studentSelector}>
          <label style={styles.label}>Student</label>
          <select style={styles.select} value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
            {availableStudents.map(s => (
              <option key={s.studentId} value={s.studentId}>
                {s.studentName || s.studentId} ({s.totalSessions} sessions)
              </option>
            ))}
          </select>
        </div>
      )}
      
      <div style={styles.options}>
        <div style={styles.optionGroup}>
          <label style={styles.label}>Format</label>
          <div style={styles.formatOptions}>
            {(['json', 'pdf', 'csv', 'ghost'] as const).map(t => (
              <label key={t} style={{ ...styles.formatOption, borderColor: exportType === t ? '#00D4FF' : 'transparent' }}>
                <input type="radio" name="exportType" value={t} checked={exportType === t} onChange={e => setExportType(e.target.value as any)} style={styles.radio} />
                <span style={{ textTransform: 'uppercase', fontWeight: 600 }}>{t}</span>
              </label>
            ))}
          </div>
        </div>
        
        <div style={styles.optionGroup}>
          <label style={styles.label}>Date Range</label>
          <div style={styles.dateRange}>
            <input type="date" style={styles.dateInput} value={dateRange.start?.toISOString().split('T')[0] || ''} onChange={e => setDateRange(d => ({ ...d, start: e.target.value ? new Date(e.target.value) : null }))} />
            <span style={{ color: '#888', padding: '0 8px' }}>to</span>
            <input type="date" style={styles.dateInput} value={dateRange.end?.toISOString().split('T')[0] || ''} onChange={e => setDateRange(d => ({ ...d, end: e.target.value ? new Date(e.target.value) : null }))} />
          </div>
        </div>
        
        {exportType === 'json' && (
          <label style={styles.checkbox}>
            <input type="checkbox" checked={includeRawEvents} onChange={e => setIncludeRawEvents(e.target.checked)} style={styles.checkboxInput} />
            <span>Include raw telemetry events (large file)</span>
          </label>
        )}
      </div>
      
      <button style={{ ...styles.exportBtn, opacity: exporting ? 0.7 : 1 }} onClick={handleExport} disabled={exporting || !selectedStudentId}>
        {exporting ? (<><Icon name="stopwatch" className="mr-2" />Exporting...</>) : (<><Icon name="download" className="mr-2" />Export</>)}
      </button>
      
      {message && (
        <div style={{ ...styles.message, background: message.type === 'success' ? 'rgba(5,150,105,0.3)' : 'rgba(239,68,68,0.3)', borderColor: message.type === 'success' ? '#059669' : '#EF4444' }}>
          {message.type === 'success' ? '✅' : '❌'} {message.text}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { fontFamily: 'system-ui, sans-serif', maxWidth: 600 },
  header: { marginBottom: 24 },
  title: { fontSize: 18, fontWeight: 700, color: '#fff', margin: 0 },
  studentSelector: { marginBottom: 20 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#ccc', marginBottom: 8 },
  select: { width: '100%', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '10px 12px', color: '#fff', fontSize: 13 },
  options: { display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 24 },
  optionGroup: { display: 'flex', flexDirection: 'column', gap: 8 },
  formatOptions: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  formatOption: { 
    display: 'flex', alignItems: 'center', gap: 8, 
    padding: '12px 20px', border: '2px solid', borderRadius: 10, 
    cursor: 'pointer', transition: 'all 0.2s', background: 'rgba(255,255,255,0.05)' 
  },
  radio: { accentColor: '#00D4FF' },
  dateRange: { display: 'flex', alignItems: 'center', gap: 8 },
  dateInput: { flex: 1, background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '10px 12px', color: '#fff', fontSize: 13 },
  checkbox: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: '#ccc' },
  checkboxInput: { accentColor: '#00D4FF', width: 16, height: 16 },
  exportBtn: { 
    width: '100%', padding: '16px', background: '#1F2937', 
    border: 'none', borderRadius: 12, color: '#fff', fontSize: 16, fontWeight: 800, 
    cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.1em',
    transition: 'opacity 0.2s',
  },
  message: { marginTop: 16, padding: '12px 16px', borderRadius: 8, borderWidth: 1, borderStyle: 'solid', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 },
};