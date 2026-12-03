const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

const SELECT =
  "SELECT CONCAT('INV-', LPAD(i.id, 5, '0')) AS id, i.patient, i.description AS `desc`, " +
  "DATE_FORMAT(i.created_at, '%Y-%m-%d') AS `date`, i.amount, i.status, p.method, p.provider_ref AS txn " +
  "FROM invoices i " +
  // latest successful payment per invoice, joined through a derived table (portable across MySQL, MariaDB and TiDB)
  "LEFT JOIN (SELECT invoice_id, MAX(id) AS pid FROM payments WHERE status = 'success' GROUP BY invoice_id) lp ON lp.invoice_id = i.id " +
  "LEFT JOIN payments p ON p.id = lp.pid";
const METHODS = ['UPI', 'Net Banking', 'Card'];
const toId = s => { const m = /^INV-(\d+)$/.exec(s || ''); return m ? Number(m[1]) : 0; };

router.use(auth, allow('Super Admin', 'Receptionist'));

router.get('/', async (_req, res) => {
  res.json(await db.query(`${SELECT} ORDER BY i.id DESC LIMIT 500`));
});

router.get('/:number', async (req, res) => {
  const rows = await db.query(`${SELECT} WHERE i.id = ?`, [toId(req.params.number)]);
  if (!rows[0]) return res.status(404).json({ message: 'Invoice not found' });
  res.json(rows[0]);
});

// DEMO payment: records a payment without a real gateway.
// For production, replace with: create order -> gateway checkout -> verify signature / webhook -> mark paid.
router.post('/:number/pay', async (req, res) => {
  if (process.env.PAYMENT_MODE !== 'demo') return res.status(501).json({ message: 'Payment gateway is not configured yet' });
  const method = req.body?.method;
  if (!METHODS.includes(method)) return res.status(400).json({ message: `method must be one of: ${METHODS.join(', ')}` });
  const invoiceId = toId(req.params.number);
  const result = await db.tx(async c => {
    const inv = (await c.query('SELECT id, amount, status FROM invoices WHERE id = ? FOR UPDATE', [invoiceId]))[0];
    if (!inv) return { code: 404, message: 'Invoice not found' };
    if (inv.status === 'paid') return { code: 409, message: 'Invoice is already paid' };
    if (inv.status === 'cancelled') return { code: 409, message: 'Invoice is cancelled' };
    const ref = 'TXN' + crypto.randomInt(10000000, 99999999);
    await c.query('INSERT INTO payments (invoice_id, amount, method, provider, provider_ref) VALUES (?,?,?,?,?)', [inv.id, inv.amount, method, 'demo', ref]);
    await c.query("UPDATE invoices SET status = 'paid' WHERE id = ?", [inv.id]);
    return { code: 200 };
  });
  if (result.code !== 200) return res.status(result.code).json({ message: result.message });
  const rows = await db.query(`${SELECT} WHERE i.id = ?`, [invoiceId]);
  res.json(rows[0]);
});

module.exports = router;