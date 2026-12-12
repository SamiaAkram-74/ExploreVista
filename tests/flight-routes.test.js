const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ev-flight-'));process.env.DB_FILE=path.join(dir,'flight.db');
const db=require('../config/db');const {installFlights,routes}=require('../lib/flight-routes');const {quote,available}=require('../lib/pricing');
const details=require('../database/service-details.json');
test('expanded flight routes preserve old records and images; repeat setup is idempotent',()=>{
 for(const [name,meta] of Object.entries(details)){
  const d=db.insert('destinations',{slug:meta.slug,name,country:'Demo',region:'Asia',description:'Demo',image:'/images/destinations/'+meta.slug+'.svg'});
  db.insert('services',{seedKey:meta.slug+'-flight',destination:d.id,type:'flight',name:'Old',description:'Demo',priceCents:20000,capacity:60,duration:5,image:'/images/flight/'+meta.slug+'.svg',details:{origin:'Islamabad'}});
 }
 const total=installFlights(db);assert.ok(total>150);assert.equal(installFlights(db),0);
 const active=db.all("SELECT s.*,d.name arrival FROM services s JOIN destinations d ON d.id=s.destination WHERE s.type='flight' AND s.active=1");assert.equal(active.length,total);
 assert.equal(db.get("SELECT COUNT(*) n FROM services WHERE active=0").n,30);
 for(const r of active){const meta=JSON.parse(r.details);assert.notEqual(meta.origin,r.arrival);assert.ok(routes[meta.origin].includes(r.arrival));assert.ok(fs.existsSync(path.join(__dirname,'../public',r.image)));}
 const match=active.filter(r=>JSON.parse(r.details).origin==='Faisalabad'&&r.arrival==='Dubai');assert.equal(match.length,2);assert.notEqual(match[0].name,match[1].name);
 assert.equal(active.filter(r=>JSON.parse(r.details).origin==='Faisalabad'&&r.arrival==='London').length,0);
});
test('one-way booking only reserves departure and applies cabin and trip pricing',()=>{
 const s={type:'flight',seedKey:'route-demo',priceCents:20000,capacity:5,reserved:{'2027-01-06':5}};
 const input={start:'2027-01-04',end:'2027-01-06',travellers:2,option:'economy'};
 const round=quote(s,input,0,'2027-01-01');const one=quote(s,{...input,tripType:'one',end:undefined},0,'2027-01-01');
 assert.equal(one.tripType,'one');assert.deepEqual(one.reservedDates,[input.start]);assert.equal(one.subtotalCents,22000);assert.equal(round.subtotalCents,40000);assert.equal(available(s,one.reservedDates),5);assert.equal(available(s,round.reservedDates),0);
 assert.ok(quote(s,{...input,tripType:'one',option:'business'},0,'2027-01-01').totalCents>one.totalCents);
 assert.throws(()=>quote(s,{...input,tripType:'invalid'},0,'2027-01-01'));
});
test.after(()=>{db.db.close();fs.rmSync(dir,{recursive:true,force:true});});
