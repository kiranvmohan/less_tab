const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

router.use(auth, allow('Super Admin'));

router.get('/', async (_req, res) => {
  res.json(await db.query('SELECT id, name, email, role, doctor_id, active FROM users ORDER BY id'));
});

// Create a Doctor or Receptionist login
router.post('/', async (req, res) => {
  const { name, email, password, role = 'Doctor', doctor_id = null } = req.body || {};
  if (!['Doctor', 'Receptionist'].includes(role)) return res.status(400).json({ message: 'Role must be Doctor or Receptionist' });
  if (!name?.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!/^\S+@\S+\.\S+$/.test(email || '')) return res.status(400).json({ message: 'Enter a valid email' });
  if (typeof password !== 'string' || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters with a letter and a number' });
  }
  let linkedDoctor = null;
  if (role === 'Doctor') {
    linkedDoctor = (await db.query('SELECT id FROM doctors WHERE id = ?', [doctor_id]))[0];
    if (!linkedDoctor) return res.status(400).json({ message: 'Choose a valid doctor' });
    const existing = await db.query("SELECT id FROM users WHERE doctor_id = ? AND role = 'Doctor' AND active = 1", [doctor_id]);
    if (existing[0]) return res.status(409).json({ message: 'This doctor already has a login' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const r = await db.query('INSERT INTO users (name, email, password_hash, role, doctor_id) VALUES (?,?,?,?,?)',
      [name.trim(), email.trim().toLowerCase(), hash, role, linkedDoctor ? linkedDoctor.id : null]);
    res.status(201).json({ id: r.insertId, name: name.trim(), email: email.trim().toLowerCase(), role, doctor_id: linkedDoctor ? linkedDoctor.id : null });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That email is already in use' });
    throw e;
  }
});

module.exports = router;
