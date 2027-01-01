import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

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
  if (arabicChars > 0 && arabicChars >= latinChars * 0.4) {
    return 'ar';
  }
  return 'fr';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/translate', async (req, res) => {
    try {
      const { text, targetLang } = req.body ?? {};

      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Texte à traduire manquant.' });
        return;
      }

      if (text.length > 4000) {
        res.status(400).json({ error: 'Texte trop long (4 000 caractères max).' });
        return;
      }

      const sourceLang = detectLanguage(text);
      const resolvedTarget: 'fr' | 'ar' =
        targetLang === 'fr' || targetLang === 'ar'
          ? targetLang
          : sourceLang === 'ar'
            ? 'fr'
            : 'ar';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Service de traduction non configuré (clé API Gemini absente dans Settings > Secrets).',
        });
        return;
      }

      const targetName = resolvedTarget === 'ar' ? 'arabe moderne clair et naturel' : 'français naturel et courant';
      const sourceName = sourceLang === 'ar' ? 'arabe' : 'français';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: text.trim(),
        system_instruction: `Tu es un traducteur bilingue expert pour une application de copropriété et de voisinage nommée "Bâtiment 54". Traduis fidèlement le message suivant du ${sourceName} vers le ${targetName}. Préserve le ton amical, les noms propres, les numéros d'appartement (ex: Appt 04), les dates, les montants en euros et les retours à la ligne. Renvoie UNIQUEMENT le texte traduit, sans guillemets, sans explication ni préambule.`,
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

      res.json({
        translatedText,
        sourceLang,
        targetLang: resolvedTarget,
      });
    } catch (error) {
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
