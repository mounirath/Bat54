import { AppLang } from '../i18n/I18nContext';

const CACHE_KEY = 'batiment54_translations_v3';
const API_BASE = ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export interface TranslationResult {
  translatedText: string;
  sourceLang: AppLang;
  targetLang: AppLang;
}

const memoryCache = new Map<string, TranslationResult>();
const inflightRequests = new Map<string, Promise<TranslationResult>>();

interface QueueItem {
  text: string;
  targetLang: AppLang;
  cacheKey: string;
  resolve: (value: TranslationResult) => void;
  reject: (reason?: unknown) => void;
}

let batchQueue: QueueItem[] = [];
let batchTimer: number | null = null;

function loadCacheFromStorage() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, TranslationResult>;
    Object.entries(parsed).forEach(([k, v]) => memoryCache.set(k, v));
  } catch {
    // ignore storage errors
  }
}

function saveCacheToStorage() {
  try {
    const entries = Array.from(memoryCache.entries()).slice(-400);
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota errors
  }
}

if (typeof window !== 'undefined') {
  loadCacheFromStorage();
}

export function detectTextLanguage(text: string): AppLang {
  const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? []).length;
  const latinChars = (text.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) ?? []).length;
  if (arabicChars >= 2 && arabicChars >= latinChars * 0.25) {
    return 'ar';
  }
  return 'fr';
}

export function getSuggestedTargetLang(text: string): AppLang {
  return detectTextLanguage(text) === 'ar' ? 'fr' : 'ar';
}

function makeCacheKey(text: string, targetLang: AppLang): string {
  return `${targetLang}::${text.trim()}`;
}

export function getCachedTranslation(text: string, targetLang: AppLang): TranslationResult | null {
  return memoryCache.get(makeCacheKey(text, targetLang)) ?? null;
}

async function fetchSingleTranslation(item: QueueItem): Promise<TranslationResult> {
  const response = await fetch(`${API_BASE}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: item.text, targetLang: item.targetLang }),
  });
  const data = (await response.json().catch(() => ({}))) as Partial<TranslationResult> & { error?: string };
  if (!response.ok || !data.translatedText) {
    if (response.status === 404) {
      throw new Error('Service de traduction introuvable (/api/translate). Redéployez avec les fonctions serveur et GEMINI_API_KEY.');
    }
    throw new Error(data.error ?? 'Échec de la traduction automatique.');
  }
  return {
    translatedText: data.translatedText,
    sourceLang: data.sourceLang ?? detectTextLanguage(item.text),
    targetLang: data.targetLang ?? item.targetLang,
  };
}

async function resolveWithSingleFallback(items: QueueItem[]) {
  await Promise.all(
    items.map(async (item) => {
      try {
        const result = await fetchSingleTranslation(item);
        memoryCache.set(item.cacheKey, result);
        saveCacheToStorage();
        item.resolve(result);
      } catch (err) {
        item.reject(err);
      } finally {
        inflightRequests.delete(item.cacheKey);
      }
    })
  );
}

async function flushBatchQueue() {
  const current = batchQueue;
  batchQueue = [];
  batchTimer = null;

  if (current.length === 0) return;

  // Single item uses direct low-latency endpoint
  if (current.length === 1) {
    await resolveWithSingleFallback(current);
    return;
  }

  // Multiple items are translated together in one fast batch request
  try {
    const response = await fetch(`${API_BASE}/api/translate-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: current.map((c) => ({ text: c.text, targetLang: c.targetLang })),
      }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      results?: Array<TranslationResult | null>;
      error?: string;
    };

    if (!response.ok || !Array.isArray(data.results)) {
      await resolveWithSingleFallback(current);
      return;
    }

    const missing: QueueItem[] = [];
    current.forEach((item, idx) => {
      const res = data.results?.[idx];
      if (res && res.translatedText) {
        memoryCache.set(item.cacheKey, res);
        item.resolve(res);
        inflightRequests.delete(item.cacheKey);
      } else {
        missing.push(item);
      }
    });
    saveCacheToStorage();

    if (missing.length > 0) {
      await resolveWithSingleFallback(missing);
    }
  } catch {
    await resolveWithSingleFallback(current);
  }
}

export function translateText(
  text: string,
  targetLang?: AppLang,
  options?: { immediate?: boolean }
): Promise<TranslationResult> {
  const trimmed = text.trim();
  const sourceLang = detectTextLanguage(trimmed);
  const resolvedTarget: AppLang = targetLang ?? (sourceLang === 'ar' ? 'fr' : 'ar');
  const key = makeCacheKey(trimmed, resolvedTarget);

  const cached = memoryCache.get(key);
  if (cached) {
    return Promise.resolve(cached);
  }

  const inflight = inflightRequests.get(key);
  if (inflight) {
    return inflight;
  }

  const promise = new Promise<TranslationResult>((resolve, reject) => {
    batchQueue.push({
      text: trimmed,
      targetLang: resolvedTarget,
      cacheKey: key,
      resolve,
      reject,
    });

    if (options?.immediate || batchQueue.length >= 15) {
      if (batchTimer !== null) {
        window.clearTimeout(batchTimer);
        batchTimer = null;
      }
      void flushBatchQueue();
    } else if (batchTimer === null) {
      batchTimer = window.setTimeout(() => {
        void flushBatchQueue();
      }, 40);
    }
  });

  inflightRequests.set(key, promise);
  return promise;
}
