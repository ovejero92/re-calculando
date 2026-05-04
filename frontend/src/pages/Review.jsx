// Modo repaso. Trae del backend los ejercicios que el usuario falló y los
// arma como una pseudo-lección que se renderiza con el LessonPlayer. Este
// modo NO toca el progreso de las lecciones individuales: es práctica
// voluntaria. Por eso onComplete solo muestra el resultado y deja volver.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import LessonPlayer from '../components/LessonPlayer.jsx';
import { reviewApi } from '../services/api.js';

export default function Review() {
  const navigate = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    reviewApi
      .get()
      .then((data) => {
        if (cancelled) return;
        if ((data.exercises || []).length === 0) {
          setLesson({ empty: true });
        } else {
          setLesson({
            id: 'review',
            title: 'Repaso de ejercicios anteriores',
            exercises: data.exercises,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <Layout>
        <p className="muted">Cargando repaso…</p>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="card">
          <h2>No pudimos armar el repaso.</h2>
          <p className="muted">{error.message}</p>
          <button type="button" onClick={() => navigate('/lessons')}>
            Volver
          </button>
        </div>
      </Layout>
    );
  }

  if (lesson?.empty) {
    return (
      <Layout>
        <div className="card lesson-results">
          <h1>¡No tenés repaso pendiente!</h1>
          <p className="muted">
            Cuando falles algún ejercicio en una lección, va a aparecer acá
            para que lo revises.
          </p>
          <button type="button" onClick={() => navigate('/lessons')}>
            Ver lecciones
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout wide>
      <LessonPlayer
        lesson={lesson}
        onComplete={() => {}}
        onExit={() => navigate('/lessons')}
      />
    </Layout>
  );
}
