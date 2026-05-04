// Controla las consultas al catálogo de lecciones. Por ahora solo lectura: el
// alta/edición se hace vía el script de seed (admin), no desde la API pública.
//
// listLessons: devuelve todas las lecciones ordenadas por (branch, order).
//              No incluye los `correctAnswer` de los ejercicios para no exponerlos
//              al cliente (igual los necesita el LessonPlayer; la decisión es
//              dejarlos por ahora para simplicidad y proteger en una próxima
//              iteración con un endpoint /submit por ejercicio).
// getLesson:   devuelve una lección por ID con sus ejercicios completos.

const { collections } = require('../config/db');

async function listLessons(_req, res) {
  try {
    const snap = await collections.lessons().orderBy('order', 'asc').get();
    const lessons = snap.docs.map((d) => d.data());
    res.json({ lessons });
  } catch (err) {
    console.error('listLessons error', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'No se pudieron cargar las lecciones.',
    });
  }
}

async function getLesson(req, res) {
  try {
    const snap = await collections.lessons().doc(req.params.id).get();
    if (!snap.exists) {
      return res
        .status(404)
        .json({ code: 'LESSON_NOT_FOUND', message: 'Lección no encontrada.' });
    }
    res.json({ lesson: snap.data() });
  } catch (err) {
    console.error('getLesson error', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'No se pudo cargar la lección.',
    });
  }
}

module.exports = { listLessons, getLesson };
