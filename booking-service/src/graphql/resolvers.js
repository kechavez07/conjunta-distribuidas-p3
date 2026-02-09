const bookingService = require('../services/BookingService');

function getUser(context) {
  if (!context.user) {
    throw new Error('No autenticado. Token JWT requerido.');
  }
  return context.user;
}

const resolvers = {
  Query: {
    bookings: async (_, __, context) => {
      const user = getUser(context);
      return bookingService.listBookings(user.userId);
    },

    upcomingBookings: async (_, __, context) => {
      const user = getUser(context);
      return bookingService.getUpcomingBookings(user.userId);
    },

    booking: async (_, { id }, context) => {
      const user = getUser(context);
      const bookings = await bookingService.listBookings(user.userId);
      return bookings.find(b => b.id === id) || null;
    }
  },

  Mutation: {
    createBooking: async (_, { fecha, servicio }, context) => {
      const user = getUser(context);
      try {
        const booking = await bookingService.createBooking({ fecha, servicio }, user);
        return { success: true, message: 'Reserva creada exitosamente', booking };
      } catch (error) {
        return { success: false, message: error.message, booking: null };
      }
    },

    cancelBooking: async (_, { id }, context) => {
      const user = getUser(context);
      try {
        const booking = await bookingService.cancelBooking(id, user);
        return { success: true, message: 'Reserva cancelada correctamente', booking };
      } catch (error) {
        return { success: false, message: error.message, booking: null };
      }
    },

    deleteBooking: async (_, { id }, context) => {
      const user = getUser(context);
      try {
        const booking = await bookingService.deleteBooking(id, user.userId);
        return { success: true, message: 'Reserva eliminada correctamente', booking };
      } catch (error) {
        return { success: false, message: error.message, booking: null };
      }
    }
  }
};

module.exports = resolvers;
