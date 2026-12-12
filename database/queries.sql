-- Open database/explorevista.db in DB Browser for SQLite.
SELECT id,name,email,role FROM users;
SELECT * FROM destinations;
SELECT d.name,s.type,s.priceCents/100.0 AS price_usd FROM services s JOIN destinations d ON d.id=s.destination;
SELECT u.name,b.reference,b.status,b.totalCents/100.0 AS total_usd,p.status AS payment_status FROM bookings b JOIN users u ON u.id=b.user JOIN payments p ON p.booking_id=b.id;
SELECT type,COUNT(*) AS bookings,SUM(totalCents)/100.0 AS total_usd FROM bookings WHERE status='Confirmed' GROUP BY type;
SELECT d.name,AVG(r.rating) AS average_rating FROM reviews r JOIN destinations d ON d.id=r.destination GROUP BY d.id;
