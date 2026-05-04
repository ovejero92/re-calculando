// Landing pública. Versión mínima mientras se diseña la UI definitiva: muestra
// el nombre del producto y CTAs a Login y Register.

import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function Home() {
  const { currentUser } = useAuth();
  return (
    <div className="app-shell">
      <div className="card">
        <h1>ReCalculando</h1>
        <p className="muted">Aprendé matemática practicando un poco cada día.</p>
        {currentUser ? (
          <Link to="/dashboard">
            <button type="button">Ir al dashboard</button>
          </Link>
        ) : (
          <>
            <Link to="/login">
              <button type="button">Ingresar</button>
            </Link>
            <p className="footer-note">
              ¿Sos nuevo? <Link to="/register">Crear cuenta</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
