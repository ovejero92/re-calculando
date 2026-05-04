# Modelo de datos — Firestore

Base de datos: **Cloud Firestore (modo nativo)**.

## Resumen de colecciones

```
firestore/
├─ users/{uid}                          ← un doc por usuario
│  └─ progress/{lessonId}               ← subcolección: progreso por lección
└─ lessons/{lessonId}                   ← catálogo público de lecciones
                                          (los ejercicios viven embebidos)
```

Decisiones clave:

- Los **ejercicios** se almacenan embebidos como array dentro de cada `lesson`. Son pocos por lección (≤ ~10), inmutables desde el cliente y siempre se consumen junto con la lección. Esto evita reads extra y simplifica el caché.
- El **progreso** es subcolección de `users` (no top-level) para que las reglas de seguridad sean triviales (`/users/{uid}/progress/...` ⇒ pertenece a `uid`) y para que listar el progreso de un usuario sea un solo `collection()` query.
- Los `lessonId` y `exerciseId` son **slugs estables** (ej: `arit-suma-basica`, `arit-suma-basica-ex1`). Nada de auto-IDs aleatorios: facilita seedear, debuggear y referenciar desde el progreso.

---

## 1. `users/{uid}`

Un documento por usuario autenticado. El `uid` del documento coincide con el `uid` de Firebase Auth.

| Campo          | Tipo        | Notas                                                    |
| -------------- | ----------- | -------------------------------------------------------- |
| `uid`          | `string`    | Mismo valor que el ID del documento (denormalizado).     |
| `email`        | `string`    | Email del usuario (sincronizado desde Auth).             |
| `displayName`  | `string`    | Nombre visible.                                          |
| `createdAt`    | `Timestamp` | Fecha de alta.                                           |
| `streak`       | `number`    | Días consecutivos con actividad. Default `0`.            |
| `totalPoints`  | `number`    | XP acumulado. Default `0`.                               |
| `level`        | `number`    | Nivel calculado a partir de `totalPoints`. Default `1`.  |
| `lastActivity` | `Timestamp` | Última vez que el usuario completó algo. Para la racha.  |

Ejemplo:

```json
{
  "uid": "Xy7K...e3",
  "email": "ana@example.com",
  "displayName": "Ana",
  "createdAt": "2026-05-03T14:00:00Z",
  "streak": 4,
  "totalPoints": 230,
  "level": 2,
  "lastActivity": "2026-05-03T14:00:00Z"
}
```

> **Importante**: la actualización de `streak`, `totalPoints` y `level` debería hacerse desde el backend (Express con Admin SDK o Cloud Functions). Las reglas restringen al cliente solo a campos seguros (`displayName`, `email`, `lastActivity`). Ver `firestore.rules`.

---

## 2. `lessons/{lessonId}`

Colección pública de solo lectura para clientes autenticados. Los ejercicios viven embebidos en el array `exercises`.

| Campo              | Tipo       | Notas                                                                  |
| ------------------ | ---------- | ---------------------------------------------------------------------- |
| `id`               | `string`   | Mismo valor que el ID del documento (denormalizado).                   |
| `title`            | `string`   | Título visible de la lección.                                          |
| `branch`           | `string`   | Una de: `aritmetica`, `fracciones`, `porcentajes`, `numeros`.          |
| `difficulty`       | `number`   | `1` o `2`.                                                             |
| `order`            | `number`   | Orden dentro de la rama. Determina el orden en el dashboard.           |
| `estimatedMinutes` | `number`   | Tiempo estimado de la lección.                                         |
| `exercises`        | `Exercise[]` | Array embebido (ver más abajo).                                      |

### `Exercise` (objeto embebido)

| Campo           | Tipo                              | Notas                                                                |
| --------------- | --------------------------------- | -------------------------------------------------------------------- |
| `id`            | `string`                          | Slug único dentro del proyecto (ej: `arit-suma-basica-ex1`).         |
| `type`          | `'multiple_choice' \| 'fill_blank'` | Determina qué componente lo renderiza.                             |
| `question`      | `string`                          | Enunciado.                                                           |
| `options`       | `string[]?`                       | Solo para `multiple_choice`. En `fill_blank` se omite.               |
| `correctAnswer` | `string`                          | Para MC, el valor exacto de la opción correcta. Para FB, el texto esperado (normalizado). |
| `explanation`   | `string`                          | **Siempre presente**. Explica el concepto si el usuario falla.       |
| `points`        | `number`                          | XP que otorga el ejercicio.                                          |

Ejemplo:

```json
{
  "id": "arit-suma-basica",
  "title": "Suma básica",
  "branch": "aritmetica",
  "difficulty": 1,
  "order": 1,
  "estimatedMinutes": 5,
  "exercises": [
    {
      "id": "arit-suma-basica-ex1",
      "type": "multiple_choice",
      "question": "¿Cuánto es 7 + 5?",
      "options": ["10", "11", "12", "13"],
      "correctAnswer": "12",
      "explanation": "Descomponé 5 como 3 + 2: 7 + 3 = 10 y después 10 + 2 = 12.",
      "points": 10
    }
  ]
}
```

---

## 3. `users/{uid}/progress/{lessonId}`

Un documento por lección que el usuario haya **iniciado o completado**. El ID del documento es el mismo `lessonId` ⇒ así se evita duplicados y el upsert es directo.

| Campo           | Tipo        | Notas                                                       |
| --------------- | ----------- | ----------------------------------------------------------- |
| `lessonId`      | `string`    | ID de la lección (denormalizado).                           |
| `completedAt`   | `Timestamp` | Fecha de última finalización. `null` si está en curso.      |
| `score`         | `number`    | Puntos obtenidos en la última pasada (0 a `Σ points`).      |
| `attemptsCount` | `number`    | Cuántas veces el usuario intentó esta lección.              |
| `wrongAnswers`  | `string[]`  | `exerciseId` que falló en la última pasada. Para repaso.    |

Ejemplo:

```json
{
  "lessonId": "arit-suma-basica",
  "completedAt": "2026-05-03T14:05:12Z",
  "score": 30,
  "attemptsCount": 2,
  "wrongAnswers": ["arit-suma-basica-ex3"]
}
```

---

## Reglas de seguridad

Ver `firestore.rules` en la raíz del repo. En resumen:

- `lessons/*` → lectura pública, escritura prohibida desde el cliente (se semilla y mantiene desde el backend con Admin SDK).
- `users/{uid}` → solo el dueño puede leer/escribir, y solo puede modificar un subset de campos seguros.
- `users/{uid}/progress/{lessonId}` → solo el dueño puede leer/escribir su propio progreso.

## Seed inicial

Ver `backend/scripts/seed.js`. Carga 3 lecciones de aritmética básica (suma, resta, multiplicación) con 4 ejercicios cada una. Los IDs son estables, así que se puede correr múltiples veces sin duplicar (usa `set` con merge).
