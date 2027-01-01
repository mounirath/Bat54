import React, { useEffect, useState } from 'react';
import { Languages, Loader2 } from 'lucide-react';
import { AppLang, useI18n } from '../../i18n/I18nContext';
import {
  detectTextLanguage,
  getCachedTranslation,
  translateText,
} from '../../services/translate';

interface InlineTranslatorProps {
  text: string;
  autoTrigger?: boolean;
  onDark?: boolean;
  compact?: boolean;
}

export const InlineTranslator: React.FC<InlineTranslatorProps> = ({
  text,
  autoTrigger = false,
  onDark = false,
  compact = false,
}) => {
  const { lang, t } = useI18n();
  const detectedSource = detectTextLanguage(text);
  const desiredTarget: AppLang = autoTrigger
    ? lang
    : detectedSource === 'ar'
      ? 'fr'
      : 'ar';

  const cachedInitial = getCachedTranslation(text, desiredTarget);
  const [translated, setTranslated] = useState<string | null>(
    cachedInitial?.translatedText ?? null
  );
  const [sourceLang, setSourceLang] = useState<AppLang | null>(
    cachedInitial?.sourceLang ?? null
  );
  const [targetLang, setTargetLang] = useState<AppLang | null>(
    cachedInitial?.targetLang ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(Boolean(autoTrigger && detectedSource !== lang && cachedInitial));

  const needsAutoTranslate = autoTrigger && detectedSource !== lang;

  const runTranslation = async (target: AppLang) => {
    setLoading(true);
    setError('');
    try {
      const res = await translateText(text, target, { immediate: true });
      setTranslated(res.translatedText);
      setSourceLang(res.sourceLang);
      setTargetLang(res.targetLang);
      setVisible(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de traduction');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!needsAutoTranslate) {
      if (!autoTrigger) return;
      setVisible(false);
      setError('');
      return;
    }

    const cached = getCachedTranslation(text, lang);
    if (cached) {
      setTranslated(cached.translatedText);
      setSourceLang(cached.sourceLang);
      setTargetLang(cached.targetLang);
      setVisible(true);
      setLoading(false);
      setError('');
      return;
    }

    let active = true;
    setTranslated(null);
    setVisible(false);
    setLoading(true);
    setError('');
    translateText(text, lang)
      .then((res) => {
        if (!active) return;
        setTranslated(res.translatedText);
        setSourceLang(res.sourceLang);
        setTargetLang(res.targetLang);
        setVisible(true);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'خطأ في الترجمة'
              : 'Erreur de traduction'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [needsAutoTranslate, autoTrigger, lang, text]);

  if (!text.trim()) return null;

  const buttonLabel = loading
    ? t.translating
    : visible
      ? t.hideTranslation
      : desiredTarget === 'ar'
        ? t.translateToAr
        : t.translateToFr;

  return (
    <div className={compact ? 'mt-1' : 'mt-2'}>
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          if (visible && translated) {
            setVisible(false);
          } else if (translated && targetLang === desiredTarget) {
            setVisible(true);
          } else {
            void runTranslation(desiredTarget);
          }
        }}
        className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors disabled:opacity-60 ${
          onDark
            ? 'text-white/85 hover:text-white'
            : 'text-[#A63D32] hover:text-[#7D2B22]'
        }`}
      >
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Languages className="h-3 w-3" />
        )}
        <span>{buttonLabel}</span>
      </button>

      {error && (
        <div
          className={`mt-1 flex flex-wrap items-center gap-2 text-[11px] ${
            onDark ? 'text-[#FFE0D9]' : 'text-[#A63D32]'
          }`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void runTranslation(desiredTarget)}
            className={`font-semibold underline ${onDark ? 'text-white' : 'text-[#8C3127]'}`}
          >
            {lang === 'ar' ? 'إعادة المحاولة' : 'Réessayer'}
          </button>
        </div>
      )}

      {visible && translated && (
        <div
          dir={targetLang === 'ar' ? 'rtl' : 'ltr'}
          className={`mt-1.5 rounded-xl px-3 py-2 text-[13px] leading-relaxed ${
            onDark
              ? 'bg-black/20 text-[#FBF7F2]'
              : 'border border-[#EAE1D5] bg-[#FBF7F2] text-[#2C2420]'
          }`}
        >
          <div
            className={`mb-0.5 text-[10px] font-medium ${
              onDark ? 'text-white/70' : 'text-[#847871]'
            }`}
          >
            {sourceLang === 'ar' ? t.translatedFromAr : t.translatedFromFr}
          </div>
          <p className="whitespace-pre-wrap">{translated}</p>
        </div>
      )}
    </div>
  );
};
