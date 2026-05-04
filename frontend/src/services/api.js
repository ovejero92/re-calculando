// Cliente HTTP centralizado para comunicarse con el backend Express.
// Lee la URL base desde VITE_API_URL e inyecta el JWT guardado en localStorage
// (clave 'auth_token') en cada request. Las funciones devuelven el JSON parseado
// y, ante respuestas no-OK, lanzan un Error con `status` y `code` para que el
// código de UI pueda mapearlos a mensajes amigables.

// Si VITE_API_URL es `http://localhost:4000` sin `/api`, las rutas tipo
// `/auth/me` golpeaban `/auth/me` en el puerto 4000 → 404. Normalizamos
// siempre a terminar en `/api` (sin doble slash).
function normalizeApiBaseUrl(raw) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return 'http://localhost:4000/api';
  const noTrail = trimmed.replace(/\/+$/, '');
  return /\/api$/i.test(noTrail) ? noTrail : `${noTrail}/api`;
}

const BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);
const TOKEN_KEY = 'auth_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStorage.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    const err = new Error('No se pudo conectar con el servidor.');
    err.code = 'NETWORK_ERROR';
    throw err;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.message || 'Error de la API.');
    err.status = res.status;
    err.code = data.code || 'UNKNOWN_ERROR';
    throw err;
  }

  return data;
}

export const authApi = {
  register: ({ email, password, displayName }) =>
    request('POST', '/auth/register', { email, password, displayName }),
  login: ({ email, password }) =>
    request('POST', '/auth/login', { email, password }),
  me: () => request('GET', '/auth/me'),
  updateMe: ({ displayName }) =>
    request('PATCH', '/auth/me', { displayName }),
};

export const reviewApi = {
  get: () => request('GET', '/review'),
};

export const lessonsApi = {
  list: () => request('GET', '/lessons'),
  get: (id) => request('GET', `/lessons/${encodeURIComponent(id)}`),
};

export const progressApi = {
  list: () => request('GET', '/progress'),
  getForLesson: (lessonId) =>
    request('GET', `/progress/${encodeURIComponent(lessonId)}`),
  complete: ({ lessonId, score, wrongAnswers }) =>
    request('POST', '/progress', { lessonId, score, wrongAnswers }),
};
