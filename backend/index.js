// Entrada del servidor Express del backend de ReCalculando.
// Carga variables de entorno, monta middlewares globales (cors, json) y
// registra los routers bajo /api. Inicializa Firebase Admin de forma temprana
// para que cualquier error de credenciales aparezca al arrancar, no en runtime.

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');

require('./config/firebase');

const authRouter = require('./routes/auth');
const lessonsRouter = require('./routes/lessons');
const progressRouter = require('./routes/progress');
const reviewRouter = require('./routes/review');

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'recalculando-backend' });
});

app.use('/api/auth', authRouter);
app.use('/api/lessons', lessonsRouter);
app.use('/api/progress', progressRouter);
app.use('/api/review', reviewRouter);

app.use((req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Ruta no encontrada.' });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled error', err);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Error interno.' });
});

app.listen(PORT, () => {
  console.log(`API escuchando en http://localhost:${PORT}`);
});
