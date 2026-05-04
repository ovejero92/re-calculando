// Dashboard principal del usuario autenticado.
//
// Layout:
//   - Header: saludo + chips con totalPoints y streak (🔥).
//   - Sección "Continuar aprendiendo": la próxima lección no completada según
//     el orden global. Si no hay ninguna pendiente, muestra mensaje de
//     finalizado.
//   - Sección "Ramas de matemática": una card por branch declarada con su
//     porcentaje de avance (lecciones completadas / lecciones de la branch).
//   - Sección "Logros": badges desbloqueados/bloqueados según stats.

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import AchievementBadge from '../components/AchievementBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useLessons } from '../hooks/useLessons.js';
import { authApi, progressApi } from '../services/api.js';
import { computeAchievements } from '../utils/achievements.js';

const BRANCHES = [
  { id: 'aritmetica', label: 'Aritmética', emoji: '➗' },
  { id: 'fracciones', label: 'Fracciones', emoji: '🍕' },
  { id: 'porcentajes', label: 'Porcentajes', emoji: '%' },
  { id: 'numeros', label: 'Números', emoji: '🔢' },
];

export default function Dashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { lessons, loading: loadingLessons } = useLessons();
  const [progressByLesson, setProgressByLesson] = useState({});
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([authApi.me(), progressApi.list()])
      .then(([meRes, progressRes]) => {
        if (cancelled) return;
        setStats(meRes.user);
        const map = {};
        for (const item of progressRes.items || []) map[item.lessonId] = item;
        setProgressByLesson(map);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const continueLesson = useMemo(() => {
    const incomplete = lessons.find((l) => !progressByLesson[l.id]);
    return incomplete || null;
  }, [lessons, progressByLesson]);

  const branchProgress = useMemo(() => {
    return BRANCHES.map((branch) => {
      const branchLessons = lessons.filter((l) => l.branch === branch.id);
      const completed = branchLessons.filter((l) => progressByLesson[l.id]).length;
      return {
        ...branch,
        total: branchLessons.length,
        completed,
        pct: branchLessons.length
          ? Math.round((completed / branchLessons.length) * 100)
          : 0,
      };
    });
  }, [lessons, progressByLesson]);

  const achievements = useMemo(
    () =>
      computeAchievements({
        totalPoints: stats?.totalPoints,
        streak: stats?.streak,
        bestStreak: stats?.bestStreak,
        lessonsCompleted: Object.keys(progressByLesson).length,
      }),
    [stats, progressByLesson]
  );

  return (
    <Layout wide>
      <header className="dashboard-header">
        <div className="dashboard-header__greeting">
          <h1>Hola, {currentUser?.displayName || 'estudiante'}</h1>
          <p>¿Sumamos un ratito hoy?</p>
        </div>
        <div className="dashboard-header__stats">
          <span className="stat-chip">⭐ {stats?.totalPoints ?? 0} XP</span>
          <span className="stat-chip stat-chip--streak">
            🔥 {stats?.streak ?? 0}
          </span>
        </div>
      </header>

      {/* Continuar aprendiendo */}
      <section className="section">
        <div className="section__header">
          <h2 className="section__title">Continuar aprendiendo</h2>
        </div>
        {loadingLessons ? (
          <p className="muted">Cargando…</p>
        ) : continueLesson ? (
          <div className="continue-card">
            <span className="continue-card__eyebrow">Tu próxima lección</span>
            <h2>{continueLesson.title}</h2>
            <p className="continue-card__meta">
              {(continueLesson.exercises || []).length} ejercicios · ~
              {continueLesson.estimatedMinutes} min
            </p>
            <button
              type="button"
              onClick={() => navigate(`/lesson/${continueLesson.id}`)}
            >
              Empezar
            </button>
          </div>
        ) : (
          <div className="empty-state">
            ¡Completaste todas las lecciones disponibles! Volvé pronto: vamos a
            ir agregando más.
          </div>
        )}
      </section>

      {/* Ramas */}
      <section className="section">
        <div className="section__header">
          <h2 className="section__title">Ramas de matemática</h2>
        </div>
        <div className="branches">
          {branchProgress.map((b) => (
            <Link
              key={b.id}
              to={`/lessons#${b.id}`}
              className={`branch-card${b.total === 0 ? ' branch-card--empty' : ''}`}
            >
              <div style={{ fontSize: 24 }} aria-hidden="true">{b.emoji}</div>
              <p className="branch-card__title">{b.label}</p>
              <p className="branch-card__progress">
                {b.total === 0
                  ? 'Próximamente'
                  : `${b.completed} de ${b.total} · ${b.pct}%`}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Logros */}
      <section className="section">
        <div className="section__header">
          <h2 className="section__title">Logros</h2>
        </div>
        <div className="achievements">
          {achievements.map((a) => (
            <AchievementBadge key={a.id} {...a} />
          ))}
        </div>
      </section>
    </Layout>
  );
}
