// Shared browser API client. JWT remains in the HttpOnly session cookie.
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = cents => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents / 100);
const formData = form => Object.fromEntries(new FormData(form));
const safeImage = value => { if(typeof value==='string' && /^\/images\/[a-zA-Z0-9/_-]+\.(svg|jpg|jpeg|png|webp)$/.test(value))return value; try { const url = new URL(value); return url.protocol === 'https:' ? url.href : '/images/scenery.svg'; } catch { return '/images/scenery.svg'; } };
const serviceLabels = {tour:'Tours',flight:'Flights',hotel:'Hotels',car:'Car rentals'};
async function api(path, method = 'GET', body) {
  const options = { method, credentials:'same-origin' };
  if (method !== 'GET') { options.headers = {'Content-Type':'application/json'}; options.body = JSON.stringify(body ?? {}); }
  const response = await fetch('/api' + path, options);
  const data = await response.json().catch(() => ({error:'Unexpected server response.'}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'Request failed.'), {status:response.status});
  return data;
}
let toastTimer;
function notify(message, error=false) {
  const el = $('toast'); const dialog = document.querySelector('dialog[open]'); (dialog || document.body).appendChild(el); el.textContent = message; el.className = error ? 'show error' : 'show';
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.className='',4000);
}
function showError(err) { notify(err.message || String(err), true); }
function dateString(date) { return date.toISOString().slice(0,10); }
function addDays(date, days) { return dateString(new Date(Date.parse(date+'T00:00:00Z')+days*86400000)); }
function initializeTheme() {
  document.body.classList.toggle('dark', localStorage.getItem('ev_theme')==='dark');
  $('theme').textContent=document.body.classList.contains('dark')?'☀':'☾';
  $('theme').addEventListener('click',()=>{const dark=document.body.classList.toggle('dark');localStorage.setItem('ev_theme',dark?'dark':'light');$('theme').textContent=dark?'☀':'☾';});
}
// Images use a local fallback if external photography cannot load.
document.addEventListener('error',event=>{if(event.target instanceof HTMLImageElement && !event.target.dataset.fallback){event.target.dataset.fallback='true';event.target.src='/images/scenery.svg';}},true);
