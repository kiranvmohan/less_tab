require('dotenv').config();
const { createSchema } = require('./bootstrap');
const db = require('../db');

createSchema()
  .then(() => console.log('Database and tables are ready.'))
  .catch(e => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.pool.end());
