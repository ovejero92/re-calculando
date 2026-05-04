// Tarjeta clickeable que representa una lección en el dashboard. Recibe la
// lesson y, opcionalmente, el progreso del usuario para esa lección. Muestra
// rama, dificultad, tiempo estimado y un badge "Completada" cuando aplica.

import { Link } from 'react-router-dom';

const BRANCH_LABEL = {
  aritmetica: 'Aritmética',
  fracciones: 'Fracciones',
  porcentajes: 'Porcentajes',
  numeros: 'Números',
};

export default function LessonCard({ lesson, progress }) {
  const completed = Boolean(progress?.completedAt);
  const xpTotal = (lesson.exercises || []).reduce(
    (acc, ex) => acc + (ex.points || 0),
    0
  );

  return (
    <Link to={`/lesson/${lesson.id}`} className="lesson-card">
      <div className="lesson-card__header">
        <span className="lesson-card__branch">
          {BRANCH_LABEL[lesson.branch] || lesson.branch}
        </span>
        <span className="lesson-card__difficulty">
          {'★'.repeat(lesson.difficulty || 1)}
        </span>
      </div>
      <h3 className="lesson-card__title">{lesson.title}</h3>
      <div className="lesson-card__meta">
        <span>~{lesson.estimatedMinutes} min</span>
        <span>{xpTotal} XP máx.</span>
      </div>
      {completed && (
        <span className="lesson-card__badge">
          Completada · {progress.score} pts
        </span>
      )}
    </Link>
  );
}
