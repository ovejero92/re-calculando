// Modo repaso. Junta todos los exerciseIds que el usuario falló en sus
// pasadas previas (campo `wrongAnswers` de cada doc de progreso) y los
// devuelve enriquecidos con sus enunciados/opciones/etc, listos para que el
// LessonPlayer los renderice como una "pseudo-lección".
//
// El endpoint NO modifica el progreso del usuario: el modo repaso es
// práctica voluntaria.

const { collections } = require('../config/db');

async function getReview(req, res) {
  try {
    const progressSnap = await collections.progress(req.user.uid).get();

    const wrongByLesson = new Map();
    for (const doc of progressSnap.docs) {
      const data = doc.data();
      const wrong = data.wrongAnswers || [];
      if (wrong.length === 0) continue;
      wrongByLesson.set(doc.id, new Set(wrong));
    }

    if (wrongByLesson.size === 0) {
      return res.json({ exercises: [] });
    }

    const lessonsSnap = await collections.lessons().get();
    const exercises = [];
    for (const lessonDoc of lessonsSnap.docs) {
      const wrongSet = wrongByLesson.get(lessonDoc.id);
      if (!wrongSet) continue;
      const lesson = lessonDoc.data();
      for (const ex of lesson.exercises || []) {
        if (wrongSet.has(ex.id)) {
          exercises.push({
            ...ex,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
          });
        }
      }
    }

    res.json({ exercises });
  } catch (err) {
    console.error('getReview error', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'No se pudo armar el repaso.',
    });
  }
}

module.exports = { getReview };
