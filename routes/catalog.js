const router=require('express').Router();
const db=require('../config/db');
const {asyncRoute,id,text,choice,fail}=require('../lib/http');
const {quote,available,UNITS,OPTIONS}=require('../lib/pricing');
const REGIONS=['Pakistan','Asia','Europe','Middle East','Africa','Americas','Oceania'];
function list(q){const search=text(q.search,'Search',100,false).toLowerCase();const region=q.region?choice(q.region,REGIONS,'region'):'';return db.all('SELECT * FROM destinations WHERE active=1 ORDER BY name').map(db.destination).filter(d=>(!region||d.region===region)&&(!q.destination||d._id===id(q.destination))&&[d.name,d.country,d.description].some(v=>v.toLowerCase().includes(search)));}
router.get('/destinations',asyncRoute(async(req,res)=>res.json(list(req.query))));
router.get('/destinations/:id',asyncRoute(async(req,res)=>{const d=db.destination(db.get('SELECT * FROM destinations WHERE id=? AND active=1',id(req.params.id)));if(!d)fail(404,'Destination not found.');res.json(d);}));
router.get('/flight-cities',asyncRoute(async(req,res)=>{const rows=db.all("SELECT s.details,d.name FROM services s JOIN destinations d ON d.id=s.destination WHERE s.type='flight' AND s.active=1 AND d.active=1");res.json({origins:[...new Set(rows.map(r=>JSON.parse(r.details).origin).filter(Boolean))].sort(),arrivals:[...new Set(rows.map(r=>r.name))].sort()});}));
router.get('/services',asyncRoute(async(req,res)=>{
 const type=choice(req.query.type||'tour',Object.keys(OPTIONS),'service type');
 const ids=new Set(list(req.query).map(d=>d._id));
 const arrival=text(req.query.arrival,'Arrival',100,false).toLowerCase();
 const origin=text(req.query.origin,'Origin',100,false).toLowerCase();
 if(type==='flight'&&origin&&origin===arrival)fail(400,'Departure and arrival cities must differ.');
 const feature=text(req.query.feature,'Feature',100,false).toLowerCase();
 const max=req.query.maxPrice?Number(req.query.maxPrice)*100:Infinity;
 if(Number.isNaN(max)||max<=0)fail(400,'Invalid maximum price.');
 const result=db.all('SELECT * FROM services WHERE type=? AND active=1 ORDER BY name',type).filter(s=>ids.has(s.destination)).map(row=>{
  const item=db.service(row);const {reserved,seedKey,...safe}=item;
  let remaining=null, estimate=null;
  if(req.query.start&&(type==='tour'||req.query.end||req.query.tripType==='one')){
   const cost=quote(item,{start:req.query.start,end:req.query.end,travellers:req.query.travellers||1,units:req.query.units||1,tripType:type==='flight'?req.query.tripType:undefined,option:type==='flight'?req.query.option:undefined});
   remaining=available(item,cost.reservedDates);
   estimate={tripType:cost.tripType,start:cost.start,end:cost.end,days:cost.days,units:cost.units,travellers:cost.travellers,totalCents:cost.totalCents,subtotalCents:cost.subtotalCents,ratePercent:cost.ratePercent,option:cost.option};
  }
  const rating=db.get('SELECT AVG(rating) average,COUNT(*) count FROM reviews WHERE destination=?',row.destination);
  return {...safe,available:remaining,estimate,unit:UNITS[type],rating:rating.count?Number(rating.average.toFixed(1)):null,reviewCount:rating.count};
 });
 res.json(result.filter(s=>(!origin||String(s.details.origin||'').toLowerCase()===origin)&&(!arrival||s.destination.name.toLowerCase()===arrival)&&(!feature||[s.name,s.description,...Object.values(s.details)].join(' ').toLowerCase().includes(feature))&&s.priceCents<=max&& (req.query.onlyAvailable!=='true'||s.available===null||s.available>=s.estimate.units)));
}));
router.get('/services/:id',asyncRoute(async(req,res)=>{const item=db.service(db.get('SELECT * FROM services WHERE id=? AND active=1',id(req.params.id)));if(!item||!item.destination.active)fail(404,'Travel service not found.');const {reserved,seedKey,...safe}=item;res.json({...safe,unit:UNITS[item.type]});}));
router.get('/reviews/:destinationId',asyncRoute(async(req,res)=>res.json(db.all('SELECT r.*,u.name FROM reviews r JOIN users u ON u.id=r.user WHERE r.destination=? ORDER BY r.createdAt DESC LIMIT 100',id(req.params.destinationId)).map(r=>({_id:r.id,user:{_id:r.user,name:r.name},rating:r.rating,comment:r.comment,createdAt:r.createdAt})))));
module.exports=router;
