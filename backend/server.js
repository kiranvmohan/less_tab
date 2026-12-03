require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./db');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === '3e2d2400360441155e6c3f90aa1f3b13b4b2a1a5902c015d708efefb6fe2575935466e45b3f6e2873e642932f96a59fb') {
  console.error('Set a strong JWT_SECRET in .env before starting the server.');
  process.exit(1);
}

const app = express();
// Behind a hosting proxy (Railway, Render...) so rate limits use the visitor's real IP
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet());
const allowed = (process.env.CLIENT_URL || ' https://lesstab.netlify.app').split(',').map(s => s.trim().replace(/\/+$/, ''));
app.use(cors({
  // In development any localhost port is accepted, so a changed Vite port does not break the app
  origin: (origin, cb) => cb(null, !origin || allowed.includes(origin) || (process.env.NODE_ENV !== 'production' && /^http:\/\/localhost:\d+$/.test(origin))),
}));
app.use(express.json({ limit: '100kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

const strict = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, message: { message: 'Too many attempts. Try again later.' } });
app.use('/api/auth/login', strict);
app.use('/api/demo-requests', rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, message: { message: 'Too many requests. Try again later.' } }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/invoices', require('./routes/invoices'));
app.use('/api/users', require('./routes/users'));
app.use('/api/demo-requests', require('./routes/demoRequests'));

app.use((_req, res) => res.status(404).json({ message: 'Not found' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;
const { createSchema, seedDemo } = require('./scripts/bootstrap');

// AUTO_INIT_DB=true creates the tables and demo accounts on startup (handy for a first deploy)
const ready = process.env.AUTO_INIT_DB === 'true' ? createSchema().then(seedDemo) : db.query('SELECT 1');
ready
  .then(() => app.listen(PORT, () => console.log(`LessTab API running on port ${PORT}`)))
  .catch(err => { console.error('Cannot connect to MySQL:', err.message); process.exit(1); });
