const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ev-sqlite-'));process.env.DB_FILE=path.join(dir,'test.db');
const db=require('../config/db');
test('schema, foreign keys, unique email and rollback',()=>{
assert.equal(db.all("SELECT name FROM sqlite_master WHERE type='table'").length,10);
const u=db.insert('users',{name:'Test',email:'test@example.test',passwordHash:'test'});
assert.throws(()=>db.insert('users',{name:'Duplicate',email:u.email,passwordHash:'test'}));
assert.throws(()=>db.run('INSERT INTO wishlists VALUES (?,?)',u.id,'missing'));
assert.throws(()=>db.transaction(()=>{db.insert('messages',{name:'A',email:'a@b.test',message:'test'});throw Error('rollback');}));
assert.equal(db.get('SELECT COUNT(*) n FROM messages').n,0);
});
test('booking and payment persist together; cancellation releases inventory',()=>{
const u=db.get('SELECT * FROM users LIMIT 1');const d=db.insert('destinations',{slug:'test',name:'Test',country:'Test',region:'Asia',description:'Test'});const s=db.insert('services',{destination:d.id,type:'hotel',name:'Test Hotel',description:'Test',priceCents:10000,capacity:2,duration:1});
const b=db.transaction(()=>{const b=db.insert('bookings',{reference:'EV-TEST',user:u.id,destination:d.id,service:s.id,destinationName:d.name,serviceName:s.name,type:s.type,start:'2030-01-01',end:'2030-01-02',travellers:2,units:1,reservedDates:['2030-01-01'],option:'standard',contactName:u.name,subtotalCents:10000,discountCents:0,taxCents:500,totalCents:10500});db.run('INSERT INTO payments VALUES (?,?,?,?)',b.id,'card','Paid (demo)','TEST');return b;});
assert.equal(db.service(s).reserved['2030-01-01'],1);assert.equal(db.booking(b).payment.status,'Paid (demo)');db.transaction(()=>{db.update('bookings',b.id,{status:'Cancelled'});db.run("UPDATE payments SET status='Cancelled (demo)' WHERE booking_id=?",b.id);});assert.deepEqual(db.service(s).reserved,{});assert.equal(db.booking(db.get('SELECT * FROM bookings WHERE id=?',b.id)).payment.status,'Cancelled (demo)');
});
test.after(()=>{db.db.close();fs.rmSync(dir,{recursive:true,force:true});});
