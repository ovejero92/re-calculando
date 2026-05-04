// Rutas de lecciones. Todas requieren JWT válido. La escritura del catálogo
// (alta/edición/borrado) NO se expone por API: se hace con el seed admin.

const express = require('express');
const lessonController = require('../controllers/lessonController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', lessonController.listLessons);
router.get('/:id', lessonController.getLesson);

module.exports = router;
