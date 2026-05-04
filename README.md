# ReCalculando

App de aprendizaje de matemáticas gamificada construida con **React** en el frontend y **Node.js + Express** en el backend. Los usuarios avanzan completando lecciones con ejercicios de opción múltiple y de completar, ganando XP, subiendo de nivel y manteniendo una racha diaria.

## Stack

- **Frontend**: React + Vite, Context API, hooks personalizados.
- **Backend**: Node.js, Express, JWT para autenticación.
- **Base de datos**: definible vía `DATABASE_URL` (Mongo / Postgres / etc.).
- **Servicios externos**: Firebase (auth opcional, almacenamiento, etc.).

## Estructura del proyecto

```
ReCalculando/
├─ frontend/
│  └─ src/
│     ├─ components/   # UI reutilizable (Button, ProgressBar, LessonCard, ejercicios, StreakBadge)
│     ├─ pages/        # Vistas de ruta (Home, Login, Register, Dashboard, Lesson, Profile)
│     ├─ context/      # AuthContext, ProgressContext
│     ├─ services/     # api.js (HTTP) y firebase.js (SDK cliente)
│     └─ hooks/        # useAuth, useProgress, useLessons
│
├─ backend/
│  ├─ routes/          # auth, users, lessons, progress
│  ├─ controllers/     # authController, lessonController, progressController
│  ├─ models/          # User, Lesson, Progress, Exercise
│  ├─ middleware/      # authMiddleware (validación JWT)
│  └─ config/          # db.js, firebase.js
│
├─ .env.example
├─ .gitignore
└─ README.md
```

## Requisitos previos

- Node.js 18 o superior
- npm / pnpm / yarn
- Una base de datos accesible vía `DATABASE_URL`
- Un proyecto de Firebase (si se usa auth/storage)

## Setup

### 1. Clonar el repositorio

```bash
git clone <repo-url>
cd ReCalculando
```

### 2. Configurar variables de entorno

Copiar el archivo de ejemplo y completar los valores reales:

```bash
cp .env.example .env
```

Variables clave a definir:

- `JWT_SECRET`: cadena segura para firmar tokens.
- `DATABASE_URL`: cadena de conexión a la base de datos.
- `FIREBASE_CONFIG`: JSON del service account (backend).
- `VITE_FIREBASE_*`: configuración pública del cliente Firebase.
- `VITE_API_URL`: URL base de la API que consume el frontend.

### 3. Instalar dependencias

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 4. Levantar el backend

```bash
cd backend
npm run dev
```

La API quedará disponible en `http://localhost:4000` (o el puerto configurado en `PORT`).

### 5. Levantar el frontend

En otra terminal:

```bash
cd frontend
npm run dev
```

El cliente quedará disponible en `http://localhost:5173`.

## Scripts útiles

### Backend (`backend/`)
- `npm run dev`: arranca el servidor en modo desarrollo con recarga.
- `npm start`: corre el servidor sin recarga.
- `npm test`: corre la suite de tests **Jest** (`__tests__/*.test.js`).
- `node scripts/seed.js`: poblar Firestore con lecciones + user de prueba (ver abajo).

### Frontend (`frontend/`)
- `npm run dev`: arranca Vite en modo desarrollo.
- `npm run build`: genera el build de producción.
- `npm run preview`: sirve el build de producción.

## Tests

### Jest (backend)

```bash
cd backend
npm test
```

La suite cubre:

- **`computeStreak.test.js`**: funciones puras de gamificación (`computeStreak`, `computeLevel`).
- **`authController.test.js`**: registro válido/duplicado, login OK/contraseña incorrecta, validación de inputs (mockea `firebase-admin` y `global.fetch`).
- **`progressController.test.js`**: guardado de progreso, streak +1 / reset, level up, validaciones (mockea la transacción Firestore).
- **`authMiddleware.test.js`**: token válido / expirado / inválido / faltante / scheme distinto.

### Postman Collection

En `postman/` hay dos archivos exportables que importás directamente desde Postman:

- `recalculando.postman_collection.json` — la collection con folders **Auth**, **Lessons** y **Progress**, y tests por request (status code, estructura del response, tipos de datos).
- `recalculando.postman_environment.json` — variables `BASE_URL`, `JWT_TOKEN`, credenciales del user de prueba.

Cómo correrla:

1. Importá ambos archivos en Postman, activá el environment "ReCalculando - Local".
2. Levantá el backend (`cd backend && npm run dev`).
3. Corré el seed (`node backend/scripts/seed.js`) para tener el user `test@test.com / password123`.
4. Corré la collection con el Runner. **Login** setea automáticamente `JWT_TOKEN` en el environment, y los requests siguientes lo usan.

## Seed de la base de datos

```bash
node backend/scripts/seed.js
```

Crea/actualiza:

- 6 lecciones (3 de aritmética + 3 de fracciones), 4 ejercicios cada una.
- 1 usuario de prueba: **`test@test.com / password123`** (Firebase Auth + doc en Firestore).
- Progreso simulado para ese usuario en las primeras 2 lecciones.

Es **idempotente**: se puede correr varias veces sin duplicar lecciones, y el progreso del user de prueba se reescribe en cada corrida.

## Convenciones

- **Auth**: el frontend guarda el JWT en `localStorage` (clave `auth_token`); `api.js` lo inyecta en cada request.
- **Progreso**: el backend recalcula `streak`, `bestStreak`, `totalPoints` y `level` dentro de una transacción Firestore al cerrar una lección.
- **Ejercicios**: cada `Lesson` tiene N `Exercise` (`multiple_choice` o `fill_blank`) renderizados por su componente correspondiente.
