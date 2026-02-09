const bookingRepository = require('../repositories/BookingRepository');
const notificationClient = require('../adapters/NotificationClient');
const userClient = require('../adapters/UserClient');
const BookingDTO = require('../dtos/BookingDTO');
const CreateBookingInput = require('../dtos/CreateBookingInput');
const { formatInTimeZone } = require('date-fns-tz');
const { DateTime } = require('luxon');

class BookingService {
  async verifyUser(token) {
    return userClient.verifyUser(token);
  }

  async createBooking({ fecha, servicio }, user) {
    const input = new CreateBookingInput({ fecha, servicio });
    const errors = input.validate();
    if (errors.length > 0) {
      throw new Error(errors.join(', '));
    }

    const fechaObj = DateTime.fromISO(fecha, { zone: 'America/Guayaquil' }).toJSDate();

    const booking = await bookingRepository.create({
      userId: user.userId,
      fecha: fechaObj,
      servicio,
      estado: 'activo'
    });

    const fechaFormateada = formatInTimeZone(fechaObj, 'America/Guayaquil', 'dd/MM/yyyy HH:mm');

    await notificationClient.notifyBookingCreated({
      email: user.email,
      nombre: user.nombre || 'Usuario',
      servicio,
      fecha: fechaFormateada
    });

    return BookingDTO.fromModel(booking);
  }

  async listBookings(userId) {
    const bookings = await bookingRepository.findAllByUserId(userId);
    return BookingDTO.fromModelArray(bookings);
  }

  async cancelBooking(id, user) {
    const reserva = await bookingRepository.cancelBookingWithTransaction(id, user.userId);
    if (!reserva) {
      throw new Error('Reserva no encontrada');
    }

    const fechaFormateada = formatInTimeZone(reserva.fecha, 'America/Guayaquil', 'dd/MM/yyyy HH:mm');

    await notificationClient.notifyBookingCancelled({
      email: user.email,
      nombre: user.nombre || 'Usuario',
      servicio: reserva.servicio,
      fecha: fechaFormateada
    });

    return BookingDTO.fromModel(reserva);
  }

  async deleteBooking(id, userId) {
    const booking = await bookingRepository.findByIdAndUserId(id, userId);
    if (!booking) {
      throw new Error('Reserva no encontrada');
    }

    await bookingRepository.deleteById(id);
    return BookingDTO.fromModel(booking);
  }

  async getUpcomingBookings(userId) {
    const bookings = await bookingRepository.findUpcomingByUserId(userId, 5);
    return BookingDTO.fromModelArray(bookings);
  }
}

module.exports = new BookingService();
