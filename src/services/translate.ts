import { AppLang } from '../i18n/I18nContext';

const CACHE_KEY = 'batiment54_translations_v1';

interface TranslationResult {
  translatedText: string;
  sourceLang: AppLang;
  targetLang: AppLang;
}

const memoryCache = new Map<string, TranslationResult>();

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
    const entries = Array.from(memoryCache.entries()).slice(-150);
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
  if (arabicChars > 0 && arabicChars >= latinChars * 0.4) {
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

export async function translateText(
  text: string,
  targetLang?: AppLang
): Promise<TranslationResult> {
  const trimmed = text.trim();
  const sourceLang = detectTextLanguage(trimmed);
  const resolvedTarget: AppLang = targetLang ?? (sourceLang === 'ar' ? 'fr' : 'ar');
  const key = makeCacheKey(trimmed, resolvedTarget);

  const cached = memoryCache.get(key);
  if (cached) {
    return cached;
  }

  const response = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: trimmed, targetLang: resolvedTarget }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    translatedText?: string;
    sourceLang?: AppLang;
    targetLang?: AppLang;
    error?: string;
  };

  if (!response.ok || !data.translatedText) {
    throw new Error(data.error ?? 'Échec de la traduction automatique.');
  }

  const result: TranslationResult = {
    translatedText: data.translatedText,
    sourceLang: data.sourceLang ?? sourceLang,
    targetLang: data.targetLang ?? resolvedTarget,
  };

  memoryCache.set(key, result);
  saveCacheToStorage();
  return result;
}
