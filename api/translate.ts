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

const serverCache = new Map<string, { translatedText: string; sourceLang: 'fr' | 'ar'; targetLang: 'fr' | 'ar' }>();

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

export const config = {
  maxDuration: 30,
};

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
    const rawText = req.body?.text;
    const reqTarget = req.body?.targetLang;

    if (typeof rawText !== 'string' || !rawText.trim()) {
      res.status(400).json({ error: 'Texte à traduire manquant.' });
      return;
    }

    if (rawText.length > 4000) {
      res.status(400).json({ error: 'Texte trop long (4 000 caractères max).' });
      return;
    }

    const trimmed = rawText.trim();
    const sourceLang = detectLanguage(trimmed);
    const targetLang: 'fr' | 'ar' =
      reqTarget === 'fr' || reqTarget === 'ar'
        ? reqTarget
        : sourceLang === 'ar'
          ? 'fr'
          : 'ar';

    if (sourceLang === targetLang) {
      res.status(200).json({ translatedText: trimmed, sourceLang, targetLang, cached: true });
      return;
    }

    const cacheKey = `${targetLang}::${trimmed}`;
    const cached = serverCache.get(cacheKey);
    if (cached) {
      res.status(200).json({ ...cached, cached: true });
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

    const targetName =
      targetLang === 'ar'
        ? 'arabe moderne standard clair, naturel et accessible à tous'
        : 'français naturel, clair, poli et courant';
    const sourceName = sourceLang === 'ar' ? 'arabe' : 'français';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: trimmed,
      system_instruction: `Tu es un traducteur instantané bilingue expert pour l'application de copropriété "Bâtiment 54". Traduis fidèlement et naturellement du ${sourceName} vers le ${targetName}. Glossaire : syndic = إدارة العمارة, ascenseur = المصعد, étage = الطابق, RDC = الطابق الأرضي, cotisation = المستحق / الاشتراك, travaux = الأشغال, voisin = جار, Appt = شقة. Comprends également les expressions courantes en darja/arabe maghrébin. Préserve emojis, noms propres, numéros d'appartement, dates, heures, montants en dinars algériens (DA) et retours à la ligne. Renvoie UNIQUEMENT le texte traduit.`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const translatedText = cleanTranslatedText(interaction.output_text ?? '');
    if (!translatedText) {
      res.status(502).json({ error: 'Réponse vide du service de traduction.' });
      return;
    }

    const result = { translatedText, sourceLang, targetLang };
    if (serverCache.size >= 400) {
      const firstKey = serverCache.keys().next().value;
      if (firstKey) serverCache.delete(firstKey);
    }
    serverCache.set(cacheKey, result);
    res.status(200).json(result);
  } catch (error) {
    const errObj = error as { status?: number; message?: string };
    console.error('Vercel translate error:', errObj?.message ?? error);
    res.status(errObj?.status && errObj.status >= 400 ? errObj.status : 500).json({
      error: 'Échec de la traduction automatique. Veuillez réessayer.',
    });
  }
}
