import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { genererBrouillon, resumerArticle } from '../services/geminiService.js';


const router = express.Router();

router.post('/draft', protect, async (req, res) => {
  const { titre } = req.body;

  if (!titre || titre.trim().length < 3) {
    return res.status(400).json({ message: 'Titre requis (3 caractères minimum).' });
  }

  try {
    const brouillon = await genererBrouillon(titre.trim());
    return res.status(200).json({ brouillon });
  } catch (err) {
    console.error('Erreur Gemini :', err.message);
    return res.status(502).json({ message: 'Erreur lors de la génération Gemini.' });
  }
});
router.post('/summarize', protect, async (req, res) => {
  const { titre, contenu } = req.body;

  if (!titre || !contenu) {
    return res.status(400).json({ message: 'Titre et contenu requis.' });
  }

  try {
    const synthese = await resumerArticle(titre.trim(), contenu);
    return res.status(200).json(synthese);
  } catch (err) {
    console.error('Erreur Gemini :', err.message);
    return res.status(502).json({ message: 'Erreur lors de la synthèse Gemini.' });
  }
});
export default router;