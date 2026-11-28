// Creates the tables and the demo data. Safe to run many times.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const cfg = require('../config');
const db = require('../db');

const DOCTORS = [
  ['Dr. Ananya Krishnan', 'Cardiologist', 1, 4.9, 1240, 800],
  ['Dr. Rajan Mehta', 'Neurologist', 1, 4.8, 980, 900],
  ['Dr. Priya Nair', 'Dermatologist', 0, 4.7, 1560, 600],
  ['Dr. Suresh Patel', 'Orthopedic', 1, 4.9, 870, 700],
];

async function createSchema() {
  if (!/^[A-Za-z0-9_]+$/.test(cfg.database)) throw new Error('Database name may only contain letters, numbers and underscores');
  const { database, ...conn } = cfg;
  const c = await mysql.createConnection({ ...conn, multipleStatements: true });
  try {
    // On a hosted database the schema already exists and CREATE DATABASE may not be allowed
    try { await c.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`); } catch { /* ignore */ }
    await c.query(`USE \`${database}\``);
    await c.query(fs.readFileSync(path.join(__dirname, '../sql/schema.sql'), 'utf8'));
  } finally {
    await c.end();
  }
}

async function seedDemo() {
  for (const d of DOCTORS) {
    await db.query('INSERT INTO doctors (name, specialty, available, rating, patients, fee) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE name = name', d);
  }
  const hash = await bcrypt.hash(process.env.SEED_PASSWORD || 'Lesstab@123', 10);
  const ananya = (await db.query("SELECT id FROM doctors WHERE name = 'Dr. Ananya Krishnan'"))[0];
  const users = [
    ['Clinic Admin', 'admin@lesstab.in', 'Super Admin', null],
    ['Dr. Ananya Krishnan', 'doctor@lesstab.in', 'Doctor', ananya.id],
    ['Front Desk', 'reception@lesstab.in', 'Receptionist', null],
  ];
  for (const [name, email, role, doctorId] of users) {
    await db.query('INSERT INTO users (name, email, password_hash, role, doctor_id) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE email = email', [name, email, hash, role, doctorId]);
  }
}

module.exports = { createSchema, seedDemo };
