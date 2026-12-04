import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import aiRoutes from './routes/aiRoutes.js';
import User from './models/User.js';
import Article from './models/Article.js';

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'polytech_mern_s8_secret_2026';

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174'
)
  .split(',')
  .map((origin) => origin.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origine bloquée par CORS_ORIGINS'));
  }
}));

app.use(express.json());
app.use('/api/ai', aiRoutes);

function protect(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Acces refuse : jeton JWT manquant.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({
      message: 'Jeton JWT invalide ou expire.'
    });
  }
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Tous les champs sont obligatoires.'
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        message: 'Cet email est deja enregistre.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'author'
    });

    const userPublic = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(userPublic, JWT_SECRET, { expiresIn: '2h' });
    return res.status(201).json({ token, user: userPublic });
  } catch (err) {
    console.error('Erreur inscription :', err.message);
    return res.status(500).json({
      message: 'Erreur lors de l’inscription.'
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      return res.status(401).json({
        message: 'Email ou mot de passe incorrect.'
      });
    }

    const userPublic = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(userPublic, JWT_SECRET, { expiresIn: '2h' });
    return res.status(200).json({ token, user: userPublic });
  } catch (err) {
    console.error('Erreur connexion :', err.message);
    return res.status(500).json({
      message: 'Erreur lors de la connexion.'
    });
  }
});

app.get('/api/articles', async (_req, res) => {
  try {
    const articles = await Article.find().sort({ createdAt: -1 });
    return res.status(200).json(articles);
  } catch (err) {
    console.error('Erreur chargement articles :', err.message);
    return res.status(500).json({
      message: 'Erreur chargement articles.'
    });
  }
});

app.get('/api/articles/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Article introuvable.' });
    }

    const article = await Article.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ message: 'Article introuvable.' });
    }

    return res.status(200).json(article);
  } catch (err) {
    console.error('Erreur chargement article :', err.message);
    return res.status(500).json({
      message: 'Erreur chargement article.'
    });
  }
});

app.post('/api/articles', protect, async (req, res) => {
  try {
    const { titre, categorie, contenu } = req.body;

    if (!titre || !contenu) {
      return res.status(400).json({
        message: 'Titre et contenu requis.'
      });
    }

    const article = await Article.create({
      titre,
      categorie: categorie || 'Cybersecurite',
      auteur: req.user.name,
      contenu
    });

    return res.status(201).json(article);
  } catch (err) {
    console.error('Erreur publication :', err.message);
    return res.status(500).json({
      message: 'Erreur lors de la publication.'
    });
  }
});

app.delete('/api/articles/:id', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Article introuvable.' });
    }

    const article = await Article.findByIdAndDelete(req.params.id);
    if (!article) {
      return res.status(404).json({ message: 'Article introuvable.' });
    }

    return res.status(200).json({
      message: 'Article supprime.',
      id: req.params.id
    });
  } catch (err) {
    console.error('Erreur suppression :', err.message);
    return res.status(500).json({
      message: 'Erreur lors de la suppression.'
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'OK',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptimeSeconds: Math.floor(process.uptime())
  });
});

async function seedDatabase() {
  const email = 'etudiant@polytecsousse.tn';

  await User.updateOne(
    { email },
    {
      $setOnInsert: {
        name: 'Dr. Abdelweheb GUEDDES',
        email,
        passwordHash: await bcrypt.hash('mern2026', 10),
        role: 'author'
      }
    },
    { upsert: true }
  );

  if (await Article.countDocuments() === 0) {
    await Article.insertMany([
      {
        titre: 'Securite Stateless avec JWT',
        auteur: 'Dr. Abdelweheb GUEDDES',
        categorie: 'Cybersecurite',
        contenu: 'Un jeton JWT signe avec HMAC-SHA256 permet au serveur Express de verifier l identite du client sans stocker de session en RAM.'
      },
      {
        titre: 'Gestion de Session dans Redux Toolkit',
        auteur: 'Ing. Slim',
        categorie: 'Architecture',
        contenu: 'Stocker user et token dans un authSlice Redux permet de suivre auth/loginSuccess et auth/logout.'
      },
      {
        titre: 'Composant Sentinelle ProtectedRoute',
        auteur: 'Dr. Abdelweheb GUEDDES',
        categorie: 'Front-End',
        contenu: 'ProtectedRoute lit state.auth.user et redirige les visiteurs non connectes vers /login.'
      }
    ]);
  }
}

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await seedDatabase();

    console.log('MongoDB Atlas connecté.');

    app.listen(PORT, () => {
      console.log(`Serveur actif sur le port ${PORT}`);
    });
  } catch (err) {
    console.error('Erreur de démarrage :', err.message);
    process.exit(1);
  }
}

startServer();