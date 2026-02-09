const axios = require('axios');

const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:5002';

class NotificationClient {
  async notifyBookingCreated({ email, nombre, servicio, fecha }) {
    try {
      await axios.post(`${NOTIFICATION_SERVICE_URL}/notify/reserva`, {
        email,
        nombre,
        servicio,
        fecha
      });
    } catch (error) {
      console.error('Error al enviar notificación de reserva:', error.message);
    }
  }

  async notifyBookingCancelled({ email, nombre, servicio, fecha }) {
    try {
      await axios.post(`${NOTIFICATION_SERVICE_URL}/notify/cancelacion`, {
        email,
        nombre,
        servicio,
        fecha
      });
    } catch (error) {
      console.error('Error al enviar notificación de cancelación:', error.message);
    }
  }
}

module.exports = new NotificationClient();
