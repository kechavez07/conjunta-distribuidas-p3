require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'bookingdb',
  process.env.DB_USER || 'booking_user',
  process.env.DB_PASSWORD || 'booking_pass',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: console.log
  }
);

async function runMigrations() {
  try {
    await sequelize.authenticate();
    console.log('Conectado a PostgreSQL');

    const migrationFile = path.join(__dirname, '001_create_bookings.sql');
    const sql = fs.readFileSync(migrationFile, 'utf8');

    await sequelize.query(sql);
    console.log('Migración ejecutada exitosamente');

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('Error al ejecutar migración:', error);
    process.exit(1);
  }
}

runMigrations();
