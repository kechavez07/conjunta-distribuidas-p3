const axios = require('axios');

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:5003';

class UserClient {
  async verifyUser(token) {
    try {
      const response = await axios.get(`${USER_SERVICE_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        throw new Error('Usuario no válido o token expirado');
      }
      throw new Error('Error al verificar usuario con user-service');
    }
  }
}

module.exports = new UserClient();
