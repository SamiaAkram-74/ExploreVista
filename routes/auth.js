const router = require('express').Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../config/db');
const { asyncRoute, fail, email, text } = require('../lib/http');
const { requireAuth, signIn, signOut, publicUser } = require('../middleware/auth');
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many authentication attempts. Try again later.' } });
function password(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72) fail(400, 'Password must contain at least 8 characters and at most 72 UTF-8 bytes.');
  return value;
}
router.post('/register', limiter, asyncRoute(async (req, res) => {
  const name = text(req.body.name, 'Name', 80);
  const address = email(req.body.email);
  const secret = password(req.body.password);
  if (db.get('SELECT id FROM users WHERE email=?',address)) fail(409, 'An account with this email already exists.');
  const user = db.user(db.insert('users',{ name, email: address, passwordHash: await bcrypt.hash(secret, 12), role: 'user' }));
  signIn(res, user);
  res.status(201).json(publicUser(user));
}));
router.post('/login', limiter, asyncRoute(async (req, res) => {
  const address = email(req.body.email);
  const secret = password(req.body.password);
  const user = db.user(db.get('SELECT * FROM users WHERE email=?',address));
  if (!user || !(await bcrypt.compare(secret, user.passwordHash))) fail(401, 'Incorrect email or password.');
  signIn(res, user);
  res.json(publicUser(user));
}));
router.post('/logout', (req, res) => { signOut(res); res.json({ ok: true }); });
router.get('/me', requireAuth, (req, res) => res.json(publicUser(req.user)));
router.patch('/profile', requireAuth, asyncRoute(async (req, res) => {
  req.user.name = text(req.body.name, 'Name', 80);
  db.update('users',req.user._id,{name:req.user.name});
  res.json(publicUser(req.user));
}));
module.exports = router;
