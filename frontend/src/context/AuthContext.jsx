// Context global de autenticación. Mantiene el JWT en localStorage (clave
// 'auth_token') y el `currentUser` en memoria. Al montar, si hay token,
// rehidrata al usuario llamando a /auth/me. Expone login, register y logout.

import { createContext, useEffect, useMemo, useState } from 'react';
import { authApi, tokenStorage } from '../services/api.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = tokenStorage.get();
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((data) => setCurrentUser(data.user))
      .catch(() => {
        tokenStorage.clear();
        setCurrentUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const { token, user } = await authApi.login({ email, password });
    tokenStorage.set(token);
    setCurrentUser(user);
    return user;
  }

  async function register(email, password, displayName) {
    const { token, user } = await authApi.register({
      email,
      password,
      displayName,
    });
    tokenStorage.set(token);
    setCurrentUser(user);
    return user;
  }

  function logout() {
    tokenStorage.clear();
    setCurrentUser(null);
  }

  async function updateProfile({ displayName }) {
    const { user } = await authApi.updateMe({ displayName });
    setCurrentUser((prev) => ({ ...prev, ...user }));
    return user;
  }

  const value = useMemo(
    () => ({ currentUser, loading, login, register, logout, updateProfile }),
    [currentUser, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
