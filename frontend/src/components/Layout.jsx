// Wrapper de páginas autenticadas: monta la BottomNav. Las páginas que NO
// quieran la barra (ej: la propia Lesson cuando está en el flujo del player,
// o las páginas de auth) NO se envuelven en este Layout.

import BottomNav from './BottomNav.jsx';

export default function Layout({ children, wide = false }) {
  return (
    <>
      <div className={`app-shell${wide ? ' app-shell--wide' : ''}`}>{children}</div>
      <BottomNav />
    </>
  );
}
