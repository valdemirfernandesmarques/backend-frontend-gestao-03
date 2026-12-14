// backend/config/database.js
const { Sequelize } = require('sequelize');
require('dotenv').config();

const dbPort = Number(process.env.DB_PORT) || 3306;
const useSsl = process.env.DB_SSL === 'true' || dbPort === 4000;

const sequelize = new Sequelize(
  process.env.DB_NAME || 'gestao_danca',
  process.env.DB_USER || 'root',
  process.env.DB_PASS || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: dbPort,
    dialect: 'mysql',
    logging: false,
    dialectOptions: useSsl
      ? {
          ssl: {
            minVersion: 'TLSv1.2',
            rejectUnauthorized: true
          }
        }
      : {}
  }
);

// Testa a conexão ao iniciar
(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexão com MySQL estabelecida com sucesso.');
  } catch (error) {
    console.error('❌ Erro ao conectar com MySQL:', error);
  }
})();

module.exports = sequelize;