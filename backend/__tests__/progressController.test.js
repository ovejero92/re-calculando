// Tests del progressController.complete. Mockea config/db (Firestore) para
// simular la transacción y los snapshots, y verifica:
//   - guarda progreso y devuelve totales/streak correctos
//   - streak +1 cuando lastActivity es ayer
//   - streak reset a 1 cuando hubo gap de 2+ días
//   - 404 cuando la lección no existe
//   - validaciones de input (lessonId, score, wrongAnswers)

const lessonRef = { __ref: 'lesson' };
const userRef = { __ref: 'user' };
const progressRef = { __ref: 'progress' };

jest.mock('../config/db', () => ({
  db: {
    runTransaction: jest.fn(),
  },
  collections: {
    lessons: jest.fn(() => ({ doc: jest.fn(() => lessonRef) })),
    users: jest.fn(() => ({ doc: jest.fn(() => userRef) })),
    progress: jest.fn(() => ({ doc: jest.fn(() => progressRef) })),
  },
  FieldValue: { serverTimestamp: jest.fn(() => 'SERVER_TS') },
}));

const { db } = require('../config/db');
const progressController = require('../controllers/progressController');

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

function buildTxMock({ lessonExists = true, userData, progressData = null } = {}) {
  const tx = { get: jest.fn(), set: jest.fn() };
  tx.get
    .mockResolvedValueOnce({
      exists: lessonExists,
      data: () => ({ id: 'lesson1', title: 'Lección 1' }),
    })
    .mockResolvedValueOnce(
      userData
        ? { exists: true, data: () => userData }
        : { exists: false, data: () => undefined }
    )
    .mockResolvedValueOnce(
      progressData
        ? { exists: true, data: () => progressData }
        : { exists: false, data: () => undefined }
    );
  db.runTransaction.mockImplementation(async (fn) => fn(tx));
  return tx;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('progressController.complete', () => {
  test('primera vez sin lastActivity inicia streak en 1 y suma puntos', async () => {
    const tx = buildTxMock({
      userData: {
        uid: 'u1',
        streak: 0,
        bestStreak: 0,
        totalPoints: 0,
        level: 1,
        lastActivity: null,
      },
    });

    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'lesson1', score: 40, wrongAnswers: [] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    expect(res.status).not.toHaveBeenCalled();
    const body = res.json.mock.calls[0][0];
    expect(body).toEqual(
      expect.objectContaining({
        score: 40,
        streak: 1,
        bestStreak: 1,
        totalPoints: 40,
        level: 1,
        attemptsCount: 1,
        leveledUp: false,
      })
    );
    expect(tx.set).toHaveBeenCalledTimes(2);
  });

  test('día siguiente al último activity => streak += 1', async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    const tx = buildTxMock({
      userData: {
        uid: 'u1',
        streak: 4,
        bestStreak: 4,
        totalPoints: 120,
        level: 2,
        lastActivity: { toDate: () => yesterday },
      },
    });

    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'lesson1', score: 30, wrongAnswers: ['ex2'] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    const body = res.json.mock.calls[0][0];
    expect(body.streak).toBe(5);
    expect(body.bestStreak).toBe(5);
    expect(body.totalPoints).toBe(150);
    expect(body.level).toBe(2);
    expect(body.leveledUp).toBe(false);
    expect(tx.set).toHaveBeenCalledTimes(2);
  });

  test('gap de 2+ días => streak reset a 1, conserva bestStreak', async () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 86_400_000);
    const tx = buildTxMock({
      userData: {
        uid: 'u1',
        streak: 7,
        bestStreak: 7,
        totalPoints: 200,
        level: 3,
        lastActivity: { toDate: () => threeDaysAgo },
      },
    });

    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'lesson1', score: 20, wrongAnswers: [] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    const body = res.json.mock.calls[0][0];
    expect(body.streak).toBe(1);
    expect(body.bestStreak).toBe(7);
    expect(body.totalPoints).toBe(220);
    expect(tx.set).toHaveBeenCalledTimes(2);
  });

  test('crossing 100 XP marca leveledUp=true', async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    buildTxMock({
      userData: {
        uid: 'u1',
        streak: 0,
        bestStreak: 0,
        totalPoints: 80,
        level: 1,
        lastActivity: { toDate: () => yesterday },
      },
    });

    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'lesson1', score: 30, wrongAnswers: [] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    const body = res.json.mock.calls[0][0];
    expect(body.totalPoints).toBe(110);
    expect(body.level).toBe(2);
    expect(body.leveledUp).toBe(true);
  });

  test('reintento de la misma lección incrementa attemptsCount', async () => {
    buildTxMock({
      userData: {
        uid: 'u1',
        streak: 1,
        bestStreak: 1,
        totalPoints: 40,
        level: 1,
        lastActivity: { toDate: () => new Date() },
      },
      progressData: {
        lessonId: 'lesson1',
        score: 25,
        wrongAnswers: ['ex2'],
        attemptsCount: 2,
      },
    });

    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'lesson1', score: 35, wrongAnswers: [] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    const body = res.json.mock.calls[0][0];
    expect(body.attemptsCount).toBe(3);
    expect(body.score).toBe(35);
  });

  test('404 cuando la lección no existe', async () => {
    buildTxMock({
      lessonExists: false,
      userData: {
        uid: 'u1',
        streak: 0,
        bestStreak: 0,
        totalPoints: 0,
        level: 1,
        lastActivity: null,
      },
    });

    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'no-existe', score: 10, wrongAnswers: [] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'LESSON_NOT_FOUND' })
    );
  });

  test('400 con lessonId vacío', async () => {
    const req = {
      user: { uid: 'u1' },
      body: { lessonId: '', score: 10, wrongAnswers: [] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_LESSON_ID' })
    );
    expect(db.runTransaction).not.toHaveBeenCalled();
  });

  test('400 con score negativo', async () => {
    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'lesson1', score: -5, wrongAnswers: [] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_SCORE' })
    );
  });

  test('400 con wrongAnswers que no es array de strings', async () => {
    const req = {
      user: { uid: 'u1' },
      body: { lessonId: 'lesson1', score: 10, wrongAnswers: [1, 2, 3] },
    };
    const res = mockRes();
    await progressController.complete(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_WRONG_ANSWERS' })
    );
  });
});
