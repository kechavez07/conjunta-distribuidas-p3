const gql = require('graphql-tag');

const typeDefs = gql`
  type Booking {
    id: Int!
    userId: String!
    fecha: String!
    servicio: String!
    estado: String!
    canceladaEn: String
    fechaFormateada: String!
    createdAt: String!
    updatedAt: String!
  }

  type MutationResponse {
    success: Boolean!
    message: String!
    booking: Booking
  }

  type Query {
    bookings: [Booking!]!
    upcomingBookings: [Booking!]!
    booking(id: Int!): Booking
  }

  type Mutation {
    createBooking(fecha: String!, servicio: String!): MutationResponse!
    cancelBooking(id: Int!): MutationResponse!
    deleteBooking(id: Int!): MutationResponse!
  }
`;

module.exports = typeDefs;
