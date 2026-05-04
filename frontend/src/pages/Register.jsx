// Página de registro de nuevos usuarios. Valida los campos en el cliente antes
// de pegarle a la API: email con formato válido, password de al menos 8
// caracteres, confirmación que coincida y displayName de 2+ caracteres. Tras
// el alta exitosa, AuthContext queda autenticado y redirige al dashboard.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ERROR_MESSAGES = {
  EMAIL_IN_USE: 'Ese email ya está registrado.',
  WEAK_PASSWORD: 'La contraseña no es lo suficientemente fuerte.',
  INVALID_EMAIL: 'El email no es válido.',
  INVALID_DISPLAY_NAME: 'El nombre debe tener al menos 2 caracteres.',
  NETWORK_ERROR: 'No pudimos conectarnos. Probá de nuevo en unos segundos.',
  SERVER_MISCONFIGURED: 'El servidor no está bien configurado. Avisá al equipo.',
};

function validate({ displayName, email, password, confirmPassword }) {
  const errors = {};
  if (!displayName || displayName.trim().length < 2) {
    errors.displayName = 'Ingresá un nombre de al menos 2 caracteres.';
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Ingresá un email válido.';
  }
  if (!password || password.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (password !== confirmPassword) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }
  return errors;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);

    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await register(form.email.trim(), form.password, form.displayName.trim());
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(
        ERROR_MESSAGES[err.code] || 'No pudimos crear la cuenta. Probá de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="card">
        <h1>Crear cuenta</h1>
        <p className="muted">Empezá a sumar XP en minutos.</p>

        {serverError && <div className="error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="displayName">Nombre</label>
            <input
              id="displayName"
              type="text"
              autoComplete="name"
              value={form.displayName}
              onChange={update('displayName')}
              disabled={submitting}
            />
            {fieldErrors.displayName && (
              <div className="field-error">{fieldErrors.displayName}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update('email')}
              disabled={submitting}
            />
            {fieldErrors.email && (
              <div className="field-error">{fieldErrors.email}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={update('password')}
              disabled={submitting}
            />
            {fieldErrors.password && (
              <div className="field-error">{fieldErrors.password}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="confirmPassword">Confirmar contraseña</label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={update('confirmPassword')}
              disabled={submitting}
            />
            {fieldErrors.confirmPassword && (
              <div className="field-error">{fieldErrors.confirmPassword}</div>
            )}
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>

        <p className="footer-note">
          ¿Ya tenés cuenta? <Link to="/login">Ingresá</Link>
        </p>
      </div>
    </div>
  );
}
