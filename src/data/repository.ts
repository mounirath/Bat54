import { AppDatabase, ChatMessage } from '../types';
import { AUTO_PURGE_MS } from '../utils/format';
import { createSeedDatabase } from './seed';

const STORAGE_KEY = 'batiment54_db_v1';
const SESSION_KEY = 'batiment54_session_v1';

/**
 * Interface d'adaptation prête pour une future migration vers
 * Firebase Firestore / Supabase (temps réel & signalisation WebRTC).
 */
export interface DataAdapter {
  load(): AppDatabase;
  save(db: AppDatabase): void;
  reset(): AppDatabase;
}

export function purgeExpiredMessages(db: AppDatabase): { db: AppDatabase; purgedCount: number } {
  const cutoff = Date.now() - AUTO_PURGE_MS;
  const expired: ChatMessage[] = [];
  const kept: ChatMessage[] = [];

  for (const msg of db.messages) {
    if (msg.timestamp < cutoff) {
      expired.push(msg);
    } else {
      kept.push(msg);
    }
  }

  if (expired.length === 0) {
    return { db, purgedCount: 0 };
  }

  const nextDb: AppDatabase = {
    ...db,
    messages: kept,
    purgeSummary: {
      lastRunAt: Date.now(),
      totalPurged: db.purgeSummary.totalPurged + expired.length,
      lastBatchCount: expired.length,
      lastBatchNote: `${expired.length} message${expired.length > 1 ? 's' : ''} de plus de 10 jours supprimé${expired.length > 1 ? 's' : ''} automatiquement.`,
    },
  };

  return { db: nextDb, purgedCount: expired.length };
}

class LocalStorageAdapter implements DataAdapter {
  load(): AppDatabase {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppDatabase;
        if (parsed && Array.isArray(parsed.users) && parsed.users.length >= 40) {
          const oldFacade = '/src/assets/images/batiment54_facade_1798823272735.jpg';
          const newFacade = '/assets/aistudio/1798708385034_df9dde34.jpg';
          parsed.posts = parsed.posts.map((post) => ({
            ...post,
            media: post.media.map((m) =>
              m.url === oldFacade ? { ...m, url: newFacade } : m
            ),
          }));
          const tenantsOnly = parsed.users.filter((u) => u.role === 'tenant');
          const maxFloor = tenantsOnly.reduce((m, u) => Math.max(m, u.floor), 0);
          if (maxFloor <= 5) {
            let tIndex = 0;
            parsed.users = parsed.users.map((u) => {
              if (u.role !== 'tenant') return u;
              const floor = Math.min(9, Math.floor((tIndex * 9) / 40) + 1);
              tIndex += 1;
              return { ...u, floor };
            });
          }
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh seed if storage is unavailable or corrupted
    }
    const seed = createSeedDatabase();
    this.save(seed);
    return seed;
  }

  save(db: AppDatabase): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Storage quota reached (e.g., large video uploads in localStorage).
      // Keep running in-memory seamlessly.
    }
  }

  reset(): AppDatabase {
    const seed = createSeedDatabase();
    this.save(seed);
    return seed;
  }
}

export const repository: DataAdapter = new LocalStorageAdapter();

export function loadSessionUserId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      window.localStorage.setItem(SESSION_KEY, userId);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage error
  }
}
