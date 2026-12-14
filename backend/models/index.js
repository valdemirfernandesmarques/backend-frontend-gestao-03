// backend/models/index.js
const { Sequelize, DataTypes } = require("sequelize");
require("dotenv").config();

// ===============================
// CONEXÃO COM BANCO
// ===============================
const dbPort = Number(process.env.DB_PORT) || 3306;
const useSsl = process.env.DB_SSL === "true" || dbPort === 4000;

const sequelize = new Sequelize(
  process.env.DB_NAME || "gestao_danca",
  process.env.DB_USER || "root",
  process.env.DB_PASS !== undefined ? process.env.DB_PASS : "",
  {
    host: process.env.DB_HOST || "127.0.0.1",
    port: dbPort,
    dialect: "mysql",
    logging: false,
    timezone: "-03:00",
    dialectOptions: useSsl
      ? {
          ssl: {
            minVersion: "TLSv1.2",
            rejectUnauthorized: true,
          },
        }
      : {},
  }
);

sequelize
  .authenticate()
  .then(() => console.log("Conexão com MySQL OK!"))
  .catch((err) => console.error("Erro de conexão:", err));

// ===============================
// OBJETO DB
// ===============================
const db = {};
db.sequelize = sequelize;
db.Sequelize = Sequelize;

// ===============================
// MODELS
// ===============================
db.Escola = require("./escola")(sequelize, DataTypes);
db.User = require("./User")(sequelize, DataTypes);

// 🔐 RECUPERAÇÃO DE SENHA (ESTAVA FALTANDO)
db.PasswordResetToken = require("./PasswordResetToken")(sequelize, DataTypes);

db.Aluno = require("./Aluno")(sequelize, DataTypes);
db.Professor = require("./Professor")(sequelize, DataTypes);
db.Funcionario = require("./Funcionario")(sequelize, DataTypes);

db.Modalidade = require("./Modalidade")(sequelize, DataTypes);
db.Turma = require("./Turma")(sequelize, DataTypes);

db.Matricula = require("./Matricula")(sequelize, DataTypes);
db.Mensalidade = require("./Mensalidade")(sequelize, DataTypes);

db.Pagamento = require("./Pagamento")(sequelize, DataTypes);

// FINANCEIRO
db.LancamentoFinanceiro = require("./LancamentoFinanceiro")(sequelize, DataTypes);
db.Comissao = require("./Comissao")(sequelize, DataTypes);

// VENDAS
db.Produto = require("./Produto")(sequelize, DataTypes);
db.Venda = require("./Venda")(sequelize, DataTypes);
db.VendaItem = require("./VendaItem")(sequelize, DataTypes);

// RELAÇÕES
db.ProfessorModalidade = require("./ProfessorModalidade")(sequelize, DataTypes);

// SUPER_ADMIN
db.IsencaoTaxa = require("./IsencaoTaxa")(sequelize, DataTypes);
db.TransacaoFinanceira = require("./TransacaoFinanceira")(sequelize, DataTypes);

// ===============================
// ASSOCIAÇÕES
// ===============================
Object.keys(db).forEach((modelName) => {
  if (db[modelName] && db[modelName].associate) {
    db[modelName].associate(db);
  }
});

module.exports = db;