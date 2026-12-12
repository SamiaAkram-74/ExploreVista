// Pure business logic: no database or browser dependency. Money is stored in cents.
const DAY = 86400000;
const OPTIONS = {
  tour: { standard: 100, premium: 140, luxury: 200 },
  flight: { economy: 100, premium: 150, business: 240, first: 350 },
  hotel: { standard: 100, deluxe: 150, suite: 220 },
  car: { economy: 100, sedan: 130, suv: 170, luxury: 250 }
};
const UNITS = { tour: 'person', flight: 'person', hotel: 'room/night', car: 'car/day' };
function invalid(message) { const error = new Error(message); error.status = 400; throw error; }
function dateValue(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid('Use YYYY-MM-DD dates.');
  const ms = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== value) invalid('Invalid calendar date.');
  return ms;
}
function dateString(ms) { return new Date(ms).toISOString().slice(0, 10); }
function todayUTC() { return new Date().toISOString().slice(0, 10); }
function dates(start, end, today = todayUTC()) {
  const from = dateValue(start), to = dateValue(end), now = dateValue(today);
  const days = (to - from) / DAY;
  if (from < now || from > now + 365 * DAY) invalid('Choose a start date within the next 365 days.');
  if (days < 1 || days > 30) invalid('A booking must be 1 to 30 days.');
  return { start, end, days, from, to };
}
// Explicit demo rates: seeded listings use a weekend surcharge, never live fares.
function ratePercent(service, day) {
  const d=new Date(dateValue(day)).getUTCDay();
  return service.seedKey && (d===5||d===6||d===0) ? (service.type==='flight'?120:110) : 100;
}
function quote(service, input, percent = 0, today = todayUTC()) {
  const type = service.type;
  const multipliers = OPTIONS[type];
  if (!multipliers) invalid('Unknown travel service.');
  const start = input.start;
  const tripType = type==='flight' ? (input.tripType || 'round') : null;
  if(type==='flight'&&!['round','one'].includes(tripType)) invalid('Invalid trip type.');
  const oneWay=tripType==='one';
  const end = oneWay ? dateString(dateValue(start)+DAY) : type === 'tour' ? dateString(dateValue(start) + service.duration * DAY) : input.end;
  const range = dates(start, end, today);
  const travellers = Number(input.travellers);
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 20) invalid('Choose 1 to 20 travellers.');
  const units = ['hotel', 'car'].includes(type) ? Number(input.units) : travellers;
  if (!Number.isInteger(units) || units < 1 || units > 20) invalid('Choose 1 to 20 units.');
  // Illustrative occupancy rules.
  if (type === 'hotel' && travellers > units * 2) invalid('Choose at least one hotel room per two travellers.');
  if (type === 'car' && travellers > units * 4) invalid('Choose at least one car per four travellers.');
  const fixedCar=type==='car'&&service.details?.model;
  const option = input.option || (fixedCar?'sedan':Object.keys(multipliers)[0]);
  if(fixedCar&&option!=='sedan')invalid('This listing is a sedan.');
  if (!Object.prototype.hasOwnProperty.call(multipliers, option)) invalid('Invalid service option.');
  if (!Number.isInteger(service.priceCents) || service.priceCents < 100) invalid('Invalid service price.');
  const quantity = ['hotel', 'car'].includes(type) ? units * range.days : units;
  const rateDays = ['hotel','car'].includes(type) ? Array.from({length:range.days},(_,i)=>dateString(range.from+i*DAY)) : type==='flight'?(oneWay?[start]:[start,end]):[start];
  const rateTotal=rateDays.reduce((sum,day)=>sum+ratePercent(service,day),0);
  const averageRate=rateTotal/rateDays.length;
  const subtotalCents = Math.round(service.priceCents * quantity * (fixedCar?100:multipliers[option]) * averageRate * (oneWay?0.55:1) / 10000);
  const discountCents = Math.round(subtotalCents * percent / 100);
  const taxCents = Math.round((subtotalCents - discountCents) * 0.05);
  const totalCents = subtotalCents - discountCents + taxCents;
  // Flight seats are reserved on departure and return days; other services reserve each occupied day.
  const reservedDates = type === 'flight' ? (oneWay?[start]:[start,end]) : Array.from({ length: range.days }, (_, i) => dateString(range.from + i * DAY));
  return { start, end, tripType, days: range.days, travellers, units, option, quantity, reservedDates, basePriceCents: service.priceCents, ratePercent: averageRate, subtotalCents, discountCents, taxCents, totalCents };
}
function available(service, reservedDates) {
  const reserved = service.reserved || {};
  const remaining = reservedDates.map(day => service.capacity - Number(reserved instanceof Map ? reserved.get(day) || 0 : reserved[day] || 0));
  return Math.max(0, Math.min(service.capacity, ...remaining));
}
module.exports = { OPTIONS, UNITS, dates, quote, available, todayUTC, dateString, dateValue, DAY, ratePercent };
