const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { auth } = require('../middleware/auth');

// Compared when the email is unknown so response time doesn't reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

router.post('/login', async (req, res) => {
  const { email, password, role } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  const rows = await db.query('SELECT * FROM users WHERE email = ? AND active = 1', [email.trim().toLowerCase()]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ message: 'Invalid email or password' });
  if (role && role !== user.role) return res.status(403).json({ message: `This account is not registered as ${role}` });

  const payload = { id: user.id, name: user.name, role: user.role, doctor_id: user.doctor_id };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { ...payload, email: user.email } });
});

router.post('/change-password', auth, async (req, res) => {
  const { current, next } = req.body || {};
  if (typeof current !== 'string' || typeof next !== 'string' || !current || !next) return res.status(400).json({ message: 'Current and new password are required' });
  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return res.status(400).json({ message: 'New password must be at least 8 characters with a letter and a number' });
  if (next === current) return res.status(400).json({ message: 'New password must be different from the current one' });
  const u = (await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]))[0];
  // 400 (not 401) so a wrong current password does not log the user out
  if (!u || !(await bcrypt.compare(current, u.password_hash))) return res.status(400).json({ message: 'Current password is incorrect' });
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(next, 10), req.user.id]);
  res.json({ ok: true });
});

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

module.exports = router;
