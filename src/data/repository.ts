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
          const countByFloor = new Map<number, number>();
          tenantsOnly.forEach((u) => {
            countByFloor.set(u.floor, (countByFloor.get(u.floor) ?? 0) + 1);
          });
          const hasExactFourPerFloor =
            tenantsOnly.length === 40 &&
            Array.from({ length: 10 }, (_, f) => countByFloor.get(f) ?? 0).every((c) => c === 4);
          if (!hasExactFourPerFloor) {
            let tIndex = 0;
            parsed.users = parsed.users.map((u) => {
              if (u.role !== 'tenant') return u;
              const floor = Math.floor(tIndex / 4);
              tIndex += 1;
              return { ...u, floor };
            });
          }
          if (!parsed.conversations.some((c) => c.id === 'conv_entraide')) {
            const now = Date.now();
            parsed.conversations.push({
              id: 'conv_entraide',
              type: 'group',
              name: 'Entraide & Covoiturage',
              description: 'Services entre voisins, prêts d’outils et trajets partagés.',
              participantIds: ['admin54', 'appt01', 'appt02', 'appt04', 'appt07', 'appt10', 'appt14', 'appt18'],
              createdBy: 'appt02',
              createdAt: now - 18 * 24 * 60 * 60 * 1000,
              lastMessageAt: now - 70 * 60000,
              unreadBy: { appt01: 1, admin54: 1 },
            });
            parsed.messages.push(
              {
                id: 'msg_e1',
                conversationId: 'conv_entraide',
                senderId: 'appt02',
                kind: 'text',
                text: 'Bonjour à tous ! J’ai une perceuse sans fil disponible si quelqu’un a un petit bricolage ce week-end.',
                timestamp: now - 5 * 60 * 60 * 1000,
              },
              {
                id: 'msg_e2_ar',
                conversationId: 'conv_entraide',
                senderId: 'appt04',
                kind: 'text',
                text: 'بارك الله فيك توماس! إذا احتاج أحد إلى توصيلة نحو وسط المدينة غداً الساعة 8 صباحاً هناك مكانان شاغران.',
                timestamp: now - 70 * 60000,
              }
            );
          }
          if (Array.isArray(parsed.notifications)) {
            parsed.notifications = parsed.notifications.map((n) => ({
              ...n,
              body: n.body.replace(/€/g, 'DA'),
            }));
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
