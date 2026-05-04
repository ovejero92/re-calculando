// Tests del authMiddleware. No mockea nada: usa jsonwebtoken directamente
// para generar tokens válidos / expirados / con otra firma y verifica el
// contrato (status code, code y req.user / next).

const jwt = require('jsonwebtoken');
const authMiddleware = require('../middleware/authMiddleware');

const SECRET = 'test_jwt_secret';

beforeAll(() => {
  process.env.JWT_SECRET = SECRET;
});

function mockReq(authHeader) {
  return {
    headers: authHeader ? { authorization: authHeader } : {},
  };
}

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe('authMiddleware', () => {
  test('pasa al next() con token válido y adjunta req.user', () => {
    const token = jwt.sign(
      { uid: 'u1', email: 'a@b.com', displayName: 'Ana' },
      SECRET,
      { expiresIn: '1h' }
    );
    const req = mockReq(`Bearer ${token}`);
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(req.user).toEqual({
      uid: 'u1',
      email: 'a@b.com',
      displayName: 'Ana',
    });
  });

  test('rechaza token expirado con 401 TOKEN_EXPIRED', () => {
    const token = jwt.sign({ uid: 'u1' }, SECRET, { expiresIn: '-1s' });
    const req = mockReq(`Bearer ${token}`);
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'TOKEN_EXPIRED' })
    );
  });

  test('rechaza token con firma inválida (otro secret) con 401 INVALID_TOKEN', () => {
    const token = jwt.sign({ uid: 'u1' }, 'otro_secret', { expiresIn: '1h' });
    const req = mockReq(`Bearer ${token}`);
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_TOKEN' })
    );
  });

  test('rechaza token con formato basura como INVALID_TOKEN', () => {
    const req = mockReq('Bearer not.a.real.jwt');
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_TOKEN' })
    );
  });

  test('rechaza request sin Authorization header con MISSING_TOKEN', () => {
    const req = mockReq(undefined);
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'MISSING_TOKEN' })
    );
  });

  test('rechaza scheme distinto de Bearer (ej Basic)', () => {
    const req = mockReq('Basic abc123');
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'MISSING_TOKEN' })
    );
  });
});
