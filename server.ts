import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Server-side cache so identical texts across the 40 tenants translate instantly
const serverTranslationCache = new Map<string, { translatedText: string; sourceLang: 'fr' | 'ar'; targetLang: 'fr' | 'ar' }>();
const MAX_CACHE_ENTRIES = 600;

function setServerCache(key: string, value: { translatedText: string; sourceLang: 'fr' | 'ar'; targetLang: 'fr' | 'ar' }) {
  if (serverTranslationCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = serverTranslationCache.keys().next().value;
    if (firstKey) serverTranslationCache.delete(firstKey);
  }
  serverTranslationCache.set(key, value);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function detectLanguage(text: string): 'ar' | 'fr' {
  const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? []).length;
  const latinChars = (text.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) ?? []).length;
  if (arabicChars >= 2 && arabicChars >= latinChars * 0.25) {
    return 'ar';
  }
  return 'fr';
}

function resolveTarget(text: string, requested?: unknown): { sourceLang: 'fr' | 'ar'; targetLang: 'fr' | 'ar' } {
  const sourceLang = detectLanguage(text);
  const targetLang: 'fr' | 'ar' =
    requested === 'fr' || requested === 'ar'
      ? requested
      : sourceLang === 'ar'
        ? 'fr'
        : 'ar';
  return { sourceLang, targetLang };
}

function cleanTranslatedText(raw: string): string {
  let out = raw.trim();
  if (
    (out.startsWith('"') && out.endsWith('"')) ||
    (out.startsWith('“') && out.endsWith('”'))
  ) {
    out = out.slice(1, -1).trim();
  }
  return out;
}

function extractJsonArray(raw: string): Array<{ i: number; translatedText: string }> {
  const stripped = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(stripped);
  if (!Array.isArray(parsed)) {
    throw new Error('Batch response is not a JSON array');
  }
  return parsed as Array<{ i: number; translatedText: string }>;
}

const CONDO_GLOSSARY_NOTE =
  'Glossaire du bâtiment : syndic = إدارة العمارة, copropriété = الملكية المشتركة, ascenseur = المصعد, étage = الطابق, RDC (rez-de-chaussée) = الطابق الأرضي, cotisation = المستحق / الاشتراك, travaux = الأشغال, interphone = الإنترفون, badge = البطاقة / المفتاح الإلكتروني, boîte aux lettres = صندوق البريد, parking = موقف السيارات, terrasse = السطح, hall = المدخل, voisin = جار, Appt = شقة. Comprends également les expressions courantes en darja/arabe maghrébin et traduis-les en français clair et respectueux.';

async function translateSingleWithGemini(
  ai: GoogleGenAI,
  text: string,
  sourceLang: 'fr' | 'ar',
  targetLang: 'fr' | 'ar'
): Promise<{ translatedText: string; sourceLang: 'fr' | 'ar'; targetLang: 'fr' | 'ar' }> {
  if (sourceLang === targetLang) {
    return { translatedText: text, sourceLang, targetLang };
  }
  const targetName =
    targetLang === 'ar'
      ? 'arabe moderne standard clair, naturel et accessible à tous'
      : 'français naturel, clair, poli et courant';
  const sourceName = sourceLang === 'ar' ? 'arabe' : 'français';

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: text,
    system_instruction: `Tu es un traducteur instantané bilingue expert pour l'application de copropriété "Bâtiment 54". Traduis fidèlement et naturellement du ${sourceName} vers le ${targetName}. ${CONDO_GLOSSARY_NOTE} Préserve le ton, les emojis, les noms propres, les numéros d'appartement (ex: Appt 04), les dates, les heures, les montants en dinars algériens (DA) et les retours à la ligne. Renvoie UNIQUEMENT le texte traduit, sans guillemets ni commentaire.`,
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
  });

  const translatedText = cleanTranslatedText(interaction.output_text ?? '');
  if (!translatedText) {
    throw new Error('EMPTY_TRANSLATION');
  }
  return { translatedText, sourceLang, targetLang };
}

