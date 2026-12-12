const test = require('node:test');
const assert = require('node:assert/strict');
const { quote, available, dates } = require('../lib/pricing');
const today='2027-01-01', base={start:'2027-01-02',end:'2027-01-07',travellers:2,units:1};
test('tour price, coupon, tax and duration',()=>{const q=quote({type:'tour',priceCents:29900,duration:5},{...base,option:'standard'},10,today);assert.equal(q.subtotalCents,59800);assert.equal(q.discountCents,5980);assert.equal(q.taxCents,2691);assert.equal(q.totalCents,56511);assert.equal(q.reservedDates.length,5);});
test('hotel price depends on rooms and nights',()=>{const q=quote({type:'hotel',priceCents:10000},{...base,units:2,travellers:4,option:'deluxe'},0,today);assert.equal(q.totalCents,157500);assert.equal(q.quantity,10);});
test('flight reserves only departure and return dates',()=>{const q=quote({type:'flight',priceCents:20000},{...base,option:'business'},0,today);assert.deepEqual(q.reservedDates,[base.start,base.end]);assert.equal(q.totalCents,100800);});
test('car price uses vehicles and rental days',()=>{const q=quote({type:'car',priceCents:2500},{...base,units:2,travellers:5,option:'suv'},0,today);assert.equal(q.totalCents,44625);});
test('reject past and invalid dates, invalid options and excessive occupancy',()=>{assert.throws(()=>dates('2026-12-31',base.end,today));assert.throws(()=>dates('2027-02-30','2027-03-03',today));assert.throws(()=>quote({type:'hotel',priceCents:10000},{...base,travellers:3},0,today));assert.throws(()=>quote({type:'tour',priceCents:10000,duration:5},{...base,option:'constructor'},0,today));});
test('availability is the minimum remaining stock across occupied dates',()=>{assert.equal(available({capacity:10,reserved:{'2027-01-02':2,'2027-01-03':7}},['2027-01-02','2027-01-03']),3);assert.equal(available({capacity:5,reserved:new Map([['2027-01-02',5]])},['2027-01-02']),0);});

test('fixed sedan listing uses advertised price and rejects other classes',()=>{
 const s={type:'car',priceCents:5000,details:{model:'Toyota Corolla'}};
 const input={start:'2030-01-01',end:'2030-01-03',travellers:2,units:1,option:'sedan'};
 const {quote}=require('../lib/pricing');
 const assert=require('node:assert/strict');
 assert.equal(quote(s,input,0,'2030-01-01').subtotalCents,10000);
 assert.throws(()=>quote(s,{...input,option:'suv'},0,'2030-01-01'));
});
