// Botones globales flotantes: tema oscuro/claro + cerrar sesión (cuenta).
// Visible en todas las rutas sin modificar cada página ni desplazar el layout.

import { useNavigate } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function AppChrome() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="floating-chrome" aria-label="Acciones globales">
      <ThemeToggle />
      {currentUser ? (
        <button
          type="button"
          className="chrome-chip chrome-chip--logout"
          onClick={handleLogout}
          title="Cerrá sesión para entrar con otra cuenta"
        >
          Salir
        </button>
      ) : null}
    </div>
  );
}
