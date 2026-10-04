import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { TelemetryEvent, StudentTypingGameRecord, GameSession, GameSettings, ZoneId } from './types';

interface TypingGameDB extends DBSchema {
  students: {
    key: string;
    value: StudentTypingGameRecord;
    indexes: { 'by-last-played': number; 'by-name': string };
  };
  sessions: {
    key: string;
    value: GameSession;
    indexes: { 'by-student': string; 'by-zone': number; 'by-date': number };
  };
  events: {
    key: string;
    value: TelemetryEvent;
    indexes: { 'by-session': string; 'by-zone': number; 'by-timestamp': number };
  };
  settings: {
    key: string;
    value: GameSettings & { studentId: string };
  };
  ghostReplays: {
    key: string;
    value: { zone: number; studentId: string; events: TelemetryEvent[]; updatedAt: number };
  };
}

let dbPromise: Promise<IDBPDatabase<TypingGameDB>> | null = null;

const getDB = (): Promise<IDBPDatabase<TypingGameDB>> => {
  if (!dbPromise) {
    dbPromise = openDB<TypingGameDB>('cyber-courier-typing', 1, {
      upgrade(db) {
        const studentStore = db.createObjectStore('students', { keyPath: 'studentId' });
        studentStore.createIndex('by-last-played', 'lastPlayedAt');
        studentStore.createIndex('by-name', 'studentName');
        
        const sessionStore = db.createObjectStore('sessions', { keyPath: 'id' });
        sessionStore.createIndex('by-student', 'studentId');
        sessionStore.createIndex('by-zone', 'zone');
        sessionStore.createIndex('by-date', 'startedAt');
        
        const eventStore = db.createObjectStore('events', { keyPath: 'id' });
        eventStore.createIndex('by-session', 'sessionId');
        eventStore.createIndex('by-zone', 'zone');
        eventStore.createIndex('by-timestamp', 'timestamp');
        
        db.createObjectStore('settings', { keyPath: 'studentId' });
        db.createObjectStore('ghostReplays', { keyPath: 'zone' });
      },
    });
  }
  return dbPromise;
};

export const getStudentRecord = async (studentId: string): Promise<StudentTypingGameRecord | null> => {
  const db = await getDB();
  const result = await db.get('students', studentId);
  return result ?? null;
};

export const saveStudentRecord = async (record: StudentTypingGameRecord): Promise<void> => {
  const db = await getDB();
  await db.put('students', record);
};

export const getAllStudents = async (): Promise<StudentTypingGameRecord[]> => {
  const db = await getDB();
  return db.getAllFromIndex('students', 'by-last-played');
};

export const deleteStudentRecord = async (studentId: string): Promise<void> => {
  const db = await getDB();
  await db.delete('students', studentId);
  const sessions = await db.getAllFromIndex('sessions', 'by-student', studentId);
  const tx = db.transaction(['sessions', 'events'], 'readwrite');
  for (const session of sessions) {
    await tx.objectStore('sessions').delete(session.id);
    const events = await db.getAllFromIndex('events', 'by-session', session.id);
    for (const event of events) {
      await tx.objectStore('events').delete(event.id);
    }
  }
  await tx.done;
};

export const saveSession = async (session: GameSession): Promise<void> => {
  const db = await getDB();
  await db.put('sessions', session);
};

export const getStudentSessions = async (studentId: string, zone?: ZoneId): Promise<GameSession[]> => {
  const db = await getDB();
  if (zone) {
    const all = await db.getAllFromIndex('sessions', 'by-student', studentId);
    return all.filter(s => s.zone === zone).sort((a, b) => b.startedAt - a.startedAt);
  }
  return db.getAllFromIndex('sessions', 'by-student', studentId);
};

export const getRecentSessions = async (limit = 50): Promise<GameSession[]> => {
  const db = await getDB();
  const all = await db.getAllFromIndex('sessions', 'by-date');
  return all.slice(-limit).reverse();
};

const EVENT_BATCH_SIZE = 100;
let eventBuffer: TelemetryEvent[] = [];
let flushTimeout: ReturnType<typeof setTimeout> | null = null;

export const queueTelemetryEvent = (event: TelemetryEvent): void => {
  eventBuffer.push(event);
  if (eventBuffer.length >= EVENT_BATCH_SIZE) {
    flushEventBuffer();
  } else if (!flushTimeout) {
    flushTimeout = setTimeout(flushEventBuffer, 1000);
  }
};

export const flushEventBuffer = async (): Promise<void> => {
  if (flushTimeout) {
    clearTimeout(flushTimeout);
    flushTimeout = null;
  }
  if (eventBuffer.length === 0) return;
  
  const events = eventBuffer.splice(0, eventBuffer.length);
  const db = await getDB();
  const tx = db.transaction('events', 'readwrite');
  for (const event of events) {
    await tx.objectStore('events').put(event);
  }
  await tx.done;
};

export const getSessionEvents = async (sessionId: string): Promise<TelemetryEvent[]> => {
  const db = await getDB();
  return db.getAllFromIndex('events', 'by-session', sessionId);
};

export const getZoneEvents = async (studentId: string, zone: ZoneId, limit = 10000): Promise<TelemetryEvent[]> => {
  const db = await getDB();
  const sessions = await getStudentSessions(studentId, zone);
  const sessionIds = new Set(sessions.map(s => s.id));
  const allEvents = await db.getAllFromIndex('events', 'by-zone', zone);
  return allEvents
    .filter(e => sessionIds.has(e.sessionId))
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-limit);
};

export const saveGhostReplay = async (studentId: string, zone: ZoneId, events: TelemetryEvent[]): Promise<void> => {
  const db = await getDB();
  await db.put('ghostReplays', { zone, studentId, events, updatedAt: Date.now() });
};

export const getGhostReplay = async (studentId: string, zone: ZoneId): Promise<TelemetryEvent[] | null> => {
  const db = await getDB();
  const record = await db.get('ghostReplays', `${zone}_${studentId}`);
  return record?.events || null;
};

export const getSettings = async (studentId: string): Promise<GameSettings | null> => {
  const db = await getDB();
  const result = await db.get('settings', studentId);
  return result ?? null;
};

export const saveSettings = async (studentId: string, settings: GameSettings): Promise<void> => {
  const db = await getDB();
  await db.put('settings', { ...settings, studentId });
};

export const exportAllData = async (studentId: string): Promise<{
  student: StudentTypingGameRecord | null;
  sessions: GameSession[];
  events: TelemetryEvent[];
}> => {
  const [student, sessions] = await Promise.all([
    getStudentRecord(studentId),
    getStudentSessions(studentId),
  ]);
  
  const allEvents: TelemetryEvent[] = [];
  for (const session of sessions) {
    const events = await getSessionEvents(session.id);
    allEvents.push(...events);
  }
  
  return { student, sessions, events: allEvents };
};

export const clearAllData = async (): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction(['students', 'sessions', 'events', 'settings', 'ghostReplays'], 'readwrite');
  await Promise.all([
    tx.objectStore('students').clear(),
    tx.objectStore('sessions').clear(),
    tx.objectStore('events').clear(),
    tx.objectStore('settings').clear(),
    tx.objectStore('ghostReplays').clear(),
  ]);
  await tx.done;
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    flushEventBuffer();
  });
}