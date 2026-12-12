const router=require('express').Router();
const db=require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { asyncRoute, id, text, integer, choice, boolean, slug, fail } = require('../lib/http');
const { cancel } = require('./bookings');
const { OPTIONS } = require('../lib/pricing');
router.use(requireAuth, requireAdmin);
const regions = ['Pakistan', 'Asia', 'Europe', 'Middle East', 'Africa', 'Americas', 'Oceania'];
function destinationInput(body) {
  const name = text(body.name, 'Name', 100), country = text(body.country, 'Country', 100);
  const image = text(body.image, 'Image URL', 1000, false);
  if (image && !/^\/images\/[a-zA-Z0-9/_-]+\.(svg|jpg|jpeg|png|webp)$/.test(image)) { try { if (new URL(image).protocol !== 'https:') throw new Error(); } catch { fail(400, 'Image must be an HTTPS URL or a local /images/ path.'); } }
  if (!Array.isArray(body.attractions) || body.attractions.length > 20) fail(400, 'Provide up to 20 attractions.');
  const key = slug(name + '-' + country);
  if (!key) fail(400, 'Use a name with letters or digits for the destination slug.');
  return { name, country, slug: key, region: choice(body.region, regions, 'region'), description: text(body.description, 'Description', 1500), image, attractions: body.attractions.map(a => text(a, 'Attraction', 100)), active: boolean(body.active) };
}
async function serviceInput(body) {
  const destination = id(body.destination);
  if (!(db.get('SELECT id FROM destinations WHERE id=?',destination))) fail(404, 'Destination not found.');
  const image=text(body.image,'Image',1000,false);if(image&&!/^\/images\/[a-zA-Z0-9/_-]+\.(svg|jpg|jpeg|png|webp)$/.test(image)){try{if(new URL(image).protocol!=='https:')throw Error();}catch{fail(400,'Invalid image path.');}}
  let details={};try{details=typeof body.details==='string'?JSON.parse(body.details||'{}'):body.details||{};}catch{fail(400,'Details must be valid JSON.');}if(!details||Array.isArray(details)||typeof details!=='object'||Object.keys(details).length>15||Object.values(details).some(v=>typeof v!=='string'&&typeof v!=='number'))fail(400,'Details must be a simple JSON object.');
  return { image,details,destination, type: choice(body.type, Object.keys(OPTIONS), 'service type'), name: text(body.name, 'Name', 120), description: text(body.description, 'Description', 1200), priceCents: integer(body.priceCents, 'Price in cents', 100, 10000000), capacity: integer(body.capacity, 'Capacity', 1, 10000), duration: integer(body.duration || 5, 'Duration', 1, 30), active: boolean(body.active) };
}
function couponInput(body) {
  const code = text(body.code, 'Coupon', 24).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(code)) fail(400, 'Coupon code must be letters, numbers, hyphens or underscores.');
  let expiresAt = null;
  if (body.expiresAt) { expiresAt = new Date(body.expiresAt); if (!Number.isFinite(+expiresAt)) fail(400, 'Invalid expiration date.'); expiresAt=expiresAt.toISOString(); }
  return { code, percent: integer(body.percent, 'Discount', 1, 50), expiresAt, active: boolean(body.active) };
}
router.get('/stats',asyncRoute(async(req,res)=>{const count=(table,where='')=>db.get(`SELECT COUNT(*) n FROM ${table} ${where}`).n;res.json({users:count('users'),destinations:count('destinations','WHERE active=1'),services:count('services','WHERE active=1'),bookings:count('bookings',"WHERE status='Confirmed'"),revenueCents:db.get("SELECT COALESCE(SUM(b.totalCents),0) n FROM bookings b JOIN payments p ON b.id=p.booking_id WHERE b.status='Confirmed' AND p.status='Paid (demo)'").n,byType:db.all("SELECT type AS _id,COUNT(*) count FROM bookings WHERE status='Confirmed' GROUP BY type")});}));
function crud(path,table,input,shape,order){
router.get('/'+path,asyncRoute(async(req,res)=>res.json(db.all(`SELECT * FROM ${table} ORDER BY ${order}`).map(shape))));
router.post('/'+path,asyncRoute(async(req,res)=>res.status(201).json(shape(db.insert(table,await input(req.body))))));
router.put('/'+path+'/:id',asyncRoute(async(req,res)=>{const value=await input(req.body),key=id(req.params.id);const result=db.transaction(()=>{const old=db.get(`SELECT * FROM ${table} WHERE id=?`,key);if(!old)fail(404,'Record not found.');if(table==='services'){if(old.type!==value.type||old.destination!==value.destination)fail(400,'Type and destination cannot change.');if(Object.values(db.service(old).reserved).some(n=>n>value.capacity))fail(409,'Capacity below existing reservations.');}return db.update(table,key,value);});res.json(shape(result));}));
router.delete('/'+path+'/:id',asyncRoute(async(req,res)=>{if(!db.update(table,id(req.params.id),{active:false}))fail(404,'Record not found.');res.json({ok:true});}));}
crud('destinations','destinations',destinationInput,db.destination,'name');
crud('services','services',serviceInput,r=>{const {reserved,...s}=db.service(r);return s;},'name');
crud('coupons','coupons',couponInput,r=>({...db.shape(r),active:!!r.active}),'code');
router.get('/users',asyncRoute(async(req,res)=>res.json(db.all('SELECT id,name,email,role,createdAt FROM users ORDER BY createdAt DESC').map(db.shape))));
router.get('/bookings',asyncRoute(async(req,res)=>res.json(db.all('SELECT * FROM bookings ORDER BY createdAt DESC').map(r=>db.booking(r,true)))));
router.patch('/bookings/:id/cancel',asyncRoute(async(req,res)=>res.json(cancel(req.params.id,req.user))));
router.get('/messages',asyncRoute(async(req,res)=>res.json(db.all('SELECT * FROM messages ORDER BY createdAt DESC').map(db.shape))));
router.patch('/messages/:id',asyncRoute(async(req,res)=>{const row=db.update('messages',id(req.params.id),{status:choice(req.body.status,['New','Resolved'],'status')});if(!row)fail(404,'Message not found.');res.json(db.shape(row));}));
router.get('/trips',asyncRoute(async(req,res)=>res.json(db.all('SELECT * FROM trip_requests ORDER BY createdAt DESC').map(r=>({...db.shape(r),user:db.shape(db.get('SELECT id,name,email FROM users WHERE id=?',r.user))})))));
router.patch('/trips/:id',asyncRoute(async(req,res)=>{const row=db.update('trip_requests',id(req.params.id),{status:choice(req.body.status,['New','In review','Completed','Declined'],'status')});if(!row)fail(404,'Trip not found.');res.json(db.shape(row));}));
module.exports=router;
