// Página de perfil. Muestra avatar de iniciales, stats globales (lecciones
// completadas, mejor racha, puntos totales) y la lista de lecciones
// completadas con fecha + puntaje. Permite editar el displayName en línea.

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import Avatar from '../components/Avatar.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useLessons } from '../hooks/useLessons.js';
import { authApi, progressApi } from '../services/api.js';

function formatDate(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function Profile() {
  const { currentUser, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const { lessons } = useLessons();

  const [stats, setStats] = useState(null);
  const [progressList, setProgressList] = useState([]);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([authApi.me(), progressApi.list()])
      .then(([meRes, progressRes]) => {
        if (cancelled) return;
        setStats(meRes.user);
        setProgressList(progressRes.items || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const lessonById = useMemo(() => {
    const map = new Map();
    for (const l of lessons) map.set(l.id, l);
    return map;
  }, [lessons]);

  const completedSorted = useMemo(() => {
    return [...progressList]
      .filter((p) => p.completedAt)
      .sort((a, b) => {
        const ta = a.completedAt ? new Date(a.completedAt).getTime() : 0;
        const tb = b.completedAt ? new Date(b.completedAt).getTime() : 0;
        return tb - ta;
      });
  }, [progressList]);

  function startEdit() {
    setDraftName(currentUser?.displayName || '');
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setError(null);
  }

  async function saveName() {
    setError(null);
    if (draftName.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile({ displayName: draftName.trim() });
      setStats((s) => ({ ...s, displayName: updated.displayName }));
      setEditing(false);
    } catch (err) {
      setError('No pudimos guardar. Probá de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <Layout>
      <div className="profile-header">
        <Avatar name={currentUser?.displayName} size="lg" />
        {editing ? (
          <div style={{ width: '100%', maxWidth: 320 }}>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              autoFocus
              maxLength={50}
            />
            {error && <div className="field-error">{error}</div>}
            <div className="btn-row" style={{ marginTop: 12 }}>
              <button
                type="button"
                onClick={saveName}
                disabled={saving}
              >
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1>{currentUser?.displayName || 'Estudiante'}</h1>
            <p>{currentUser?.email}</p>
            <button
              type="button"
              className="btn-ghost"
              onClick={startEdit}
            >
              Editar nombre
            </button>
          </>
        )}
      </div>

      <div className="profile-stats">
        <div className="profile-stat">
          <span className="profile-stat__value">
            {completedSorted.length}
          </span>
          <span className="profile-stat__label">Lecciones</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat__value">
            🔥 {stats?.bestStreak ?? 0}
          </span>
          <span className="profile-stat__label">Mejor racha</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat__value">{stats?.totalPoints ?? 0}</span>
          <span className="profile-stat__label">XP totales</span>
        </div>
      </div>

      <section className="section">
        <div className="section__header">
          <h2 className="section__title">Lecciones completadas</h2>
        </div>
        {completedSorted.length === 0 ? (
          <div className="empty-state">
            Todavía no completaste ninguna lección. Empezá una desde el dashboard.
          </div>
        ) : (
          <div className="completed-list">
            {completedSorted.map((p) => {
              const lesson = lessonById.get(p.lessonId);
              return (
                <div key={p.lessonId} className="completed-item">
                  <div className="completed-item__main">
                    <span className="completed-item__title">
                      {lesson?.title || p.lessonId}
                    </span>
                    <span className="completed-item__meta">
                      {formatDate(p.completedAt)} · intento{' '}
                      {p.attemptsCount}
                    </span>
                  </div>
                  <span className="completed-item__score">+{p.score} XP</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="section account-actions">
        <div className="section__header">
          <h2 className="section__title">Cuenta</h2>
        </div>
        <p className="muted" style={{ marginBottom: 12 }}>
          Para entrar con <strong>otra cuenta</strong>, cerrá sesión y volvé a
          iniciar sesión con el otro email. También podés usar el botón{' '}
          <strong>Salir</strong> arriba a la derecha en cualquier pantalla.
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleLogout}
        >
          Cerrar sesión
        </button>
      </section>
    </Layout>
  );
}
