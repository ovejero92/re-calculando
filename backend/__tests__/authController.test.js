// Tests del authController. Mockea config/firebase, config/db y global.fetch
// para correr aislado, sin tocar Firebase real ni red. Cubre:
//   - register OK
//   - register con email duplicado (auth/email-already-exists)
//   - login OK
//   - login con password incorrecta (Firebase REST 400)

jest.mock('../config/firebase', () => ({
  admin: {},
  auth: {
    createUser: jest.fn(),
    deleteUser: jest.fn(),
    updateUser: jest.fn(),
  },
}));

jest.mock('../config/db', () => {
  const userDoc = {
    set: jest.fn(),
    get: jest.fn(),
    update: jest.fn(),
  };
  return {
    db: {},
    collections: {
      users: jest.fn(() => ({ doc: jest.fn(() => userDoc) })),
    },
    FieldValue: { serverTimestamp: jest.fn(() => 'SERVER_TS') },
    __userDoc: userDoc,
  };
});

const jwt = require('jsonwebtoken');
const { auth } = require('../config/firebase');
const dbModule = require('../config/db');
const userDoc = dbModule.__userDoc;
const authController = require('../controllers/authController');

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

beforeAll(() => {
  process.env.JWT_SECRET = 'test_jwt_secret';
  process.env.FIREBASE_WEB_API_KEY = 'fake_web_api_key';
});

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
});

afterAll(() => {
  delete global.fetch;
});

describe('authController.register', () => {
  test('crea usuario con datos válidos y devuelve JWT', async () => {
    auth.createUser.mockResolvedValue({
      uid: 'uid-1',
      email: 'ana@example.com',
      displayName: 'Ana',
    });
    userDoc.set.mockResolvedValue();

    const req = {
      body: {
        email: 'ana@example.com',
        password: 'password123',
        displayName: 'Ana',
      },
    };
    const res = mockRes();
    await authController.register(req, res);

    expect(auth.createUser).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'password123',
      displayName: 'Ana',
    });
    expect(userDoc.set).toHaveBeenCalledWith(
      expect.objectContaining({
        uid: 'uid-1',
        email: 'ana@example.com',
        streak: 0,
        bestStreak: 0,
        totalPoints: 0,
        level: 1,
      })
    );
    expect(res.status).toHaveBeenCalledWith(201);

    const body = res.json.mock.calls[0][0];
    expect(body.user).toEqual({
      uid: 'uid-1',
      email: 'ana@example.com',
      displayName: 'Ana',
    });
    const decoded = jwt.verify(body.token, 'test_jwt_secret');
    expect(decoded.uid).toBe('uid-1');
  });

  test('devuelve 409 cuando el email ya existe', async () => {
    const err = new Error('email-already-exists');
    err.code = 'auth/email-already-exists';
    auth.createUser.mockRejectedValue(err);

    const req = {
      body: {
        email: 'ana@example.com',
        password: 'password123',
        displayName: 'Ana',
      },
    };
    const res = mockRes();
    await authController.register(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'EMAIL_IN_USE' })
    );
    expect(userDoc.set).not.toHaveBeenCalled();
  });

  test('devuelve 400 con email inválido', async () => {
    const req = {
      body: { email: 'no-es-email', password: 'password123', displayName: 'Ana' },
    };
    const res = mockRes();
    await authController.register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_EMAIL' })
    );
    expect(auth.createUser).not.toHaveBeenCalled();
  });

  test('devuelve 400 con password de menos de 8 chars', async () => {
    const req = {
      body: { email: 'ana@example.com', password: '123', displayName: 'Ana' },
    };
    const res = mockRes();
    await authController.register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'WEAK_PASSWORD' })
    );
    expect(auth.createUser).not.toHaveBeenCalled();
  });
});

describe('authController.login', () => {
  test('login exitoso devuelve JWT con uid del REST API', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        idToken: 'firebase-id-token',
        localId: 'uid-1',
        email: 'ana@example.com',
        displayName: 'Ana',
      }),
    });
    userDoc.get.mockResolvedValue({
      exists: true,
      data: () => ({ uid: 'uid-1', displayName: 'Ana' }),
    });

    const req = { body: { email: 'ana@example.com', password: 'password123' } };
    const res = mockRes();
    await authController.login(req, res);

    expect(userDoc.set).not.toHaveBeenCalled();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('signInWithPassword'),
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"email":"ana@example.com"'),
      })
    );

    const body = res.json.mock.calls[0][0];
    expect(body.user.uid).toBe('uid-1');
    const decoded = jwt.verify(body.token, 'test_jwt_secret');
    expect(decoded.uid).toBe('uid-1');
    expect(decoded.email).toBe('ana@example.com');
  });

  test('login crea el doc Firestore si sólo existe en Firebase Auth', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        idToken: 'firebase-id-token',
        localId: 'uid-orphan',
        email: 'soloauth@example.com',
        displayName: 'Solo Auth',
      }),
    });

    userDoc.get
      .mockResolvedValueOnce({ exists: false, data: () => undefined })
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({
          uid: 'uid-orphan',
          email: 'soloauth@example.com',
          displayName: 'Solo Auth',
          streak: 0,
          bestStreak: 0,
          totalPoints: 0,
          level: 1,
        }),
      });

    const req = { body: { email: 'soloauth@example.com', password: 'password123' } };
    const res = mockRes();
    await authController.login(req, res);

    expect(userDoc.set).toHaveBeenCalledWith(
      expect.objectContaining({
        uid: 'uid-orphan',
        email: 'soloauth@example.com',
        displayName: 'Solo Auth',
        streak: 0,
        totalPoints: 0,
      })
    );

    const body = res.json.mock.calls[0][0];
    expect(body.user.uid).toBe('uid-orphan');
  });

  test('login con password incorrecta devuelve 401', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }),
    });

    const req = { body: { email: 'ana@example.com', password: 'wrong' } };
    const res = mockRes();
    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_CREDENTIALS' })
    );
  });

  test('login sin email/password devuelve 401 (no filtra info)', async () => {
    const req = { body: {} };
    const res = mockRes();
    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_CREDENTIALS' })
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
