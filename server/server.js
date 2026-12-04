import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import aiRoutes from './routes/aiRoutes.js';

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
// Compte test pre-enregistre : etudiant@polytecsousse.tn / mern2026
const users = [
  {
    id: 1,
    name: 'Dr. Abdelweheb GUEDDES',
    email: 'etudiant@polytecsousse.tn',
    passwordHash: bcrypt.hashSync('mern2026', 10),
    role: 'author'
  }
];

let articles = [
  {
    id: 1,
    titre: 'Securite Stateless avec JWT',
    auteur: 'Dr. Abdelweheb GUEDDES',
    categorie: 'Cybersecurite',
    contenu: 'Un jeton JWT signe avec HMAC-SHA256 permet au serveur Express de verifier l identite du client sans stocker de session en RAM.'
  },
  {
    id: 2,
    titre: 'Gestion de Session dans Redux Toolkit',
    auteur: 'Ing. Slim',
    categorie: 'Architecture',
    contenu: 'Stocker { user, token } dans un authSlice Redux permet de suivre auth/loginSuccess et auth/logout en direct dans Redux DevTools.'
  },
  {
    id: 3,
    titre: 'Composant Sentinelle ProtectedRoute',
    auteur: 'Dr. Abdelweheb GUEDDES',
    categorie: 'Front-End',
    contenu: 'Un wrapper de 8 lignes lit state.auth.user via useSelector() et redirige les visiteurs non connectes vers /login.'
  }
];

function protect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Acces refuse : jeton JWT manquant.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Jeton JWT invalide ou expire.' });
  }
}

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Tous les champs sont obligatoires.' });
  }
  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ message: 'Cet email est deja enregistre.' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = { id: Date.now(), name, email, passwordHash, role: 'author' };
  users.push(newUser);
  const userPublic = { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role };
  const token = jwt.sign(userPublic, JWT_SECRET, { expiresIn: '2h' });
  res.status(201).json({ token, user: userPublic });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
  }
  const userPublic = { id: user.id, name: user.name, email: user.email, role: user.role };
  const token = jwt.sign(userPublic, JWT_SECRET, { expiresIn: '2h' });
  res.status(200).json({ token, user: userPublic });
});

app.get('/api/articles', (req, res) => res.status(200).json(articles));

app.get('/api/articles/:id', (req, res) => {
  const article = articles.find((a) => a.id === parseInt(req.params.id, 10));
  if (!article) return res.status(404).json({ message: 'Article introuvable.' });
  res.status(200).json(article);
});

app.post('/api/articles', protect, (req, res) => {
  const { titre, categorie, contenu } = req.body;
  if (!titre || !contenu) {
    return res.status(400).json({ message: 'Titre et contenu requis.' });
  }
  const nouvelArticle = {
    id: Date.now(),
    titre,
    categorie: categorie || 'Cybersecurite',
    auteur: req.user.name,
    contenu
  };
  articles = [nouvelArticle, ...articles];
  res.status(201).json(nouvelArticle);
});

app.delete('/api/articles/:id', protect, (req, res) => {
  const id = parseInt(req.params.id, 10);
  articles = articles.filter((a) => a.id !== id);
  res.status(200).json({ message: 'Article supprime.', id });
});
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    uptimeSeconds: Math.floor(process.uptime())
  });
});
app.listen(PORT, () => {
  console.log(`[API Express + JWT] Serveur actif sur http://localhost:${PORT}`);
  console.log('Compte test : etudiant@polytecsousse.tn / mern2026');
});
