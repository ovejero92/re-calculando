// Seed inicial de Firestore para entornos de dev y testing.
//
// Carga:
//   - 6 lecciones (3 de aritmética + 3 de fracciones), 4 ejercicios cada una.
//   - 1 usuario de prueba (test@test.com / password123) creado en Firebase
//     Auth y con su doc en /users/{uid}.
//   - Progreso simulado del user de prueba en las primeras 2 lecciones
//     (arit-suma-basica y arit-resta-basica).
//
// Uso:
//   1) Configurá las credenciales del Admin SDK en el .env de la raíz:
//        a) FIREBASE_SERVICE_ACCOUNT_PATH=./backend/secrets/serviceAccount.json   ← recomendado
//        b) FIREBASE_CONFIG={"type":"service_account",...}                        ← JSON inline
//   2) Desde la raíz del proyecto:    node backend/scripts/seed.js
//
// Es idempotente:
//   - Las lecciones se escriben con `set` + merge sobre IDs estables.
//   - El user de prueba se reusa si ya existe (con `getUserByEmail`); si no,
//     se crea. La password siempre se reseta a la del seed para que sea
//     predecible.
//   - El progreso del user de prueba se borra y se vuelve a generar en cada
//     corrida.

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');

const ROOT = path.resolve(__dirname, '../..');

require('dotenv').config({ path: path.join(ROOT, '.env') });

// ---------------------------------------------------------------------------
// Inicialización del Admin SDK
// ---------------------------------------------------------------------------

function loadServiceAccount() {
  const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (filePath) {
    const absolute = path.isAbsolute(filePath) ? filePath : path.join(ROOT, filePath);
    if (!fs.existsSync(absolute)) {
      throw new Error(
        `FIREBASE_SERVICE_ACCOUNT_PATH apunta a un archivo que no existe: ${absolute}`
      );
    }
    try {
      return JSON.parse(fs.readFileSync(absolute, 'utf8'));
    } catch (err) {
      throw new Error(`No pude parsear el service account en ${absolute}: ${err.message}`);
    }
  }

  const inline = process.env.FIREBASE_CONFIG;
  if (inline) {
    try {
      return JSON.parse(inline);
    } catch (err) {
      throw new Error('FIREBASE_CONFIG no es JSON válido: ' + err.message);
    }
  }

  throw new Error(
    'Faltan credenciales del Admin SDK. Definí FIREBASE_SERVICE_ACCOUNT_PATH ' +
      '(recomendado) o FIREBASE_CONFIG en el .env.'
  );
}

