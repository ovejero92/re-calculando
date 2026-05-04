// Rutas para registrar y consultar el progreso del usuario. Todas requieren JWT.

const express = require('express');
const progressController = require('../controllers/progressController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.post('/', progressController.complete);
router.get('/', progressController.listMine);
router.get('/:lessonId', progressController.getLessonProgress);

module.exports = router;
