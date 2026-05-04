// Página de inicio de sesión. Captura email + password, llama a authContext.login
// y redirige al dashboard (o a `from` si llegó a esta ruta tras un redirect de
// ProtectedRoute). Los errores del backend se mapean a mensajes amigables;
// nunca se muestra "Invalid credentials" tal cual.

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Email o contraseña incorrectos.',
  NETWORK_ERROR: 'No pudimos conectarnos. Probá de nuevo en unos segundos.',
  SERVER_MISCONFIGURED: 'El servidor no está bien configurado. Avisá al equipo.',
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Completá el email y la contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        ERROR_MESSAGES[err.code] || ERROR_MESSAGES.INVALID_CREDENTIALS
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="card">
        <h1>Ingresar</h1>
        <p className="muted">Bienvenido de vuelta a ReCalculando.</p>

        {error && <div className="error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>

        <p className="footer-note">
          ¿No tenés cuenta? <Link to="/register">Registrate</Link>
        </p>
      </div>
    </div>
  );
}
