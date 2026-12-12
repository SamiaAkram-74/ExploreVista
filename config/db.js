const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const file=process.env.DB_FILE || path.join(__dirname,'../database/explorevista.db');
fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
const db=new DatabaseSync(file);
db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
db.exec(fs.readFileSync(path.join(__dirname,'../database/schema.sql'),'utf8'));
for(const [column,definition] of [['image',"TEXT NOT NULL DEFAULT ''"],['details',"TEXT NOT NULL DEFAULT '{}'"]]){if(!db.prepare('PRAGMA table_info(services)').all().some(c=>c.name===column))db.exec(`ALTER TABLE services ADD COLUMN ${column} ${definition}`);}
if(!db.prepare('PRAGMA table_info(bookings)').all().some(c=>c.name==='tripType'))db.exec("ALTER TABLE bookings ADD COLUMN tripType TEXT NOT NULL DEFAULT 'round'");
const all=(sql,...args)=>db.prepare(sql).all(...args);
const get=(sql,...args)=>db.prepare(sql).get(...args);
const run=(sql,...args)=>db.prepare(sql).run(...args);
const encode=v=>typeof v==='boolean'?Number(v):typeof v==='object'&&v!==null?JSON.stringify(v):v??null;
// Table/column identifiers are supplied only by application code, never HTTP input.
function insert(table,values){const data={id:randomUUID(),...values};const keys=Object.keys(data);run(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(()=>'?').join(',')})`,...Object.values(data).map(encode));return get(`SELECT * FROM ${table} WHERE id=?`,data.id);}
function update(table,id,values){const keys=Object.keys(values);run(`UPDATE ${table} SET ${keys.map(k=>k+'=?').join(',')} WHERE id=?`,...Object.values(values).map(encode),id);return get(`SELECT * FROM ${table} WHERE id=?`,id);}
function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
function shape(row){if(!row)return null;const {id,...rest}=row;return {_id:id,...rest};}
function destination(row){if(!row)return null;return {...shape(row),active:!!row.active,attractions:JSON.parse(row.attractions)};}
function user(row){if(!row)return null;return {...shape(row),wishlist:all('SELECT destination FROM wishlists WHERE user=?',row.id).map(r=>r.destination)};}
function service(row){if(!row)return null;const reserved={};for(const b of all("SELECT reservedDates,units FROM bookings WHERE service=? AND status='Confirmed'",row.id)){for(const day of JSON.parse(b.reservedDates))reserved[day]=(reserved[day]||0)+b.units;}return {...shape(row),active:!!row.active,details:JSON.parse(row.details||'{}'),reserved,destination:destination(get('SELECT * FROM destinations WHERE id=?',row.destination))};}
function booking(row,withUser=false){if(!row)return null;return {...shape(row),reservedDates:JSON.parse(row.reservedDates),payment:get('SELECT method,status,transactionId FROM payments WHERE booking_id=?',row.id),...(withUser?{user:shape(get('SELECT id,name,email FROM users WHERE id=?',row.user))}:{})};}
module.exports={db,all,get,run,insert,update,transaction,shape,destination,user,service,booking};
