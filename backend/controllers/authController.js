// Controlador de autenticación. Implementa register, login y me.
//
// register: crea el usuario en Firebase Auth (Admin SDK), inicializa su doc
//           en Firestore con las métricas en 0 y devuelve un JWT propio.
// login:    valida email + password contra el Firebase Auth REST API
//           (requiere FIREBASE_WEB_API_KEY) y devuelve un JWT propio.
// me:       lee el doc del usuario de Firestore y lo retorna.
//
// El JWT que emite este backend dura 7 días, se firma con JWT_SECRET y lleva
// el payload mínimo { uid, email, displayName }. Lo verifica authMiddleware.

const jwt = require('jsonwebtoken');
const { auth } = require('../config/firebase');
const { collections, FieldValue } = require('../config/db');

const FIREBASE_SIGN_IN_URL =
  'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword';

function signToken({ uid, email, displayName }) {
  return jwt.sign(
    { uid, email, displayName },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function isValidEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** Garantiza el doc en `/users/{uid}`. Cubre registros incompletos (Auth creado
 *  en Firebase pero servidor caído antes de escribir Firestore): sin esto,
 *  `/auth/me` y `/progress` devolvían USER_NOT_FOUND. */
async function ensureUserFirestoreDoc(uid, email, preferredDisplayName) {
  const ref = collections.users().doc(uid);
  const snap = await ref.get();
  if (snap.exists) return snap;

  const name =
    typeof preferredDisplayName === 'string' && preferredDisplayName.trim().length >= 2
      ? preferredDisplayName.trim()
      : 'Usuario';

  await ref.set({
    uid,
    email: typeof email === 'string' ? email.toLowerCase() : email,
    displayName: name,
    createdAt: FieldValue.serverTimestamp(),
    lastActivity: FieldValue.serverTimestamp(),
    streak: 0,
    bestStreak: 0,
    totalPoints: 0,
    level: 1,
  });

  return ref.get();
}

async function firebaseSignIn(email, password) {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  if (!apiKey) {
    const err = new Error('FIREBASE_WEB_API_KEY no está definida.');
    err.code = 'SERVER_MISCONFIGURED';
    throw err;
  }

  const res = await fetch(`${FIREBASE_SIGN_IN_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || 'INVALID_LOGIN_CREDENTIALS');
    err.firebaseCode = data?.error?.message;
    err.status = res.status;
    throw err;
  }
  return data;
}

async function register(req, res) {
  const { email, password, displayName } = req.body || {};

  if (!isValidEmail(email)) {
    return res
      .status(400)
      .json({ code: 'INVALID_EMAIL', message: 'El email no es válido.' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({
      code: 'WEAK_PASSWORD',
      message: 'La contraseña debe tener al menos 8 caracteres.',
    });
  }
  if (typeof displayName !== 'string' || displayName.trim().length < 2) {
    return res.status(400).json({
      code: 'INVALID_DISPLAY_NAME',
      message: 'El nombre debe tener al menos 2 caracteres.',
    });
  }

  let userRecord;
  try {
    userRecord = await auth.createUser({
      email: email.toLowerCase(),
      password,
      displayName: displayName.trim(),
    });
  } catch (err) {
    if (err.code === 'auth/email-already-exists') {
      return res
        .status(409)
        .json({ code: 'EMAIL_IN_USE', message: 'Ese email ya está registrado.' });
    }
    if (err.code === 'auth/invalid-password') {
      return res.status(400).json({
        code: 'WEAK_PASSWORD',
        message: 'La contraseña no cumple los requisitos mínimos de Firebase.',
      });
    }
    console.error('createUser error', err);
    return res
      .status(500)
      .json({ code: 'INTERNAL_ERROR', message: 'No se pudo crear el usuario.' });
  }

  try {
    await collections.users().doc(userRecord.uid).set({
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
      createdAt: FieldValue.serverTimestamp(),
      lastActivity: FieldValue.serverTimestamp(),
      streak: 0,
      bestStreak: 0,
      totalPoints: 0,
      level: 1,
    });
  } catch (err) {
    console.error('Error guardando user doc; revierto Firebase Auth', err);
    await auth.deleteUser(userRecord.uid).catch(() => {});
    return res
      .status(500)
      .json({ code: 'INTERNAL_ERROR', message: 'No se pudo crear el usuario.' });
  }

  const token = signToken({
    uid: userRecord.uid,
    email: userRecord.email,
    displayName: userRecord.displayName,
  });

  return res.status(201).json({
    token,
    user: {
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
    },
  });
}

async function login(req, res) {
  const { email, password } = req.body || {};

  if (!isValidEmail(email) || typeof password !== 'string' || !password) {
    return res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      message: 'Email o contraseña incorrectos.',
    });
  }

  let signInData;
  try {
    signInData = await firebaseSignIn(email.toLowerCase(), password);
  } catch (err) {
    if (err.code === 'SERVER_MISCONFIGURED') {
      return res
        .status(500)
        .json({ code: 'SERVER_MISCONFIGURED', message: err.message });
    }
    return res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      message: 'Email o contraseña incorrectos.',
    });
  }

  const uid = signInData.localId;
  let displayName = signInData.displayName || '';

  try {
    const snap = await ensureUserFirestoreDoc(uid, signInData.email, displayName);
    displayName = snap.data().displayName || displayName || 'Usuario';
  } catch (err) {
    console.warn('No se pudo asegurar el doc de usuario en login', err);
  }

  const token = signToken({ uid, email: signInData.email, displayName });

  return res.json({
    token,
    user: { uid, email: signInData.email, displayName },
  });
}

async function me(req, res) {
  try {
    const snap = await ensureUserFirestoreDoc(
      req.user.uid,
      req.user.email,
      req.user.displayName
    );
    const data = snap.data();
    return res.json({
      user: {
        uid: data.uid,
        email: data.email,
        displayName: data.displayName,
        streak: data.streak,
        bestStreak: data.bestStreak ?? data.streak ?? 0,
        totalPoints: data.totalPoints,
        level: data.level,
        createdAt: data.createdAt?.toDate?.() ?? null,
        lastActivity: data.lastActivity?.toDate?.() ?? null,
      },
    });
  } catch (err) {
    console.error('Error en /me', err);
    return res
      .status(500)
      .json({ code: 'INTERNAL_ERROR', message: 'Error obteniendo el usuario.' });
  }
}

async function updateMe(req, res) {
  const { displayName } = req.body || {};

  if (typeof displayName !== 'string' || displayName.trim().length < 2) {
    return res.status(400).json({
      code: 'INVALID_DISPLAY_NAME',
      message: 'El nombre debe tener al menos 2 caracteres.',
    });
  }

  const trimmed = displayName.trim();
  try {
    await Promise.all([
      collections.users().doc(req.user.uid).update({ displayName: trimmed }),
      auth.updateUser(req.user.uid, { displayName: trimmed }),
    ]);
    const snap = await collections.users().doc(req.user.uid).get();
    const data = snap.data();
    return res.json({
      user: {
        uid: data.uid,
        email: data.email,
        displayName: data.displayName,
        streak: data.streak,
        bestStreak: data.bestStreak ?? 0,
        totalPoints: data.totalPoints,
        level: data.level,
      },
    });
  } catch (err) {
    console.error('updateMe error', err);
    return res
      .status(500)
      .json({ code: 'INTERNAL_ERROR', message: 'No se pudo actualizar el perfil.' });
  }
}

module.exports = { register, login, me, updateMe };
