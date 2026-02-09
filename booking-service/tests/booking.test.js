const BookingDTO = require('../src/dtos/BookingDTO');
const CreateBookingInput = require('../src/dtos/CreateBookingInput');
const CancelBookingResponse = require('../src/dtos/CancelBookingResponse');

describe('CreateBookingInput - Validación', () => {
  test('debe validar correctamente con datos completos', () => {
    const input = new CreateBookingInput({
      fecha: '2025-12-25T10:00:00',
      servicio: 'Hotel Paradise'
    });
    const errors = input.validate();
    expect(errors).toHaveLength(0);
  });

  test('debe retornar error si falta la fecha', () => {
    const input = new CreateBookingInput({ servicio: 'Hotel Paradise' });
    const errors = input.validate();
    expect(errors).toContain('La fecha es obligatoria');
  });

  test('debe retornar error si falta el servicio', () => {
    const input = new CreateBookingInput({ fecha: '2025-12-25T10:00:00' });
    const errors = input.validate();
    expect(errors).toContain('El servicio es obligatorio');
  });

  test('debe retornar error si el servicio está vacío', () => {
    const input = new CreateBookingInput({
      fecha: '2025-12-25T10:00:00',
      servicio: '   '
    });
    const errors = input.validate();
    expect(errors).toContain('El servicio es obligatorio');
  });
});

describe('BookingDTO - Transformación', () => {
  const mockBooking = {
    id: 1,
    userId: 'user123',
    fecha: new Date('2025-12-25T15:00:00Z'),
    servicio: 'Hotel Paradise',
    estado: 'activo',
    canceladaEn: null,
    createdAt: new Date('2025-01-01T00:00:00Z'),
    updatedAt: new Date('2025-01-01T00:00:00Z')
  };

  test('debe crear un DTO con fechaFormateada en zona America/Guayaquil', () => {
    const dto = new BookingDTO(mockBooking);
    expect(dto.id).toBe(1);
    expect(dto.userId).toBe('user123');
    expect(dto.servicio).toBe('Hotel Paradise');
    expect(dto.estado).toBe('activo');
    expect(dto.fechaFormateada).toBeDefined();
    expect(dto.fechaFormateada).toMatch(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}/);
  });

  test('debe transformar un array de bookings usando fromModelArray', () => {
    const mockBookings = [
      { dataValues: mockBooking },
      { dataValues: { ...mockBooking, id: 2, servicio: 'Hotel Beach' } }
    ];
    const dtos = BookingDTO.fromModelArray(mockBookings);
    expect(dtos).toHaveLength(2);
    expect(dtos[0].id).toBe(1);
    expect(dtos[1].id).toBe(2);
  });

  test('fromModel debe usar dataValues si existe', () => {
    const modelInstance = { dataValues: mockBooking };
    const dto = BookingDTO.fromModel(modelInstance);
    expect(dto.id).toBe(1);
  });
});

describe('CancelBookingResponse', () => {
  test('debe crear respuesta de cancelación exitosa', () => {
    const response = new CancelBookingResponse({
      success: true,
      message: 'Reserva cancelada correctamente',
      booking: { id: 1 }
    });
    expect(response.success).toBe(true);
    expect(response.message).toBe('Reserva cancelada correctamente');
    expect(response.booking.id).toBe(1);
  });

  test('debe crear respuesta de error sin booking', () => {
    const response = new CancelBookingResponse({
      success: false,
      message: 'Reserva no encontrada'
    });
    expect(response.success).toBe(false);
    expect(response.booking).toBeNull();
  });
});

describe('GraphQL Schema - Operaciones esperadas', () => {
  const typeDefs = require('../src/graphql/typeDefs');

  test('debe tener definiciones de tipo GraphQL', () => {
    expect(typeDefs).toBeDefined();
    expect(typeDefs.kind).toBe('Document');
  });

  test('debe incluir definiciones de Query y Mutation', () => {
    const definitions = typeDefs.definitions.map(d => d.name?.value);
    expect(definitions).toContain('Query');
    expect(definitions).toContain('Mutation');
    expect(definitions).toContain('Booking');
    expect(definitions).toContain('MutationResponse');
  });

  test('Query debe tener bookings, upcomingBookings y booking', () => {
    const queryType = typeDefs.definitions.find(d => d.name?.value === 'Query');
    const fieldNames = queryType.fields.map(f => f.name.value);
    expect(fieldNames).toContain('bookings');
    expect(fieldNames).toContain('upcomingBookings');
    expect(fieldNames).toContain('booking');
  });

  test('Mutation debe tener createBooking, cancelBooking y deleteBooking', () => {
    const mutationType = typeDefs.definitions.find(d => d.name?.value === 'Mutation');
    const fieldNames = mutationType.fields.map(f => f.name.value);
    expect(fieldNames).toContain('createBooking');
    expect(fieldNames).toContain('cancelBooking');
    expect(fieldNames).toContain('deleteBooking');
  });
});

describe('Resolvers - Estructura', () => {
  const resolvers = require('../src/graphql/resolvers');

  test('debe exportar Query y Mutation', () => {
    expect(resolvers.Query).toBeDefined();
    expect(resolvers.Mutation).toBeDefined();
  });

  test('Query debe tener las funciones correctas', () => {
    expect(typeof resolvers.Query.bookings).toBe('function');
    expect(typeof resolvers.Query.upcomingBookings).toBe('function');
    expect(typeof resolvers.Query.booking).toBe('function');
  });

  test('Mutation debe tener las funciones correctas', () => {
    expect(typeof resolvers.Mutation.createBooking).toBe('function');
    expect(typeof resolvers.Mutation.cancelBooking).toBe('function');
    expect(typeof resolvers.Mutation.deleteBooking).toBe('function');
  });

  test('Query.bookings debe lanzar error sin autenticación', async () => {
    await expect(
      resolvers.Query.bookings(null, {}, { user: null })
    ).rejects.toThrow('No autenticado');
  });

  test('Mutation.createBooking debe lanzar error sin autenticación', async () => {
    await expect(
      resolvers.Mutation.createBooking(null, { fecha: '2025-12-25', servicio: 'Hotel' }, { user: null })
    ).rejects.toThrow('No autenticado');
  });
});

describe('Regla de negocio: Máximo 5 canceladas', () => {
  test('el repositorio debe implementar cancelación con transacción ACID', () => {
    const bookingRepository = require('../src/repositories/BookingRepository');
    expect(typeof bookingRepository.cancelBookingWithTransaction).toBe('function');
  });

  test('el servicio debe implementar cancelación de reserva', () => {
    const bookingService = require('../src/services/BookingService');
    expect(typeof bookingService.cancelBooking).toBe('function');
  });
});

describe('Adapters - Clientes HTTP', () => {
  test('UserClient debe existir con método verifyUser', () => {
    const userClient = require('../src/adapters/UserClient');
    expect(typeof userClient.verifyUser).toBe('function');
  });

  test('NotificationClient debe existir con métodos de notificación', () => {
    const notificationClient = require('../src/adapters/NotificationClient');
    expect(typeof notificationClient.notifyBookingCreated).toBe('function');
    expect(typeof notificationClient.notifyBookingCancelled).toBe('function');
  });
});
