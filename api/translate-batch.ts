import { GoogleGenAI } from '@google/genai';

interface ServerlessReq {
  method?: string;
  body?: Record<string, unknown>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
  end: () => void;
}

interface TranslationItem {
  translatedText: string;
  sourceLang: 'fr' | 'ar';
  targetLang: 'fr' | 'ar';
}

const serverCache = new Map<string, TranslationItem>();

function detectLanguage(text: string): 'ar' | 'fr' {
  const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? []).length;
  const latinChars = (text.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) ?? []).length;
  return arabicChars >= 2 && arabicChars >= latinChars * 0.25 ? 'ar' : 'fr';
}

function cleanTranslatedText(raw: string): string {
  let out = raw.trim();
  if ((out.startsWith('"') && out.endsWith('"')) || (out.startsWith('“') && out.endsWith('”'))) {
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

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Méthode non autorisée.' });
    return;
  }

  try {
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Liste de textes invalide.' });
      return;
    }

    const limited = items.slice(0, 20).map((item: { text?: unknown; targetLang?: unknown }, idx: number) => {
      const text = typeof item?.text === 'string' ? item.text.trim().slice(0, 2500) : '';
      const sourceLang = detectLanguage(text);
      const targetLang: 'fr' | 'ar' =
        item?.targetLang === 'fr' || item?.targetLang === 'ar'
          ? item.targetLang
          : sourceLang === 'ar'
            ? 'fr'
            : 'ar';
      return { idx, text, sourceLang, targetLang, cacheKey: `${targetLang}::${text}` };
    });

    const results: Array<TranslationItem | null> = new Array(limited.length).fill(null);
    const pending: typeof limited = [];

    for (const entry of limited) {
      if (!entry.text || entry.sourceLang === entry.targetLang) {
        results[entry.idx] = { translatedText: entry.text, sourceLang: entry.sourceLang, targetLang: entry.targetLang };
        continue;
      }
      const hit = serverCache.get(entry.cacheKey);
      if (hit) {
        results[entry.idx] = hit;
      } else {
        pending.push(entry);
      }
    }

    if (pending.length === 0) {
      res.status(200).json({ results, cached: true });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Clé GEMINI_API_KEY absente sur le serveur Vercel (ajoutez-la dans Project Settings > Environment Variables).',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const payload = pending.map((p, i) => ({ i, target: p.targetLang, text: p.text }));

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: JSON.stringify(payload),
      system_instruction:
        'Tu es un traducteur bilingue instantané français/arabe pour "Bâtiment 54". Pour chaque élément du tableau JSON reçu, traduis "text" vers la langue "target" ("ar" = arabe moderne clair et naturel, "fr" = français naturel et courant). Comprends la darja/arabe maghrébin. Préserve emojis, noms propres, numéros d’appartement, dates, heures, montants en dinars algériens (DA) et retours à la ligne. Renvoie strictement un tableau JSON avec "i" et "translatedText".',
      generation_config: { thinking_level: 'minimal' },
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
      const clean: TranslationItem = {
        translatedText: cleanedText,
        sourceLang: targetEntry.sourceLang,
        targetLang: targetEntry.targetLang,
      };
      if (serverCache.size >= 400) {
        const firstKey = serverCache.keys().next().value;
        if (firstKey) serverCache.delete(firstKey);
      }
      serverCache.set(targetEntry.cacheKey, clean);
      results[targetEntry.idx] = clean;
    }

    res.status(200).json({ results });
  } catch (error) {
    const errObj = error as { status?: number; message?: string };
    console.error('Vercel batch translate error:', errObj?.message ?? error);
    res.status(errObj?.status && errObj.status >= 400 ? errObj.status : 500).json({
      error: 'Échec de la traduction groupée. Veuillez réessayer.',
    });
  }
}
