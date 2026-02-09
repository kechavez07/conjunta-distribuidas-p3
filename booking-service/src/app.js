require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const typeDefs = require('./graphql/typeDefs');
const resolvers = require('./graphql/resolvers');
const { buildContext } = require('./middleware/auth');
const sequelize = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check endpoints
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'booking-service' });
});

app.get('/ready', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({ status: 'ready', database: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'not ready', database: 'disconnected' });
  }
});

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('Conectado a PostgreSQL (Booking Service)');

    await sequelize.sync({ alter: true });
    console.log('Modelos sincronizados con la base de datos');

    const server = new ApolloServer({
      typeDefs,
      resolvers
    });

    await server.start();

    app.use('/graphql', expressMiddleware(server, {
      context: buildContext
    }));

    app.listen(PORT, () => {
      console.log(`Booking service corriendo en puerto ${PORT}`);
      console.log(`GraphQL endpoint: http://localhost:${PORT}/graphql`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

startServer();
