const { Op } = require('sequelize');
const Booking = require('../models/Booking');
const sequelize = require('../config/database');

class BookingRepository {
  async findAllByUserId(userId) {
    return Booking.findAll({
      where: { userId },
      order: [['created_at', 'DESC']]
    });
  }

  async findById(id) {
    return Booking.findByPk(id);
  }

  async findByIdAndUserId(id, userId) {
    return Booking.findOne({ where: { id, userId } });
  }

  async create({ userId, fecha, servicio, estado = 'activo' }) {
    return Booking.create({ userId, fecha, servicio, estado });
  }

  async deleteById(id) {
    return Booking.destroy({ where: { id } });
  }

  async cancelBookingWithTransaction(id, userId) {
    const transaction = await sequelize.transaction();
    try {
      const reserva = await Booking.findOne({
        where: { id, userId },
        transaction
      });

      if (!reserva) {
        await transaction.rollback();
        return null;
      }

      reserva.estado = 'cancelada';
      reserva.canceladaEn = new Date();
      await reserva.save({ transaction });

      const canceladas = await Booking.findAll({
        where: { userId, estado: 'cancelada' },
        order: [['cancelada_en', 'ASC']],
        transaction
      });

      if (canceladas.length > 5) {
        const aEliminar = canceladas.slice(0, canceladas.length - 5);
        const idsAEliminar = aEliminar.map(r => r.id);
        await Booking.destroy({
          where: { id: { [Op.in]: idsAEliminar } },
          transaction
        });
      }

      await transaction.commit();
      return reserva;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  async findUpcomingByUserId(userId, limit = 5) {
    const today = new Date();
    return Booking.findAll({
      where: {
        userId,
        estado: 'activo',
        fecha: { [Op.gte]: today }
      },
      order: [['fecha', 'ASC']],
      limit
    });
  }

  async countCancelledByUserId(userId) {
    return Booking.count({
      where: { userId, estado: 'cancelada' }
    });
  }
}

module.exports = new BookingRepository();