function handleGeminiError(error: unknown, res: express.Response) {
  const errObj = error as { status?: number; message?: string };
  console.error('Translation error:', errObj?.message ?? error);

  if (errObj?.status === 403 || errObj?.status === 400) {
    res.status(errObj.status).json({
      error: 'Clé API invalide ou non autorisée. Vérifiez Settings > Secrets.',
    });
    return;
  }
  if (errObj?.status === 429) {
    res.status(429).json({
      error: 'Quota de traduction temporairement atteint. Réessayez dans un instant.',
    });
    return;
  }
  res.status(500).json({
    error: 'Échec de la traduction automatique. Veuillez réessayer.',
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/translate', async (req, res) => {
    try {
      const { text, targetLang: reqTarget } = req.body ?? {};

      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Texte à traduire manquant.' });
        return;
      }

      if (text.length > 4000) {
        res.status(400).json({ error: 'Texte trop long (4 000 caractères max).' });
        return;
      }

      const trimmed = text.trim();
      const { sourceLang, targetLang } = resolveTarget(trimmed, reqTarget);
      if (sourceLang === targetLang) {
        res.json({ translatedText: trimmed, sourceLang, targetLang, cached: true });
        return;
      }

      const cacheKey = `${targetLang}::${trimmed}`;
      const cached = serverTranslationCache.get(cacheKey);
      if (cached) {
        res.json({ ...cached, cached: true });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Service de traduction non configuré (clé API Gemini absente dans Settings > Secrets).',
        });
        return;
      }

      const result = await translateSingleWithGemini(ai, trimmed, sourceLang, targetLang);
      setServerCache(cacheKey, result);
      res.json(result);
    } catch (error) {
      if (error instanceof Error && error.message === 'EMPTY_TRANSLATION') {
        res.status(502).json({ error: 'Réponse vide du service de traduction.' });
        return;
      }
      handleGeminiError(error, res);
    }
  });

  app.post('/api/translate-batch', async (req, res) => {
    try {
      const { items } = req.body ?? {};
      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Liste de textes invalide.' });
        return;
      }

      const limited = items.slice(0, 20).map((item: { text?: unknown; targetLang?: unknown }, idx: number) => {
        const rawText = typeof item?.text === 'string' ? item.text.trim().slice(0, 2500) : '';
        const { sourceLang, targetLang } = resolveTarget(rawText, item?.targetLang);
        return { idx, text: rawText, sourceLang, targetLang, cacheKey: `${targetLang}::${rawText}` };
      });

      const results: Array<{ translatedText: string; sourceLang: 'fr' | 'ar'; targetLang: 'fr' | 'ar' } | null> =
        new Array(limited.length).fill(null);
      const pending: typeof limited = [];

      for (const entry of limited) {
        if (!entry.text || entry.sourceLang === entry.targetLang) {
          results[entry.idx] = { translatedText: entry.text, sourceLang: entry.sourceLang, targetLang: entry.targetLang };
          continue;
        }
        const hit = serverTranslationCache.get(entry.cacheKey);
        if (hit) {
          results[entry.idx] = hit;
        } else {
          pending.push(entry);
        }
      }

      if (pending.length === 0) {
        res.json({ results, cached: true });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Service de traduction non configuré (clé API Gemini absente dans Settings > Secrets).',
        });
        return;
      }

      if (pending.length === 1) {
        const single = pending[0];
        const clean = await translateSingleWithGemini(ai, single.text, single.sourceLang, single.targetLang);
        setServerCache(single.cacheKey, clean);
        results[single.idx] = clean;
        res.json({ results });
        return;
      }

      const payload = pending.map((p, i) => ({
        i,
        target: p.targetLang === 'ar' ? 'ar' : 'fr',
        text: p.text,
      }));

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: JSON.stringify(payload),
          system_instruction: `Tu es un traducteur bilingue instantané français/arabe expert pour l'application de copropriété "Bâtiment 54". Pour chaque élément du tableau JSON reçu, traduis "text" vers la langue "target" ("ar" = arabe moderne standard clair et naturel, "fr" = français naturel, poli et courant). ${CONDO_GLOSSARY_NOTE} Conserve les emojis, noms propres, numéros d'appartement, heures, dates, montants en dinars algériens (DA) et retours à la ligne. Renvoie strictement le tableau JSON avec les champs "i" et "translatedText".`,
          generation_config: {
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  i: { type: 'integer' },
                  translatedText: { type: 'string' },
                },
                required: ['i', 'translatedText'],
              },
            },
          },
          store: false,
        });

        const parsed = extractJsonArray(interaction.output_text ?? '[]');

        for (const row of parsed) {
          const targetEntry = pending[row.i];
          if (!targetEntry || typeof row.translatedText !== 'string') continue;
          const cleanedText = cleanTranslatedText(row.translatedText);
          if (!cleanedText) continue;
          const clean = {
            translatedText: cleanedText,
            sourceLang: targetEntry.sourceLang,
            targetLang: targetEntry.targetLang,
          };
          setServerCache(targetEntry.cacheKey, clean);
          results[targetEntry.idx] = clean;
        }
      } catch (batchErr) {
        console.warn('Batch translation parse/call failed, falling back to single calls:', batchErr);
      }

      // Retry any missing items individually so a partial batch never fails silently
      const missing = pending.filter((entry) => !results[entry.idx]);
      if (missing.length > 0) {
        await Promise.allSettled(
          missing.map(async (entry) => {
            const clean = await translateSingleWithGemini(ai, entry.text, entry.sourceLang, entry.targetLang);
            setServerCache(entry.cacheKey, clean);
            results[entry.idx] = clean;
          })
        );
      }

      res.json({ results });
    } catch (error) {
      handleGeminiError(error, res);
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Application non compilée.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bâtiment 54 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
