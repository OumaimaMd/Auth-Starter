import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

export default function ArticleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);
  const [synthese, setSynthese] = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [erreurIA, setErreurIA] = useState('');

  useEffect(() => {
    api.get(`/articles/${id}`).then((res) => setArticle(res.data)).catch(() => {});
  }, [id]);
  const handleResumer = async () => {
  try {
    setErreurIA('');
    setLoadingAI(true);

    const res = await api.post('/ai/summarize', {
      titre: article.titre,
      contenu: article.contenu
    });

    setSynthese(res.data);
  } catch (err) {
    setErreurIA(err.response?.data?.message || 'Erreur lors du résumé.');
  } finally {
    setLoadingAI(false);
  }
};
  // Defi 1 : Lire user avec useSelector((state) => state.auth.user) pour n'afficher Supprimer que si connecte
  const handleDelete = async () => {
    await api.delete(`/articles/${id}`);
    navigate('/articles');
  };

  if (!article) return <p style={{ padding: '30px' }}>Chargement...</p>;

  return (
    <article style={{ background: 'white', padding: '28px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="badge">{article.categorie}</span>
        <button onClick={handleDelete} style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
          Supprimer (JWT)
        </button>
      </div>
      <div style={{ marginTop: '20px' }}>
  <button type="button" onClick={handleResumer} disabled={loadingAI}>
    {loadingAI ? 'Analyse en cours...' : 'Résumer en 3 points clés'}
  </button>

  {erreurIA && <p style={{ color: '#b91c1c' }}>{erreurIA}</p>}

  {synthese && (
    <section>
      <h3>Synthèse express · {synthese.tempsLecture} min de lecture</h3>
      <ul>
        {synthese.points.map((point, index) => (
          <li key={index}>{point}</li>
        ))}
      </ul>
    </section>
  )}
</div>
      <h1 style={{ fontSize: '1.8rem', margin: '12px 0 8px' }}>{article.titre}</h1>
      <p style={{ color: '#64748b', marginBottom: '20px' }}>Par <strong>{article.auteur}</strong></p>
      
      <p style={{ lineHeight: 1.7 }}>{article.contenu}</p>
      <div style={{ marginTop: '24px' }}><Link to="/articles">&larr; Retour au catalogue</Link></div>
    </article>
  );
}
