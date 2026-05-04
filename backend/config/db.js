// Expone la instancia de Firestore obtenida desde el Admin SDK ya inicializado.
// Centraliza la importación para que los controllers/modelos no toquen admin
// directamente y sea fácil de mockear en tests.

const { admin } = require('./firebase');

const db = admin.firestore();

const collections = {
  users: () => db.collection('users'),
  lessons: () => db.collection('lessons'),
  progress: (uid) => db.collection('users').doc(uid).collection('progress'),
};

module.exports = { db, collections, FieldValue: admin.firestore.FieldValue };
