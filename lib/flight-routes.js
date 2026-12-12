// Illustrative routes only; no live airline inventory. Destination names match the catalogue.
const routes = {
 Islamabad:['Karachi','Lahore','Skardu','Gilgit','Dubai','Istanbul','London'],
 Lahore:['Islamabad','Karachi','Skardu','Dubai','Istanbul','London','Bangkok'],
 Karachi:['Islamabad','Lahore','Multan','Peshawar','Quetta','Gwadar','Dubai','Istanbul','London','Bangkok'],
 Faisalabad:['Karachi','Dubai'],
 Multan:['Karachi','Dubai'], Peshawar:['Karachi','Dubai'], Quetta:['Karachi','Islamabad','Dubai'],
 Skardu:['Islamabad','Lahore'], Gilgit:['Islamabad'], Gwadar:['Karachi'],
 Dubai:['Islamabad','Lahore','Karachi','Multan','Peshawar','Paris','London','Rome','Cairo','Bangkok','Tokyo','Maldives','Bali','Cape Town','New York','Sydney','Barcelona','Istanbul'],
 Istanbul:['Islamabad','Lahore','Karachi','London','Paris','Rome','Barcelona','Cairo','Dubai','New York'],
 London:['Islamabad','Lahore','Karachi','Dubai','Paris','New York','Istanbul','Rome','Barcelona'],
 Paris:['London','Dubai','Rome','Barcelona','New York','Istanbul'],
 Bangkok:['Dubai','Karachi','Tokyo','Bali'], Tokyo:['Bangkok','Dubai','Sydney'],
 Rome:['London','Paris','Dubai','Istanbul'], Cairo:['Dubai','Istanbul'],
 'New York':['London','Paris','Dubai','Istanbul'], Sydney:['Dubai','Tokyo'],
 Bali:['Dubai','Bangkok'], Maldives:['Dubai'], 'Cape Town':['Dubai'], Barcelona:['Dubai','London','Paris','Istanbul']
};
const airlines=['Vista Air','Horizon Airways','Skyline Air'];
function installFlights(db){
 const destinations=db.all('SELECT * FROM destinations'); const byName=new Map(destinations.map(d=>[d.name,d]));
 // Disable obsolete seeded flights, retaining their records and existing bookings.
 db.run("UPDATE services SET active=0 WHERE type='flight' AND seedKey LIKE '%-flight' AND seedKey NOT LIKE 'route-%'");
 let count=0;
 for(const [origin,arrivals] of Object.entries(routes))for(const arrival of arrivals){
  const d=byName.get(arrival);if(!d||origin===arrival)continue;
  const old=db.get("SELECT * FROM services WHERE destination=? AND type='flight' AND seedKey LIKE '%-flight' AND seedKey NOT LIKE 'route-%' LIMIT 1",d.id);
  const base=old?.priceCents||30000;
  for(let i=0;i<2;i++){
   const airline=airlines[(origin.length+arrival.length+i)%airlines.length];
   const seedKey='route-'+origin.toLowerCase().replaceAll(' ','-')+'-'+d.slug+'-'+i;
   if(db.get('SELECT id FROM services WHERE seedKey=?',seedKey))continue;
   db.insert('services',{seedKey,destination:d.id,type:'flight',name:airline+' · '+origin+' to '+arrival,description:'Simulated flight itinerary · 20 kg sample allowance',priceCents:Math.round(base*(1+i*.12)),capacity:60-i*15,duration:1,image:old?.image||d.image,details:{origin,airline,schedule:i?'16:45':'08:30',baggage:'20 kg sample allowance'}});count++;
  }
 }return count;
}
module.exports={routes,installFlights};