function initAdmin() {
  if (admin.apps.length) return admin.app();
  const serviceAccount = loadServiceAccount();
  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// ---------------------------------------------------------------------------
// Datos del seed: 6 lecciones (3 aritmética + 3 fracciones)
// ---------------------------------------------------------------------------

const lessons = [
  {
    id: 'arit-suma-basica',
    title: 'Suma básica',
    branch: 'aritmetica',
    difficulty: 1,
    order: 1,
    estimatedMinutes: 5,
    exercises: [
      {
        id: 'arit-suma-basica-ex1',
        type: 'multiple_choice',
        question: '¿Cuánto es 7 + 5?',
        options: ['10', '11', '12', '13'],
        correctAnswer: '12',
        explanation:
          'Una forma rápida: descomponé el 5 como 3 + 2. Primero llegás a la decena (7 + 3 = 10) y después sumás lo que sobra (10 + 2 = 12).',
        points: 10,
      },
      {
        id: 'arit-suma-basica-ex2',
        type: 'fill_blank',
        question: '8 + 6 = ___',
        correctAnswer: '14',
        explanation:
          'Pasá primero a la decena: 8 + 2 = 10. Te sobran 4 del 6, así que 10 + 4 = 14.',
        points: 10,
      },
      {
        id: 'arit-suma-basica-ex3',
        type: 'multiple_choice',
        question: '¿Cuál de estas sumas da 20?',
        options: ['9 + 10', '11 + 9', '12 + 9', '13 + 5'],
        correctAnswer: '11 + 9',
        explanation:
          '11 + 9 = 20. Una forma de verlo: 11 es 10 + 1 y 9 es 10 - 1; los desbalances se cancelan y queda 20.',
        points: 10,
      },
      {
        id: 'arit-suma-basica-ex4',
        type: 'fill_blank',
        question: '15 + 7 = ___',
        correctAnswer: '22',
        explanation:
          'Sumás unidades primero: 5 + 7 = 12. Te llevás 1 a las decenas: 1 + 1 = 2. Resultado: 22.',
        points: 10,
      },
    ],
  },

  {
    id: 'arit-resta-basica',
    title: 'Resta básica',
    branch: 'aritmetica',
    difficulty: 1,
    order: 2,
    estimatedMinutes: 5,
    exercises: [
      {
        id: 'arit-resta-basica-ex1',
        type: 'multiple_choice',
        question: '¿Cuánto es 9 - 4?',
        options: ['3', '4', '5', '6'],
        correctAnswer: '5',
        explanation:
          'Restar 4 a 9 es contar 4 lugares hacia atrás: 8, 7, 6, 5.',
        points: 10,
      },
      {
        id: 'arit-resta-basica-ex2',
        type: 'fill_blank',
        question: '13 - 5 = ___',
        correctAnswer: '8',
        explanation:
          'Bajá a la decena más cercana: 13 - 3 = 10. Te queda restar 2: 10 - 2 = 8.',
        points: 10,
      },
      {
        id: 'arit-resta-basica-ex3',
        type: 'multiple_choice',
        question: '¿Cuál es el resultado de 20 - 7?',
        options: ['12', '13', '14', '15'],
        correctAnswer: '13',
        explanation:
          'Pensá 7 como 10 - 3. Entonces 20 - 7 = 20 - 10 + 3 = 10 + 3 = 13.',
        points: 10,
      },
      {
        id: 'arit-resta-basica-ex4',
        type: 'fill_blank',
        question: '100 - 45 = ___',
        correctAnswer: '55',
        explanation:
          'Para restar de 100, completá 45 hasta 100: 45 + 5 = 50, y 50 + 50 = 100. Lo que sumaste (5 + 50 = 55) es la respuesta.',
        points: 10,
      },
    ],
  },

  {
    id: 'arit-multiplicacion-basica',
    title: 'Multiplicación básica',
    branch: 'aritmetica',
    difficulty: 1,
    order: 3,
    estimatedMinutes: 6,
    exercises: [
      {
        id: 'arit-mult-basica-ex1',
        type: 'multiple_choice',
        question: '¿Cuánto es 6 × 4?',
        options: ['18', '20', '22', '24'],
        correctAnswer: '24',
        explanation:
          'Multiplicar 6 × 4 es sumar el 6 cuatro veces: 6 + 6 + 6 + 6 = 24.',
        points: 10,
      },
      {
        id: 'arit-mult-basica-ex2',
        type: 'fill_blank',
        question: '7 × 8 = ___',
        correctAnswer: '56',
        explanation:
          'Truco: 7 × 8 = 7 × (10 - 2) = 70 - 14 = 56. Multiplicar por 10 es fácil; restás dos veces el otro número.',
        points: 10,
      },
      {
        id: 'arit-mult-basica-ex3',
        type: 'multiple_choice',
        question: '¿Cuál de estas multiplicaciones da 36?',
        options: ['4 × 8', '5 × 7', '6 × 6', '8 × 5'],
        correctAnswer: '6 × 6',
        explanation:
          '6 × 6 = 36. Las otras dan 32, 35 y 40. El cuadrado de 6 es uno de los productos clave para tener memorizados.',
        points: 10,
      },
      {
        id: 'arit-mult-basica-ex4',
        type: 'fill_blank',
        question: '9 × 5 = ___',
        correctAnswer: '45',
        explanation:
          'Multiplicar por 5 es lo mismo que multiplicar por 10 y dividir entre 2: 9 × 10 = 90, y 90 ÷ 2 = 45.',
        points: 10,
      },
    ],
  },

  {
    id: 'frac-introduccion',
    title: 'Introducción a las fracciones',
    branch: 'fracciones',
    difficulty: 1,
    order: 10,
    estimatedMinutes: 6,
    exercises: [
      {
        id: 'frac-introduccion-ex1',
        type: 'multiple_choice',
        question: '¿Qué fracción representa "la mitad"?',
        options: ['1/2', '1/3', '2/3', '1/4'],
        correctAnswer: '1/2',
        explanation:
          'La fracción 1/2 indica que partiste un entero en 2 partes iguales y tomaste 1. El número de abajo (denominador) es en cuántas partes dividís; el de arriba (numerador) cuántas tomás.',
        points: 10,
      },
      {
        id: 'frac-introduccion-ex2',
        type: 'fill_blank',
        question: 'Si parto una pizza en 4 porciones iguales y como 1, ¿qué fracción comí? (Escribilo como a/b)',
        correctAnswer: '1/4',
        explanation:
          'Numerador (1, lo que comiste) sobre denominador (4, en cuántas partes dividiste): 1/4.',
        points: 10,
      },
      {
        id: 'frac-introduccion-ex3',
        type: 'multiple_choice',
        question: '¿Cuál es mayor: 1/2 o 1/3?',
        options: ['1/2', '1/3', 'Son iguales', 'No se puede saber'],
        correctAnswer: '1/2',
        explanation:
          'Cuando el numerador es el mismo, gana la fracción con MENOR denominador. Pensalo así: dividir una pizza en 2 te da porciones más grandes que dividirla en 3.',
        points: 10,
      },
      {
        id: 'frac-introduccion-ex4',
        type: 'fill_blank',
        question: '2/4 simplificado al máximo es ___ (escribilo como a/b)',
        correctAnswer: '1/2',
        explanation:
          'Para simplificar dividís numerador y denominador por el mismo número. 2/4 = (2÷2)/(4÷2) = 1/2.',
        points: 10,
      },
    ],
  },

  {
    id: 'frac-suma-igual-denominador',
    title: 'Sumar fracciones con el mismo denominador',
    branch: 'fracciones',
    difficulty: 1,
    order: 11,
    estimatedMinutes: 6,
    exercises: [
      {
        id: 'frac-suma-igual-denom-ex1',
        type: 'multiple_choice',
        question: '¿Cuánto es 1/5 + 2/5?',
        options: ['3/10', '3/5', '2/5', '1/5'],
        correctAnswer: '3/5',
        explanation:
          'Con el mismo denominador, sumás solo los numeradores y dejás el denominador igual: 1 + 2 = 3, sobre 5. El denominador te dice "el tamaño de la porción", que no cambia.',
        points: 10,
      },
      {
        id: 'frac-suma-igual-denom-ex2',
        type: 'fill_blank',
        question: '2/7 + 3/7 = ___ (escribilo como a/b)',
        correctAnswer: '5/7',
        explanation:
          'Mismo denominador: sumás numeradores. 2 + 3 = 5, sobre 7. Es como decir "2 séptimos más 3 séptimos = 5 séptimos".',
        points: 10,
      },
      {
        id: 'frac-suma-igual-denom-ex3',
        type: 'multiple_choice',
        question: '¿Cuánto es 3/8 + 5/8?',
        options: ['8/16', '8/8', '1', 'Las opciones B y C'],
        correctAnswer: 'Las opciones B y C',
        explanation:
          '3/8 + 5/8 = 8/8 = 1 entero. Cuando el numerador iguala al denominador, la fracción vale exactamente 1.',
        points: 10,
      },
      {
        id: 'frac-suma-igual-denom-ex4',
        type: 'fill_blank',
        question: '1/6 + 1/6 + 1/6 = ___ (escribilo como a/b sin simplificar)',
        correctAnswer: '3/6',
        explanation:
          'Suma de 3 sextos: 1 + 1 + 1 = 3, sobre 6. (Se podría simplificar a 1/2, pero acá lo escribís sin simplificar como pide la consigna.)',
        points: 10,
      },
    ],
  },

  {
    id: 'frac-equivalentes',
    title: 'Fracciones equivalentes',
    branch: 'fracciones',
    difficulty: 1,
    order: 12,
    estimatedMinutes: 6,
    exercises: [
      {
        id: 'frac-equivalentes-ex1',
        type: 'multiple_choice',
        question: '¿Cuál de estas fracciones es equivalente a 1/2?',
        options: ['2/3', '3/5', '4/8', '5/9'],
        correctAnswer: '4/8',
        explanation:
          'Dos fracciones son equivalentes si representan la misma cantidad. 4/8 = 1/2 porque al dividir numerador y denominador por 4 te queda 1/2.',
        points: 10,
      },
      {
        id: 'frac-equivalentes-ex2',
        type: 'fill_blank',
        question: 'Multiplicando arriba y abajo por 3, ¿cuál es la fracción equivalente a 2/5? Escribila como a/b',
        correctAnswer: '6/15',
        explanation:
          'Multiplicar numerador y denominador por el mismo número da una fracción equivalente: 2×3 = 6 y 5×3 = 15. Entonces 2/5 = 6/15.',
        points: 10,
      },
      {
        id: 'frac-equivalentes-ex3',
        type: 'multiple_choice',
        question: '6/9 simplificado al máximo es...',
        options: ['1/2', '2/3', '3/4', '6/9 ya está simplificada'],
        correctAnswer: '2/3',
        explanation:
          'El máximo común divisor de 6 y 9 es 3. Dividís ambos por 3: 6÷3 = 2, 9÷3 = 3. Te queda 2/3.',
        points: 10,
      },
      {
        id: 'frac-equivalentes-ex4',
        type: 'fill_blank',
        question: '¿Cuál es la fracción equivalente a 3/4 con denominador 12? (escribila como a/b)',
        correctAnswer: '9/12',
        explanation:
          'Para que el denominador pase de 4 a 12, multiplicás por 3. Hacés lo mismo arriba: 3×3 = 9. Resultado: 9/12.',
        points: 10,
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Datos del usuario de prueba y su progreso simulado
// ---------------------------------------------------------------------------

const TEST_USER = {
  email: 'test@test.com',
  password: 'password123',
  displayName: 'Usuario de prueba',
};

// Progreso simulado: las primeras 2 lecciones de aritmética las "completó".
// Los wrongAnswers reproducen un caso realista (1 error en la lección 2).
function buildSimulatedProgress() {
  return [
    {
      lessonId: 'arit-suma-basica',
      score: 40,
      wrongAnswers: [],
      attemptsCount: 1,
    },
    {
      lessonId: 'arit-resta-basica',
      score: 30,
      wrongAnswers: ['arit-resta-basica-ex2'],
      attemptsCount: 1,
    },
  ];
}

// ---------------------------------------------------------------------------
// Validación liviana antes de escribir, para no meter datos rotos en Firestore.
// ---------------------------------------------------------------------------

function validateLesson(lesson) {
  const allowedBranches = ['aritmetica', 'fracciones', 'porcentajes', 'numeros'];
  const allowedTypes = ['multiple_choice', 'fill_blank'];

  if (!lesson.id) throw new Error('Lección sin id');
  if (!allowedBranches.includes(lesson.branch))
    throw new Error(`branch inválido en ${lesson.id}: ${lesson.branch}`);
  if (![1, 2].includes(lesson.difficulty))
    throw new Error(`difficulty inválido en ${lesson.id}: ${lesson.difficulty}`);
  if (!Array.isArray(lesson.exercises) || lesson.exercises.length === 0)
    throw new Error(`Lección ${lesson.id} sin ejercicios`);

  for (const ex of lesson.exercises) {
    if (!ex.id) throw new Error(`Ejercicio sin id en ${lesson.id}`);
    if (!allowedTypes.includes(ex.type))
      throw new Error(`type inválido en ${ex.id}: ${ex.type}`);
    if (!ex.question) throw new Error(`Ejercicio ${ex.id} sin question`);
    if (typeof ex.correctAnswer !== 'string')
      throw new Error(`Ejercicio ${ex.id} sin correctAnswer string`);
    if (!ex.explanation)
      throw new Error(`Ejercicio ${ex.id} sin explanation`);
    if (ex.type === 'multiple_choice') {
      if (!Array.isArray(ex.options) || ex.options.length < 2)
        throw new Error(`MC ${ex.id} debe tener al menos 2 options`);
      if (!ex.options.includes(ex.correctAnswer))
        throw new Error(`MC ${ex.id}: correctAnswer no está entre options`);
    }
  }
}

// ---------------------------------------------------------------------------
// Escritura
// ---------------------------------------------------------------------------

async function upsertLessons(db) {
  const batch = db.batch();
  for (const lesson of lessons) {
    const ref = db.collection('lessons').doc(lesson.id);
    batch.set(ref, lesson, { merge: true });
  }
  await batch.commit();
  const totalExercises = lessons.reduce((acc, l) => acc + l.exercises.length, 0);
  console.log(
    `  Lessons OK: ${lessons.length} lecciones · ${totalExercises} ejercicios escritos en /lessons`
  );
}

async function ensureTestUser(auth) {
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(TEST_USER.email);
    // Reseteamos password y displayName para que el seed sea reproducible.
    userRecord = await auth.updateUser(userRecord.uid, {
      password: TEST_USER.password,
      displayName: TEST_USER.displayName,
    });
    console.log(`  User OK (existing): ${userRecord.email} (uid: ${userRecord.uid})`);
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err;
    userRecord = await auth.createUser({
      email: TEST_USER.email,
      password: TEST_USER.password,
      displayName: TEST_USER.displayName,
      emailVerified: true,
    });
    console.log(`  User OK (new):      ${userRecord.email} (uid: ${userRecord.uid})`);
  }
  return userRecord;
}

async function upsertTestUserDoc(db, userRecord, totalPoints, streak) {
  const ref = db.collection('users').doc(userRecord.uid);
  await ref.set(
    {
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastActivity: admin.firestore.FieldValue.serverTimestamp(),
      streak,
      bestStreak: streak,
      totalPoints,
      level: Math.floor(totalPoints / 100) + 1,
    },
    { merge: true }
  );
  console.log(
    `  User doc OK: streak=${streak}, totalPoints=${totalPoints}, level=${
      Math.floor(totalPoints / 100) + 1
    }`
  );
}

async function clearProgress(db, uid) {
  const snap = await db.collection('users').doc(uid).collection('progress').get();
  if (snap.empty) return;
  const batch = db.batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
  console.log(`  Progress cleared: borré ${snap.size} doc(s) previos`);
}

async function writeSimulatedProgress(db, uid, items) {
  const batch = db.batch();
  for (const item of items) {
    const ref = db
      .collection('users')
      .doc(uid)
      .collection('progress')
      .doc(item.lessonId);
    batch.set(ref, {
      lessonId: item.lessonId,
      score: item.score,
      wrongAnswers: item.wrongAnswers,
      attemptsCount: item.attemptsCount,
      completedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
  await batch.commit();
  console.log(`  Progress OK: ${items.length} lección(es) marcadas como completas`);
}

async function seed() {
  lessons.forEach(validateLesson);

  const app = initAdmin();
  const db = admin.firestore(app);
  const auth = admin.auth(app);

  console.log('Seed empezando…');

  console.log('1) Lecciones');
  await upsertLessons(db);

  console.log('2) Usuario de prueba');
  const userRecord = await ensureTestUser(auth);

  console.log('3) Limpiando progreso previo del user de prueba');
  await clearProgress(db, userRecord.uid);

  console.log('4) Generando progreso simulado');
  const progressItems = buildSimulatedProgress();
  const totalPoints = progressItems.reduce((acc, p) => acc + p.score, 0);
  const streak = 1; // dos lecciones completadas hoy → streak inicial 1.
  await upsertTestUserDoc(db, userRecord, totalPoints, streak);
  await writeSimulatedProgress(db, userRecord.uid, progressItems);

  console.log('');
  console.log('Seed OK ✔');
  console.log('  Login con: test@test.com / password123');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error seedeando Firestore:', err);
    process.exit(1);
  });
