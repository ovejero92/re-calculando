// Ruta del modo repaso: devuelve los ejercicios que el usuario falló en sus
// pasadas anteriores. Requiere JWT.

const express = require('express');
const reviewController = require('../controllers/reviewController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', reviewController.getReview);

module.exports = router;
