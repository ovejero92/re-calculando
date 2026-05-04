// Hook de conveniencia que envuelve AuthContext. Devuelve { currentUser,
// loading, login, register, logout } para que los componentes no tengan que
// importar useContext + AuthContext manualmente.

import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de un <AuthProvider>.');
  }
  return ctx;
}
