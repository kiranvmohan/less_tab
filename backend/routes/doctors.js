const router = require('express').Router();
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

const shape = d => ({
  id: d.id,
  name: d.name,
  specialty: d.specialty,
  avatar: d.name.replace(/^Dr\.?\s*/i, '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(),
  available: Boolean(d.available),
  rating: Number(d.rating),
  patients: d.patients,
  fee: d.fee,
});

router.use(auth);

router.get('/', async (_req, res) => {
  const rows = await db.query('SELECT * FROM doctors ORDER BY name');
  res.json(rows.map(shape));
});

router.post('/', allow('Super Admin'), async (req, res) => {
  const { name, specialty, fee = 600 } = req.body || {};
  if (!name?.trim() || !specialty?.trim() || !(fee > 0)) return res.status(400).json({ message: 'Name, specialty and a valid fee are required' });
  try {
    const r = await db.query('INSERT INTO doctors (name, specialty, fee) VALUES (?,?,?)', [name.trim(), specialty.trim(), fee]);
    const rows = await db.query('SELECT * FROM doctors WHERE id = ?', [r.insertId]);
    res.status(201).json(shape(rows[0]));
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A doctor with this name already exists' });
    throw e;
  }
});

router.patch('/:id/availability', allow('Super Admin'), async (req, res) => {
  if (typeof req.body?.available !== 'boolean') return res.status(400).json({ message: '"available" must be true or false' });
  await db.query('UPDATE doctors SET available = ? WHERE id = ?', [req.body.available ? 1 : 0, req.params.id]);
  const rows = await db.query('SELECT * FROM doctors WHERE id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Doctor not found' });
  res.json(shape(rows[0]));
});

module.exports = router;
