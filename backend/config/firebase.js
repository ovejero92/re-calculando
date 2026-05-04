// Inicializa el Firebase Admin SDK una sola vez por proceso y exporta la instancia.
// Las credenciales se leen de FIREBASE_SERVICE_ACCOUNT_PATH (recomendado, archivo
// en backend/secrets/) o, alternativamente, de FIREBASE_CONFIG (JSON inline).

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');

const ROOT = path.resolve(__dirname, '../..');

function loadServiceAccount() {
  const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (filePath) {
    const absolute = path.isAbsolute(filePath) ? filePath : path.join(ROOT, filePath);
    if (!fs.existsSync(absolute)) {
      throw new Error(
        `FIREBASE_SERVICE_ACCOUNT_PATH apunta a un archivo que no existe: ${absolute}`
      );
    }
    return JSON.parse(fs.readFileSync(absolute, 'utf8'));
  }

  const inline = process.env.FIREBASE_CONFIG;
  if (inline) {
    try {
      return JSON.parse(inline);
    } catch (err) {
      throw new Error('FIREBASE_CONFIG no es JSON válido: ' + err.message);
    }
  }

  throw new Error(
    'Faltan credenciales del Admin SDK. Definí FIREBASE_SERVICE_ACCOUNT_PATH o FIREBASE_CONFIG en .env.'
  );
}

function getAdmin() {
  if (!admin.apps.length) {
    const serviceAccount = loadServiceAccount();
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }
  return admin;
}

module.exports = {
  admin: getAdmin(),
  auth: getAdmin().auth(),
};
