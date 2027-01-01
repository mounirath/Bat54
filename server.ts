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
  if (arabicChars > 0 && arabicChars >= latinChars * 0.35) {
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

      const targetName =
        targetLang === 'ar'
          ? 'arabe moderne clair, fluide et naturel'
          : 'français naturel, clair et courant';
      const sourceName = sourceLang === 'ar' ? 'arabe' : 'français';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: trimmed,
        system_instruction: `Tu es un traducteur instantané bilingue pour l'application de voisinage "Bâtiment 54". Traduis fidèlement du ${sourceName} vers le ${targetName}. Préserve le ton, les noms propres, les numéros d'appartement (ex: Appt 04), les dates, les heures, les montants en euros et les retours à la ligne. Renvoie UNIQUEMENT le texte traduit, sans guillemets ni explication.`,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const translatedText = interaction.output_text?.trim();
      if (!translatedText) {
        res.status(502).json({ error: 'Réponse vide du service de traduction.' });
        return;
      }

      const result = { translatedText, sourceLang, targetLang };
      setServerCache(cacheKey, result);
      res.json(result);
    } catch (error) {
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
        if (!entry.text) {
          results[entry.idx] = { translatedText: '', sourceLang: entry.sourceLang, targetLang: entry.targetLang };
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

      const payload = pending.map((p, i) => ({
        i,
        target: p.targetLang === 'ar' ? 'ar' : 'fr',
        text: p.text,
      }));

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: JSON.stringify(payload),
        system_instruction:
          'Tu es un traducteur bilingue instantané français/arabe pour une application de voisinage ("Bâtiment 54"). Pour chaque élément du tableau JSON reçu, traduis "text" vers la langue "target" ("ar" = arabe moderne clair et naturel, "fr" = français naturel et courant). Conserve les noms propres, numéros d’appartement, heures, dates, montants en euros et retours à la ligne. Renvoie strictement le tableau JSON avec les champs "i" et "translatedText".',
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

      const rawJson = interaction.output_text?.trim() || '[]';
      const parsed = JSON.parse(rawJson) as Array<{ i: number; translatedText: string }>;

      for (const row of parsed) {
        const targetEntry = pending[row.i];
        if (!targetEntry || typeof row.translatedText !== 'string') continue;
        const clean = {
          translatedText: row.translatedText.trim(),
          sourceLang: targetEntry.sourceLang,
          targetLang: targetEntry.targetLang,
        };
        setServerCache(targetEntry.cacheKey, clean);
        results[targetEntry.idx] = clean;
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
