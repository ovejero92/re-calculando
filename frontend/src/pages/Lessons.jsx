// Catálogo plano de lecciones, agrupado por rama. Es la pestaña "Lecciones"
// del bottom-nav: ofrece una vista directa de todo el contenido sin pasar por
// el dashboard. También sirve como destino del link "ver más" de cada rama.

import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout.jsx';
import LessonCard from '../components/LessonCard.jsx';
import { useLessons } from '../hooks/useLessons.js';
import { progressApi, reviewApi } from '../services/api.js';
import { useNavigate } from 'react-router-dom';

const BRANCH_LABEL = {
  aritmetica: 'Aritmética',
  fracciones: 'Fracciones',
  porcentajes: 'Porcentajes',
  numeros: 'Números',
};

export default function Lessons() {
  const { lessons, loading } = useLessons();
  const [progressByLesson, setProgressByLesson] = useState({});
  const [reviewCount, setReviewCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    Promise.all([progressApi.list(), reviewApi.get()])
      .then(([progressRes, reviewRes]) => {
        if (cancelled) return;
        const map = {};
        for (const item of progressRes.items || []) map[item.lessonId] = item;
        setProgressByLesson(map);
        setReviewCount((reviewRes.exercises || []).length);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const lessonsByBranch = useMemo(() => {
    const groups = new Map();
    for (const lesson of lessons) {
      if (!groups.has(lesson.branch)) groups.set(lesson.branch, []);
      groups.get(lesson.branch).push(lesson);
    }
    return groups;
  }, [lessons]);

  return (
    <Layout wide>
      <h1>Lecciones</h1>
      <p className="muted">Elegí por dónde seguir.</p>

      {reviewCount > 0 && (
        <div className="continue-card" style={{ marginBottom: 28 }}>
          <span className="continue-card__eyebrow">Modo repaso</span>
          <h2>Repasá lo que te costó</h2>
          <p className="continue-card__meta">
            Tenés {reviewCount} ejercicio{reviewCount === 1 ? '' : 's'} para
            volver a practicar.
          </p>
          <button type="button" onClick={() => navigate('/review')}>
            Empezar repaso
          </button>
        </div>
      )}

      {loading && <p className="muted">Cargando…</p>}

      {Array.from(lessonsByBranch.entries()).map(([branch, items]) => (
        <div key={branch} id={branch} className="branch-group">
          <h2 className="branch-group__title">
            {BRANCH_LABEL[branch] || branch}
          </h2>
          <div className="lesson-grid">
            {items.map((lesson) => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                progress={progressByLesson[lesson.id]}
              />
            ))}
          </div>
        </div>
      ))}
    </Layout>
  );
}
