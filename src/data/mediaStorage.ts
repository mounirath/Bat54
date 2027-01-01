import { AUTO_PURGE_MS } from '../utils/format';

export const IDB_MEDIA_PREFIX = 'idb://';
const DB_NAME = 'batiment54_media_v1';
const STORE_NAME = 'media_blobs';
const DB_VERSION = 1;

export type StoredMediaKind = 'image' | 'video' | 'audio';
export type StoredMediaSource = 'feed' | 'work' | 'chat';

export interface StoredMediaRecord {
  id: string;
  kind: StoredMediaKind;
  mimeType: string;
  size: number;
  fileName: string;
  source: StoredMediaSource;
  createdAt: number;
  expiresAt: number;
  blob: Blob;
}

export interface MediaStorageStats {
  totalFiles: number;
  imagesCount: number;
  videosCount: number;
  audioCount: number;
  totalBytes: number;
  expiringSoonCount: number; // < 48h remaining
  expiredCount: number;
  quotaBytes: number | null;
  lastPurgeAt: number | null;
  lastPurgedFiles: number;
}

const objectUrlCache = new Map<string, string>();
let lastPurgeAt: number | null = null;
let lastPurgedFiles = 0;

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('expiresAt', 'expiresAt', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Erreur ouverture IndexedDB'));
  });
}

