// Navegación inferior fija (mobile-first). En desktop se oculta vía CSS.
// Tres tabs: Home (dashboard), Lecciones (catálogo plano), Perfil. Marca como
// activo el tab cuya ruta coincida con la ubicación actual.

import { NavLink } from 'react-router-dom';

const ITEMS = [
  { to: '/dashboard', icon: '🏠', label: 'Home' },
  { to: '/lessons', icon: '📚', label: 'Lecciones' },
  { to: '/profile', icon: '👤', label: 'Perfil' },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `bottom-nav__item${isActive ? ' bottom-nav__item--active' : ''}`
          }
        >
          <span className="bottom-nav__icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
