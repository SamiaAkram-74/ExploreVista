const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { asyncRoute, fail } = require('../lib/http');
const COOKIE = 'ev_session';
const cookieOptions = () => ({ httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/' });
function signIn(res, user) {
  const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '8h', algorithm: 'HS256', issuer: 'explorevista' });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: 8 * 60 * 60 * 1000 });
}
function signOut(res) { res.clearCookie(COOKIE, cookieOptions()); }
const requireAuth = asyncRoute(async (req, res, next) => {
  const token = req.cookies[COOKIE];
  if (!token) fail(401, 'Please sign in first.');
  let decoded;
  try { decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'], issuer: 'explorevista' }); }
  catch { fail(401, 'Your session has expired. Please sign in again.'); }
  const user = db.user(db.get('SELECT * FROM users WHERE id=?',decoded.sub));
  if (!user) fail(401, 'Account no longer exists.');
  req.user = user;
  next();
});
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return next(Object.assign(new Error('Administrator access required.'), { status: 403 }));
  next();
}
function publicUser(user) { return { id: String(user._id), name: user.name, email: user.email, role: user.role, wishlist: user.wishlist }; }
module.exports = { requireAuth, requireAdmin, signIn, signOut, publicUser };
