const { formatInTimeZone } = require('date-fns-tz');

class BookingDTO {
  constructor(booking) {
    this.id = booking.id;
    this.userId = booking.userId;
    this.fecha = booking.fecha;
    this.servicio = booking.servicio;
    this.estado = booking.estado;
    this.canceladaEn = booking.canceladaEn;
    this.fechaFormateada = formatInTimeZone(
      new Date(booking.fecha),
      'America/Guayaquil',
      'dd/MM/yyyy HH:mm:ss'
    );
    this.createdAt = booking.createdAt;
    this.updatedAt = booking.updatedAt;
  }

  static fromModel(booking) {
    return new BookingDTO(booking.dataValues || booking);
  }

  static fromModelArray(bookings) {
    return bookings.map(b => BookingDTO.fromModel(b));
  }
}

module.exports = BookingDTO;
