// Rutas de autenticación. Define los endpoints públicos /register y /login y
// el endpoint protegido /me. Inyecta authMiddleware en /me para validar el JWT
// antes de delegar al controller.

const express = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authMiddleware, authController.me);
router.patch('/me', authMiddleware, authController.updateMe);

module.exports = router;
