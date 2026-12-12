require('dotenv').config();
const bcrypt=require('bcryptjs');
const db=require('./config/db');
const {slug,email}=require('./lib/http');
const detailData=require('./database/service-details.json');
const entries = [
 ['Hunza Valley','Pakistan','Pakistan',299,'Mountain valleys and blue lakes','Attabad Lake|Baltit Fort|Passu Cones','1464822759023-fed622ff2c3b'],
 ['Skardu','Pakistan','Pakistan',329,'Mountain scenery and peaceful lakes','Shangrila Lake|Shigar Fort|Deosai','1501785888041-af3ef285b470'],
 ['Murree','Pakistan','Pakistan',149,'Pine forests and hill stations','Mall Road|Patriata|Kashmir Point','1472396961693-142e6e269027'],
 ['Swat','Pakistan','Pakistan',229,'Green valleys and river scenery','Malam Jabba|Kalam|Mingora','1470770841072-f978cf4d019e'],
 ['Naran','Pakistan','Pakistan',239,'Alpine lakes and summer adventures','Saif-ul-Muluk|Babusar Pass','1464822759023-fed622ff2c3b'],
 ['Islamabad','Pakistan','Pakistan',179,'Modern city and green hills','Faisal Mosque|Margalla Hills|Lok Virsa',''],
 ['Lahore','Pakistan','Pakistan',159,'Heritage, gardens and food','Lahore Fort|Badshahi Mosque|Shalimar Gardens',''],
 ['Karachi','Pakistan','Pakistan',199,'Coastal city and culture','Clifton Beach|Mohatta Palace',''],
 ['Multan','Pakistan','Pakistan',129,'Historic shrines and craft traditions','Shah Rukn-e-Alam|Old City',''],
 ['Bahawalpur','Pakistan','Pakistan',159,'Palaces and desert landscapes','Noor Mahal|Derawar Fort',''],
 ['Chitral','Pakistan','Pakistan',319,'Mountain communities and scenic valleys','Chitral Fort|Kalash Valleys','1501785888041-af3ef285b470'],
 ['Gilgit','Pakistan','Pakistan',279,'Gateway to mountain adventures','Kargah Buddha|Gilgit River','1464822759023-fed622ff2c3b'],
 ['Peshawar','Pakistan','Pakistan',159,'Old bazaars and cultural heritage','Qissa Khwani Bazaar|Peshawar Museum',''],
 ['Quetta','Pakistan','Pakistan',219,'Mountain city and orchard scenery','Hanna Lake|Urak Valley',''],
 ['Gwadar','Pakistan','Pakistan',249,'Coastal scenery and beaches','Hammerhead|Gwadar Beach','1500375592092-40eb2168fd21'],
 ['Paris','France','Europe',899,'Art, history and riverside streets','Eiffel Tower|Louvre Museum|Seine','1502602898657-3e91760cbb34'],
 ['Bali','Indonesia','Asia',649,'Tropical landscapes and temples','Ubud|Tanah Lot|Kuta Beach','1537996194471-e657df975ab4'],
 ['Dubai','United Arab Emirates','Middle East',749,'Skyscrapers and desert adventures','Burj Khalifa|Dubai Mall|Desert Safari','1512453979798-5ea266f8880c'],
 ['Interlaken','Switzerland','Europe',1299,'Alpine lakes and mountain excursions','Lake Thun|Lake Brienz|Jungfrau','1501785888041-af3ef285b470'],
 ['Maldives','Maldives','Asia',1099,'Island scenery and ocean retreats','Male|Coral Reefs|Island Hopping','1514282401047-d79a71a590e8'],
 ['Istanbul','Türkiye','Middle East',549,'Historic architecture and bazaars','Hagia Sophia|Grand Bazaar|Bosphorus','1524231757912-21f4fe3a7200'],
 ['Tokyo','Japan','Asia',999,'City lights, temples and food','Tokyo Tower|Shibuya|Sensoji','1540959733332-eab4deabeeaf'],
 ['Cape Town','South Africa','Africa',799,'Coastlines and mountain views','Table Mountain|Boulders Beach','1580060839134-75a5edca2e99'],
 ['Rome','Italy','Europe',799,'Ancient streets and Italian cuisine','Colosseum|Trevi Fountain','1552832230-c0197dd311b5'],
 ['London','United Kingdom','Europe',849,'Museums, parks and city landmarks','Big Ben|Tower Bridge','1513635269975-59663e0ac1ad'],
 ['Cairo','Egypt','Africa',449,'Ancient heritage and Nile views','Giza Pyramids|Egyptian Museum','1539650116574-75c0c6d73f6e'],
 ['Bangkok','Thailand','Asia',599,'Temples, markets and city life','Grand Palace|Wat Arun',''],
 ['New York','United States','Americas',1399,'Iconic skyline and urban culture','Central Park|Times Square',''],
 ['Sydney','Australia','Oceania',1499,'Harbour views and coastal adventures','Opera House|Bondi Beach',''],
 ['Barcelona','Spain','Europe',799,'Art, architecture and Mediterranean coast','Sagrada Familia|Park Güell','']
];
async function main(){
const address=email(process.env.ADMIN_EMAIL); const password=process.env.ADMIN_PASSWORD||'';
if(password.length<12 || password.startsWith('CHANGE_ME') || Buffer.byteLength(password)>72)throw Error('Set ADMIN_PASSWORD (12–72 bytes) in .env.');
const hash=await bcrypt.hash(password,12);
db.transaction(()=>{
const existing=db.get('SELECT * FROM users WHERE email=?',address);
if(existing && existing.role!=='admin')throw Error('Admin email already belongs to a customer.');
if(!existing)db.insert('users',{name:'ExploreVista Admin',email:address,passwordHash:hash,role:'admin'});
for(const [name,country,region,price,description,attractions,photo] of entries){
const key=slug(name+'-'+country);
const d=db.get('SELECT * FROM destinations WHERE slug=?',key)||db.insert('destinations',{slug:key,name,country,region,description,attractions:attractions.split('|'),image:'/images/destinations/'+detailData[name].slug+'.svg'});
for(const [type,label,cents,capacity] of [['tour','Highlights',price*100,25],['flight','Round-trip Flight',Math.round(price*.55)*100,60],['hotel','Comfort Stay',Math.max(35,Math.round(price/6))*100,20],['car','City Rental',Math.max(25,Math.round(price*.065))*100,15]]){
const seedKey=key+'-'+type;
const meta=detailData[name][type], image='/images/'+type+'/'+detailData[name].slug+'.svg';
const serviceName={tour:name+' '+meta.style,flight:meta.airline+' · '+meta.origin+' to '+name,hotel:name+' Vista Hotel',car:meta.model+' · '+name}[type];
const description={tour:'Guided itinerary: '+attractions.split('|').join(', ')+'.',flight:'Sample round-trip ticket · '+meta.baggage,hotel:meta.hotelClass+' · '+meta.amenities,car:meta.model+' · '+meta.transmission+' · '+meta.seats}[type];
if(!db.get('SELECT id FROM services WHERE seedKey=?',seedKey))db.insert('services',{seedKey,destination:d.id,type,name:serviceName,description,priceCents:cents,capacity,duration:type==='tour'?meta.duration:5,image,details:meta});
}}
require('./lib/flight-routes').installFlights(db);
if(!db.get('SELECT id FROM coupons WHERE code=?','EXPLORE10'))db.insert('coupons',{code:'EXPLORE10',percent:10});
}); console.log('Seed complete: 30 destinations, expanded flight routes and other services, admin and coupon. Existing records preserved.');
} main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>db.db.close());
