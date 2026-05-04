// Middleware de autenticación. Valida el header `Authorization: Bearer <token>`,
// verifica el JWT firmado por el backend con JWT_SECRET y adjunta req.user con
// el payload { uid, email, displayName }. Si falta el token, está malformado,
// vencido o el secreto no coincide, responde 401 sin pasar al next().

const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      code: 'MISSING_TOKEN',
      message: 'Falta el header Authorization: Bearer <token>.',
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      code: 'SERVER_MISCONFIGURED',
      message: 'JWT_SECRET no está definido en el servidor.',
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      uid: payload.uid,
      email: payload.email,
      displayName: payload.displayName,
    };
    return next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return res.status(401).json({ code, message: 'Token inválido o expirado.' });
  }
}

module.exports = authMiddleware;
