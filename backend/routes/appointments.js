const router = require('express').Router();
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

const SELECT =
  'SELECT a.id, a.patient, a.phone, a.age, d.name AS doctor, ' +
  "DATE_FORMAT(a.appt_date, '%Y-%m-%d') AS `date`, TIME_FORMAT(a.appt_time, '%H:%i') AS `time`, " +
  'a.type, a.notes, a.priority, a.status FROM appointments a JOIN doctors d ON d.id = a.doctor_id';
const STATUSES = ['confirmed', 'waiting', 'in-progress', 'completed', 'cancelled'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const todayLocal = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in the server's timezone

router.use(auth);

router.get('/', async (req, res) => {
  const where = []; const p = [];
  if (req.query.date) {
    if (!DATE_RE.test(req.query.date)) return res.status(400).json({ message: 'date must be YYYY-MM-DD' });
    p.push(req.query.date); where.push('a.appt_date = ?');
  }
  if (req.user.role === 'Doctor') {
    if (!req.user.doctor_id) return res.json([]); // a doctor account not linked to a doctor sees nothing
    p.push(req.user.doctor_id); where.push('a.doctor_id = ?');
  }
  const rows = await db.query(`${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY a.appt_date, a.appt_time LIMIT 500`, p);
  res.json(rows);
});

router.post('/', allow('Super Admin', 'Receptionist'), async (req, res) => {
  const b = req.body || {};
  const time = b.time || b.slot;
  const age = Number(b.age);
  const errs = [];
  if (!b.patient?.trim()) errs.push('Patient name is required');
  if (!/^[6-9]\d{9}$/.test(String(b.phone || ''))) errs.push('Phone must be a valid 10-digit mobile number');
  if (!Number.isInteger(age) || age < 0 || age > 120) errs.push('Age must be between 0 and 120');
  if (!DATE_RE.test(b.date || '')) errs.push('Date must be YYYY-MM-DD');
  if (!TIME_RE.test(time || '')) errs.push('Time must be HH:MM');
  if (errs.length) return res.status(400).json({ message: errs[0], errors: errs });
  if (b.date < todayLocal()) return res.status(400).json({ message: 'Date cannot be in the past' });

  const docs = b.doctor_id
    ? await db.query('SELECT * FROM doctors WHERE id = ?', [b.doctor_id])
    : await db.query('SELECT * FROM doctors WHERE name = ?', [b.doctor]);
  const doctor = docs[0];
  if (!doctor) return res.status(400).json({ message: 'Doctor not found' });
  if (!doctor.available) return res.status(409).json({ message: `${doctor.name} is not available` });

  try {
    const id = await db.tx(async c => {
      const a = await c.query(
        'INSERT INTO appointments (patient, phone, age, doctor_id, appt_date, appt_time, type, notes, priority, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [b.patient.trim(), b.phone, age, doctor.id, b.date, time, b.type || 'Consultation', b.notes || null, b.priority || 'normal', req.user.id]);
      await c.query(
        'INSERT INTO invoices (appointment_id, patient, description, amount) VALUES (?,?,?,?)',
        [a.insertId, b.patient.trim(), `${b.type || 'Consultation'} with ${doctor.name}`, doctor.fee]);
      return a.insertId;
    });
    const rows = await db.query(`${SELECT} WHERE a.id = ?`, [id]);
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That time slot is already booked for this doctor' });
    throw e;
  }
});

router.patch('/:id/status', allow('Super Admin', 'Receptionist', 'Doctor'), async (req, res) => {
  if (!STATUSES.includes(req.body?.status)) return res.status(400).json({ message: `status must be one of: ${STATUSES.join(', ')}` });
  const found = await db.query('SELECT id, doctor_id FROM appointments WHERE id = ?', [req.params.id]);
  if (!found[0]) return res.status(404).json({ message: 'Appointment not found' });
  if (req.user.role === 'Doctor' && found[0].doctor_id !== req.user.doctor_id) return res.status(403).json({ message: 'This is not your appointment' });
  try {
    await db.tx(async c => {
      await c.query('UPDATE appointments SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
      // A cancelled appointment must not leave an unpaid bill behind
      if (req.body.status === 'cancelled') await c.query("UPDATE invoices SET status = 'cancelled' WHERE appointment_id = ? AND status = 'pending'", [req.params.id]);
    });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That slot has been booked again, cannot restore this appointment' });
    throw e;
  }
  const rows = await db.query(`${SELECT} WHERE a.id = ?`, [req.params.id]);
  res.json(rows[0]);
});

module.exports = router;
