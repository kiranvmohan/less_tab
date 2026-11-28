const router = require('express').Router();
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

// Public: the home page "Request a demo" form
router.post('/', async (req, res) => {
  const { clinic, name, phone, email, doctors } = req.body || {};
  if (!clinic?.trim() || !name?.trim()) return res.status(400).json({ message: 'Clinic and name are required' });
  if (!/^[6-9]\d{9}$/.test(String(phone || ''))) return res.status(400).json({ message: 'Enter a valid 10-digit mobile number' });
  if (!/^\S+@\S+\.\S+$/.test(email || '')) return res.status(400).json({ message: 'Enter a valid email' });
  await db.query('INSERT INTO demo_requests (clinic, name, phone, email, doctors) VALUES (?,?,?,?,?)',
    [clinic.trim().slice(0, 120), name.trim().slice(0, 120), phone, email.trim().slice(0, 160), String(doctors || '').slice(0, 20)]);
  res.status(201).json({ ok: true });
});

router.get('/', auth, allow('Super Admin'), async (_req, res) => {
  res.json(await db.query('SELECT * FROM demo_requests ORDER BY id DESC LIMIT 200'));
});

module.exports = router;
