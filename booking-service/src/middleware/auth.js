const jwt = require('jsonwebtoken');
const userClient = require('../adapters/UserClient');

async function buildContext({ req }) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return { user: null, token: null };
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    try {
      await userClient.verifyUser(token);
    } catch (err) {
      console.warn('Advertencia al verificar usuario con user-service:', err.message);
    }

    return {
      user: {
        userId: decoded.userId,
        nombre: decoded.nombre,
        email: decoded.email
      },
      token
    };
  } catch (err) {
    return { user: null, token: null };
  }
}

module.exports = { buildContext };
