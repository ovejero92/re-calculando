// Controla el progreso del usuario y la gamificación.
//
// complete: cierra una lección. Recibe { lessonId, score, wrongAnswers } y en
//           una transacción Firestore:
//             1) valida que la lección y el usuario existan,
//             2) recalcula el streak en función de lastActivity (ver más abajo),
//             3) acumula totalPoints y recalcula level (100 XP por nivel),
//             4) hace upsert del doc /users/{uid}/progress/{lessonId} con el
//                score de la última pasada y attemptsCount += 1.
//
// listMine: devuelve todo el progreso del usuario autenticado (para marcar
//           "completada" en el dashboard).
//
// getLessonProgress: devuelve el progreso de una lección específica.
//
// Reglas de streak (UTC):
//   lastActivity == hoy        → streak no cambia (varias lecciones en un día).
//   lastActivity == ayer       → streak += 1.
//   lastActivity > 1 día atrás → streak = 1 (se cortó la racha).
//   sin lastActivity previa    → streak = 1.

const { db, collections, FieldValue } = require('../config/db');

const POINTS_PER_LEVEL = 100;

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

function computeStreak(prevLastActivity, prevStreak, now = new Date()) {
  const todayKey = dayKey(now);
  if (!prevLastActivity) return 1;

  const lastDate =
    typeof prevLastActivity.toDate === 'function'
      ? prevLastActivity.toDate()
      : new Date(prevLastActivity);

  const lastKey = dayKey(lastDate);
  const yesterdayKey = dayKey(new Date(now.getTime() - 86_400_000));

  if (lastKey === todayKey) return Math.max(prevStreak || 0, 1);
  if (lastKey === yesterdayKey) return (prevStreak || 0) + 1;
  return 1;
}

function computeLevel(totalPoints) {
  return Math.floor((totalPoints || 0) / POINTS_PER_LEVEL) + 1;
}

async function complete(req, res) {
  const { uid } = req.user;
  const { lessonId, score, wrongAnswers } = req.body || {};

  if (typeof lessonId !== 'string' || !lessonId.trim()) {
    return res
      .status(400)
      .json({ code: 'INVALID_LESSON_ID', message: 'lessonId requerido.' });
  }
  if (typeof score !== 'number' || !Number.isFinite(score) || score < 0) {
    return res
      .status(400)
      .json({ code: 'INVALID_SCORE', message: 'score debe ser un número >= 0.' });
  }
  if (!Array.isArray(wrongAnswers) || wrongAnswers.some((id) => typeof id !== 'string')) {
    return res.status(400).json({
      code: 'INVALID_WRONG_ANSWERS',
      message: 'wrongAnswers debe ser un array de strings.',
    });
  }

  try {
    const result = await db.runTransaction(async (tx) => {
      const lessonRef = collections.lessons().doc(lessonId);
      const userRef = collections.users().doc(uid);
      const progressRef = collections.progress(uid).doc(lessonId);

      const [lessonSnap, userSnap, progressSnap] = await Promise.all([
        tx.get(lessonRef),
        tx.get(userRef),
        tx.get(progressRef),
      ]);

      if (!lessonSnap.exists) {
        const err = new Error('Lección no encontrada.');
        err.code = 'LESSON_NOT_FOUND';
        throw err;
      }
      if (!userSnap.exists) {
        const err = new Error('Usuario no encontrado.');
        err.code = 'USER_NOT_FOUND';
        throw err;
      }

      const userData = userSnap.data();
      const newStreak = computeStreak(userData.lastActivity, userData.streak);
      const newBestStreak = Math.max(userData.bestStreak || 0, newStreak);
      const roundedScore = Math.round(score);
      const newTotalPoints = (userData.totalPoints || 0) + roundedScore;
      const newLevel = computeLevel(newTotalPoints);

      tx.set(
        userRef,
        {
          streak: newStreak,
          bestStreak: newBestStreak,
          totalPoints: newTotalPoints,
          level: newLevel,
          lastActivity: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      const previousAttempts = progressSnap.exists
        ? progressSnap.data().attemptsCount || 0
        : 0;
      tx.set(progressRef, {
        lessonId,
        score: roundedScore,
        wrongAnswers,
        completedAt: FieldValue.serverTimestamp(),
        attemptsCount: previousAttempts + 1,
      });

      return {
        score: roundedScore,
        streak: newStreak,
        bestStreak: newBestStreak,
        totalPoints: newTotalPoints,
        level: newLevel,
        attemptsCount: previousAttempts + 1,
        leveledUp: newLevel > (userData.level || 1),
      };
    });

    res.json(result);
  } catch (err) {
    if (err.code === 'LESSON_NOT_FOUND' || err.code === 'USER_NOT_FOUND') {
      return res.status(404).json({ code: err.code, message: err.message });
    }
    console.error('progress.complete error', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'No se pudo guardar el progreso.',
    });
  }
}

async function listMine(req, res) {
  try {
    const snap = await collections.progress(req.user.uid).get();
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        completedAt: data.completedAt?.toDate?.() ?? null,
      };
    });
    res.json({ items });
  } catch (err) {
    console.error('progress.listMine error', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'No se pudo cargar el progreso.',
    });
  }
}

async function getLessonProgress(req, res) {
  try {
    const snap = await collections
      .progress(req.user.uid)
      .doc(req.params.lessonId)
      .get();
    if (!snap.exists) {
      return res.json({ item: null });
    }
    const data = snap.data();
    res.json({
      item: { ...data, completedAt: data.completedAt?.toDate?.() ?? null },
    });
  } catch (err) {
    console.error('progress.getLessonProgress error', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'No se pudo cargar el progreso.',
    });
  }
}

module.exports = {
  complete,
  listMine,
  getLessonProgress,
  computeStreak,
  computeLevel,
};
