require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('./config/db');
const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'https:', 'data:'], scriptSrc: ["'self'"], styleSrc: ["'self'"], connectSrc: ["'self'"], upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null } } }));
app.use(express.json({ limit: '32kb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 60000, limit: 180, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests.' } }));
// Same-origin JSON writes only. No permissive CORS configuration.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    if (req.get('sec-fetch-site') === 'cross-site') return res.status(403).json({ error: 'Cross-site request denied.' });
    if (!req.is('application/json')) return res.status(415).json({ error: 'Use application/json.' });
  }
  next();
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/bookings', require('./routes/bookings').router);
app.use('/api/admin', require('./routes/admin'));
app.use('/api/account', require('./routes/account'));
app.use('/api', require('./routes/catalog'));
app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (String(err.message).includes('UNIQUE constraint failed')) return res.status(409).json({ error: 'This record already exists.' });
  if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ error: 'Invalid record data.' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Server error. Check the server console.' : err.message });
});
async function main() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace_this')) throw new Error('Set a random JWT_SECRET (at least 32 characters) in .env.');

  // Ensure indexes are available before accepting requests.

  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`ExploreVista: http://localhost:${port}`));
}
main().catch(err => { console.error(err.message); process.exit(1); });