function generateMediaId(kind: StoredMediaKind): string {
  return `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function isIdbMediaUrl(url?: string): boolean {
  return Boolean(url && url.startsWith(IDB_MEDIA_PREFIX));
}

export function extractMediaId(url: string): string {
  return url.slice(IDB_MEDIA_PREFIX.length);
}

/**
 * Compresse automatiquement les photos trop lourdes côté client
 * avant le stockage IndexedDB (max 1600 px, qualité JPEG/WebP 0.82)
 * pour optimiser l'espace disque et la fluidité.
 */
async function compressImageIfNeeded(file: File | Blob, fileName: string): Promise<Blob> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }
  // Skip tiny images (< 220 KB) or GIF/SVG animations
  if (file.size < 220 * 1024 || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const tempUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(tempUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim && file.size < 1.5 * 1024 * 1024) {
        resolve(file);
        return;
      }
      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const targetMime = fileName.toLowerCase().endsWith('.png') ? 'image/webp' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            resolve(blob);
          } else {
            resolve(file);
          }
        },
        targetMime,
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      resolve(file);
    };
    img.src = tempUrl;
  });
}

export async function saveMediaFile(
  file: File | Blob,
  options: {
    kind: StoredMediaKind;
    source: StoredMediaSource;
    fileName?: string;
    customCreatedAt?: number;
  }
): Promise<{ id: string; url: string; size: number; expiresAt: number }> {
  const fileName = options.fileName ?? (file instanceof File ? file.name : `${options.kind}.bin`);
  const processedBlob =
    options.kind === 'image' ? await compressImageIfNeeded(file, fileName) : file;

  const id = generateMediaId(options.kind);
  const createdAt = options.customCreatedAt ?? Date.now();
  const expiresAt = createdAt + AUTO_PURGE_MS;

  const record: StoredMediaRecord = {
    id,
    kind: options.kind,
    mimeType: processedBlob.type || file.type || 'application/octet-stream',
    size: processedBlob.size,
    fileName,
    source: options.source,
    createdAt,
    expiresAt,
    blob: processedBlob,
  };

  if (isIndexedDBAvailable()) {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Échec sauvegarde média'));
    });
    db.close();

    const objectUrl = URL.createObjectURL(processedBlob);
    objectUrlCache.set(id, objectUrl);
    return { id, url: `${IDB_MEDIA_PREFIX}${id}`, size: record.size, expiresAt };
  }

  // Fallback objectURL if IndexedDB is disabled in browser
  const fallbackUrl = URL.createObjectURL(processedBlob);
  return { id, url: fallbackUrl, size: record.size, expiresAt };
}

export async function resolveMediaUrl(url: string): Promise<{ src: string | null; expired: boolean }> {
  if (!isIdbMediaUrl(url)) {
    return { src: url, expired: false };
  }
  const id = extractMediaId(url);
  const cached = objectUrlCache.get(id);
  if (cached) {
    return { src: cached, expired: false };
  }

  if (!isIndexedDBAvailable()) {
    return { src: null, expired: true };
  }

  try {
    const db = await openMediaDB();
    const record = await new Promise<StoredMediaRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as StoredMediaRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!record || record.expiresAt <= Date.now()) {
      if (record) {
        await deleteMediaById(id);
      }
      return { src: null, expired: true };
    }

    const objectUrl = URL.createObjectURL(record.blob);
    objectUrlCache.set(id, objectUrl);
    return { src: objectUrl, expired: false };
  } catch {
    return { src: null, expired: true };
  }
}

export async function deleteMediaById(id: string): Promise<void> {
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }
  if (!isIndexedDBAvailable()) return;
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore deletion failure
  }
}

export async function purgeExpiredMedia(): Promise<{ deletedCount: number; freedBytes: number }> {
  if (!isIndexedDBAvailable()) {
    return { deletedCount: 0, freedBytes: 0 };
  }
  const now = Date.now();
  let deletedCount = 0;
  let freedBytes = 0;

  try {
    const db = await openMediaDB();
    const expiredIds: string[] = [];

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const rec = cursor.value as StoredMediaRecord;
        if (rec.expiresAt <= now) {
          freedBytes += rec.size || 0;
          expiredIds.push(rec.id);
          cursor.delete();
          deletedCount += 1;
        }
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    for (const id of expiredIds) {
      const cached = objectUrlCache.get(id);
      if (cached) {
        URL.revokeObjectURL(cached);
        objectUrlCache.delete(id);
      }
    }

    lastPurgeAt = now;
    if (deletedCount > 0) {
      lastPurgedFiles += deletedCount;
    }
  } catch {
    // keep going seamlessly
  }

  return { deletedCount, freedBytes };
}

export async function getMediaStorageStats(): Promise<MediaStorageStats> {
  let quotaBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = est.quota ?? null;
    } catch {
      quotaBytes = null;
    }
  }

  const base: MediaStorageStats = {
    totalFiles: 0,
    imagesCount: 0,
    videosCount: 0,
    audioCount: 0,
    totalBytes: 0,
    expiringSoonCount: 0,
    expiredCount: 0,
    quotaBytes,
    lastPurgeAt,
    lastPurgedFiles,
  };

  if (!isIndexedDBAvailable()) return base;

  const now = Date.now();
  const soon = now + 48 * 60 * 60 * 1000;

  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const rec = cursor.value as StoredMediaRecord;
        base.totalFiles += 1;
        base.totalBytes += rec.size || 0;
        if (rec.kind === 'image') base.imagesCount += 1;
        if (rec.kind === 'video') base.videosCount += 1;
        if (rec.kind === 'audio') base.audioCount += 1;
        if (rec.expiresAt <= now) base.expiredCount += 1;
        else if (rec.expiresAt <= soon) base.expiringSoonCount += 1;
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore read error
  }

  return base;
}

export async function listStoredMediaMetadata(): Promise<Array<Omit<StoredMediaRecord, 'blob'>>> {
  if (!isIndexedDBAvailable()) return [];
  const items: Array<Omit<StoredMediaRecord, 'blob'>> = [];
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const rec = cursor.value as StoredMediaRecord;
        items.push({
          id: rec.id,
          kind: rec.kind,
          mimeType: rec.mimeType,
          size: rec.size,
          fileName: rec.fileName,
          source: rec.source,
          createdAt: rec.createdAt,
          expiresAt: rec.expiresAt,
        });
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    return [];
  }
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 Ko';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

export function daysLeftFromTimestamp(expiresAt: number): number {
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
}
