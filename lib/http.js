

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function text(value, label, max = 120, required = true) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') fail(400, `${label} must be text.`);
  value = value.trim();
  if ((required && !value) || value.length > max) fail(400, `${label} is required or too long (max ${max}).`);
  return value;
}
function integer(value, label, min, max) {
  if ((typeof value !== 'number' && typeof value !== 'string') || value === '') fail(400, `Invalid ${label}.`);
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) fail(400, `${label} must be an integer from ${min} to ${max}.`);
  return n;
}
function choice(value, allowed, label) {
  if (!allowed.includes(value)) fail(400, `Invalid ${label}.`);
  return value;
}
function id(value) {
  if (typeof value !== 'string' || ! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) fail(400, 'Invalid record ID.');
  return value;
}
function email(value) {
  const e = text(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) fail(400, 'Enter a valid email address.');
  return e;
}
function slug(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function boolean(value, fallback = true) {
  if (value === undefined) return fallback;
  if (typeof value !== 'boolean') fail(400, 'Active must be true or false.');
  return value;
}
module.exports = { fail, asyncRoute, text, integer, choice, id, email, slug, boolean };
