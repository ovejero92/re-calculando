// Página de ejecución de una lección. Lee el lessonId del URL, fetchea la
// lección y delega la UI al LessonPlayer. Cuando el motor avisa que terminó
// (onComplete), persistimos el progreso vía POST /api/progress; el resultado
// se le pasa al LessonPlayer como `submission` para que muestre racha/level.

import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import LessonPlayer from '../components/LessonPlayer.jsx';
import { useLesson } from '../hooks/useLessons.js';
import { progressApi } from '../services/api.js';

export default function Lesson() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lesson, loading, error } = useLesson(id);
  const [submission, setSubmission] = useState({ status: 'idle' });

  const handleComplete = useCallback(
    async ({ score, wrongAnswers }) => {
      setSubmission({ status: 'submitting' });
      try {
        const data = await progressApi.complete({
          lessonId: id,
          score,
          wrongAnswers,
        });
        setSubmission({ status: 'success', data });
      } catch (err) {
        setSubmission({ status: 'error', error: err });
      }
    },
    [id]
  );

  const handleExit = useCallback(() => {
    navigate('/dashboard');
  }, [navigate]);

  if (loading) {
    return (
      <div className="app-shell">
        <p className="muted">Cargando lección…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="app-shell">
        <div className="card">
          <h2>No pudimos cargar la lección.</h2>
          <p className="muted">{error.message}</p>
          <button type="button" onClick={handleExit}>
            Volver al dashboard
          </button>
        </div>
      </div>
    );
  }
  if (!lesson) return null;

  return (
    <div className="app-shell app-shell--wide">
      <LessonPlayer
        lesson={lesson}
        submission={submission}
        onComplete={handleComplete}
        onExit={handleExit}
      />
    </div>
  );
}
