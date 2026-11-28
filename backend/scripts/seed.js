require('dotenv').config();
const { seedDemo } = require('./bootstrap');
const db = require('../db');

seedDemo()
  .then(() => console.log('Seeded doctors and demo users (admin@lesstab.in, doctor@lesstab.in, reception@lesstab.in).'))
  .catch(e => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.pool.end());
