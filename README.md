# Real photograph update

Run `npm install`, `npm run setup`, then `npm start`. The original local images are bundled; `npm run photos` is optional. Internet is required for the photo import. The importer requests freely licensed raster images from Wikimedia Commons, using Wikipedia lead images or selected Commons files. Downloads are not bundled because network access was unavailable during packaging. Failed downloads retain the existing SVG placeholders. Photos are cached locally, and `public/images/photos/credits.json` records authors, licenses and source pages. Review source pages for accuracy, photographic origin and required attribution; sample airline and hotel images are illustrative, not actual inventory. Tours may reuse the corresponding destination image, cars reuse images of the same model, hotels and aircraft use category images. Run `npm run photos` again to retry missing files. Existing accounts and bookings are not deleted. If updating an existing installation, stop the server and back up the database before copying the new files.

# ExploreVista — Full-stack travel and tourism booking system

## Run on Windows

Use Node.js **22.13 or newer** (Node 22 LTS or newer supported LTS recommended). Run `node -v` to check. The database uses the built-in `node:sqlite` module: no MongoDB, PostgreSQL, database driver compilation or database service is needed. DB Browser for SQLite is optional and can inspect the database.

Extract the ZIP into a fresh folder, open that folder in VS Code, and run these commands in its terminal (the directory containing package.json):

```powershell
npm install
npm run setup
npm start
```

Open http://localhost:3000. Do not use Live Server. `npm run setup` creates a private `.env` file with a random JWT secret and admin password if it does not exist, initializes the database and seeds 30 destinations, an expanded flight catalogue and the original non-flight service listings and the EXPLORE10 coupon. The administrator email and password are shown in the terminal on first setup and stored in `.env`. Use them to sign in and open the Admin dashboard. Do not publish this file. Running setup again preserves existing data and credentials. To manually configure credentials, copy `.env.example` to `.env`, replace the secret with at least 32 random characters and choose a strong admin password (12–72 UTF-8 bytes), then run `npm run seed` and `npm start`. Seed does not reset an existing admin password.

The database is automatically created at `database/explorevista.db`. Open it in DB Browser for SQLite via Open Database, then Database Structure, Browse Data or Execute SQL. Stop the Node server before editing or copying the database. The WAL and SHM files are SQLite transaction sidecars; do not delete them while running. The ZIP does not include personal data or credentials. Internet is needed for npm install. All bundled images and database operations work locally. The 150 new SVG assets are original stylized illustrations, not photographs of actual properties, vehicles, airlines or places.

## Version 2 — distinct travel modules

- Tours: destination, departure date, travellers, tour-style filter, fixed duration and sample daily itinerary. Price per person.
- Flights: departure and arrival cities, dates, passengers, airline filter, sample airline name and departure time, baggage and cabin class. Round-trip base price per passenger. Routes are seeded fictional inventory, not actual schedules; a fixed route origin is enforced on the server.
- Hotels: destination, check-in/out, guests, rooms, property-type filter, named sample hotels, facilities and occupancy. Price per room per night; standard, deluxe and suite are pooled sample inventory.
- Cars: pickup destination, pickup/drop-off dates, passengers, vehicles, model filter, vehicle model, automatic transmission and four-passenger occupancy. Seeded sedans have a fixed advertised daily price.
- Admin: edit service image path and metadata JSON, plus all prior catalogue management. Both local paths and HTTPS image URLs are supported. Each of the four service categories has 30 separate local SVG files, plus 30 destination SVGs. Use `/images/hotel/paris.svg`, for example. Replace these with your own licensed JPG/PNG images and update paths through Admin if you prefer photographs.
- The `services` table gains `image` and `details` columns. The details JSON object holds category-specific attributes. The database initializer adds missing columns for older files; however, seeding preserves existing rows. Use a fresh folder and database to see the new sample inventory immediately. Keep your older database backed up separately.
- All flight names, timetables, hotels, vehicle availability, tours and payments are demonstrations. No real ticket or hotel is reserved. Tours, hotels and cars retain their original seeded listings. Flights offer two sample airlines per supported route; admin can create more.

## Project objectives and technologies

A full-stack university demonstration of browsing a travel catalogue, creating reservations, managing accounts and administering inventory. HTML5 provides semantic structure and forms; CSS3 Grid, Flexbox, media queries and variables provide responsive design and dark mode; JavaScript uses DOM events and Fetch API to consume REST endpoints. Node.js runs the server; Express handles routing, JSON requests, middleware and static files; SQLite stores durable relational data via Node's built-in DatabaseSync API. SQL provides CRUD, JOIN, aggregation, constraints and transactions. bcryptjs hashes passwords with salt (cost 12); JWT signed sessions use HttpOnly SameSite cookies; Helmet sets security headers; rate limiting and server-side validation reduce abuse. dotenv reads private configuration. Node's test runner checks pricing and database operations. Local Storage holds only the theme preference.

## Modules

Home/navigation, destination catalogue, tours, flights, hotels, car rentals, registration/login/logout, profile name editing, customer dashboard, booking and cancellation, demo checkout and receipts, wishlist, reviews, custom trip requests, contact and FAQ, and admin dashboard. Admin can add/update/archive/restore catalogue records and services, manage coupons, cancel bookings, inspect users, resolve inquiries, update trip request status and view statistics. No live provider or payment gateway is connected.

## Architecture and files

Browser (public/index.html, style.css, app.js, api.js) -> HTTP JSON requests -> Express (server.js, routes/) -> authentication middleware / pricing and validation helpers -> SQL data access (config/db.js) -> SQLite file. The admin UI is public/admin.html and admin.js; access to admin data is protected on the server. This compact architecture groups service types and route controllers instead of having a separate model/controller for each category.

| File | Purpose |
|---|---|
| package.json | npm scripts, dependencies and Node requirement |
| setup.js | Generate local configuration and invoke seed |
| seed.js | Idempotent sample data and admin creation |
| server.js | Express application and HTTP security |
| config/db.js | SQLite connection, parameterized queries, transactions and API mapping |
| database/schema.sql | Create ten tables and indexes |
| database/queries.sql | SQL examples for DB Browser and viva |
| routes/auth.js | Registration, login, session, profile |
| routes/catalog.js | Catalogue, availability and public reviews |
| routes/bookings.js | Quotes, transactions, cancellations and receipts |
| routes/account.js | Wishlist, reviews, inquiries and custom requests |
| routes/admin.js | Administrator management and statistics |
| middleware/auth.js | JWT verification and roles |
| lib/http.js | Input validation and error helpers |
| lib/pricing.js | Dates, pricing and inventory calculations |
| public/api.js | Shared API client and UI helpers |
| public/app.js | Customer interface and booking workflow |
| public/admin.js | Admin interface |
| public/images/scenery.svg | Local fallback artwork |
| tests/ | Automated tests |

## Database structure

The ten tables are users, destinations, services, bookings, payments, reviews, wishlists, messages, coupons and trip_requests. Text UUIDs identify records. services.destination references destinations.id; bookings.user, destination and service reference their respective tables. payments.booking_id is both PK and FK: one payment record per booking. reviews and wishlists have unique user/destination combinations. trip_requests references users. Messages can be submitted by visitors. Foreign keys are enabled on every app connection. Integer cents avoid fractional currency storage. Attractions and reserved date arrays are stored as JSON text; this is a pragmatic simplification, not a fully normalized design. The service inventory is calculated from confirmed bookings for overlapping dates. No separate database service runs on port 27017 or 5432.

## REST API overview

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login, /api/auth/logout | Account/session operations |
| GET | /api/auth/me | Current account |
| PATCH | /api/auth/profile | Edit name |
| GET | /api/destinations, /api/destinations/:id | Browse locations |
| GET | /api/services, /api/services/:id | Browse services and availability |
| GET | /api/reviews/:destinationId | Reviews |
| POST | /api/bookings/quote | Server-calculated price |
| POST | /api/bookings | Create reservation and demo payment |
| GET | /api/bookings/my | Own bookings |
| PATCH | /api/bookings/:id/cancel | Cancel |
| GET | /api/bookings/:id/receipt | Download text receipt |
| GET/PUT/DELETE | /api/account/wishlist (ID for writes) | Saved destinations |
| PUT/DELETE | /api/account/reviews/:id | Own reviews |
| POST | /api/account/contact | Inquiry |
| GET/POST | /api/account/trips | Custom requests |
| GET | /api/admin/stats, /api/admin/users, /api/admin/bookings | Admin overview |
| GET/POST/PUT/DELETE | /api/admin/destinations, /api/admin/services, /api/admin/coupons (ID for update/delete) | Catalogue CRUD (delete archives) |
| GET/PATCH | /api/admin/messages, /api/admin/trips (ID for patch) | Support management |
| PATCH | /api/admin/bookings/:id/cancel | Admin cancellation |

## Booking and pricing

The browser sends service ID, dates, quantities, option and coupon to the quote endpoint. The server reads current prices from SQLite, validates dates and occupancy, and computes price in cents. Tours/flights charge by travellers; hotels by rooms times nights; cars by vehicles times days. Options multiply the base rate. EXPLORE10 subtracts 10%, then a fictional 5% service tax is added. Example: $300 tour × 2 standard travellers = $600; discount $60; tax $27; total $567. The client submits expectedTotalCents and accepts demo terms. The server recalculates inside BEGIN IMMEDIATE and verifies availability; the booking and payment insert either both commit or roll back. Cancellation changes booking/payment state atomically and releases availability because cancelled bookings are excluded. Real refunds are not processed.

## Testing and demonstration

Run `npm test`. Seven pricing tests, two SQLite tests and one asset catalogue test cover schema, foreign keys, unique email, rollback, booking/payment persistence and cancellation inventory release. JavaScript syntax and these tests were checked in the creation environment. Full HTTP and browser integration were not run because npm packages were unavailable there. On your computer test setup, register a fictional user, search a destination, quote a hotel for two guests, use coupon, confirm payment, download receipt, check database, cancel, sign out, sign in as admin, add/edit/archive a destination and inspect stats. Test invalid dates, duplicate email, incorrect password, unauthorized admin access, unavailable stock, wrong coupon and another user's booking ID. Verify records persist after restarting the server.

## Viva questions and answers

1. **What is full-stack?** Frontend, backend and persistent data storage working together.
2. **Why Node.js?** JavaScript can execute on the server and handle HTTP requests.
3. **Why Express?** It provides routing, middleware and response handling.
4. **Why SQLite?** A real relational database in a local file, without a database server.
5. **Is DB Browser the database engine?** No, it is a graphical inspection and editing tool.
6. **What is SQL?** Structured Query Language, used to define and query relational data.
7. **Primary key?** A unique identifier for a row.
8. **Foreign key?** A reference to another table's key, enforced here by SQLite.
9. **What is a JOIN?** Combining matching records across tables; see queries.sql.
10. **What is CRUD?** Create, Read, Update and Delete (here catalogue deletion archives records).
11. **What is a transaction?** A group of changes that commit or roll back together.
12. **What is ACID?** Atomicity, consistency, isolation and durability.
13. **Why BEGIN IMMEDIATE?** It acquires the write reservation before checking and inserting a booking, preventing competing writes from overselling.
14. **Why use indexes?** To speed up common queries, at a cost in storage and write work.
15. **What is normalization?** Organizing data to reduce redundancy and update anomalies. JSON arrays and booking snapshots are deliberate simplifications.
16. **What is a REST API?** Resource-oriented HTTP endpoints using standard methods and JSON.
17. **GET vs POST?** GET retrieves; POST creates or submits data.
18. **PUT vs PATCH?** PUT updates/replaces a resource; PATCH changes selected attributes.
19. **HTTP 401 vs 403?** Missing/invalid authentication vs insufficient authorization.
20. **What is middleware?** A function that processes a request before the final handler.
21. **How does login work?** The server finds the email, verifies bcrypt hash, signs a JWT and sets an HttpOnly cookie.
22. **What is hashing?** A one-way transformation; bcrypt is salted and deliberately slow.
23. **What is JWT?** A signed token containing claims; here it identifies the session user and expires after eight hours.
24. **Why HttpOnly?** Browser JavaScript cannot directly read the cookie.
25. **What is authorization?** Checking a user's permissions after authentication.
26. **How prevent SQL injection?** Prepared statements bind data values separately from SQL text; dynamic identifiers are fixed by application code.
27. **Why server-side validation?** Clients can be modified and cannot be trusted.
28. **Why calculate on backend?** To prevent manipulation of prices, discounts or inventory.
29. **What is DOM?** A browser representation of the document that JavaScript can modify.
30. **What is Fetch API?** Browser API for HTTP requests.
31. **What is async/await?** Syntax for waiting on Promise results without blocking asynchronous execution.
32. **Is SQLite synchronous here?** Yes, DatabaseSync is synchronous; suitable for a small local demo, not heavy concurrent workloads.
33. **What are CSS Grid and Flexbox?** Two-dimensional and one-dimensional layout tools respectively.
34. **What is responsive design?** Adapting layout to different screen sizes.
35. **How does dark mode persist?** Theme preference is saved in Local Storage and applied via a CSS class.
36. **Why not store bookings in Local Storage?** It is client-controlled and not shared securely across users.
37. **How is availability calculated?** Sum units in confirmed bookings on each requested day; use minimum remaining capacity.
38. **How does cancellation work?** It updates both booking and payment in one transaction and excludes cancelled bookings from reserved inventory.
39. **What is a seed script?** It populates initial records, here without overwriting existing records.
40. **Are flights and payments real?** No. Inventory, prices and payments are fictional demonstrations.
41. **How to add a new destination?** Admin dashboard creates a destination and then associated service records.
42. **What is an ERD?** A diagram showing entities and relationships. Users and services each have one-to-many bookings; bookings have one payment; wishlists link users and destinations many-to-many.
43. **What is an environment variable?** Configuration outside source code, such as JWT secret and admin password.
44. **Why .gitignore?** Prevent committing dependencies, secrets and personal database files.
45. **What would you improve?** Live inventory, real payment gateway, verified reviews, HTTPS deployment, richer normalization and comprehensive integration tests.

## Limitations

Illustrative images and inventory, no real airline/hotel availability or financial transactions; simple demo admin access and profile name editing, no password reset or email delivery; local single-server SQLite architecture; full browser/API verification is pending. Do not deploy with real customer data without further security work.

## Version 2.1: date-aware search and real-photo workflow
- Date and quantity changes refresh results automatically. Search cards show the selected dates, duration, remaining inventory and estimated total including 5% demo tax before coupon, at the default option. Hotels/cars automatically increase units to meet occupancy when searching.
- Seeded listings apply a transparent Friday–Sunday demo surcharge: 10% tours/hotels/cars, 20% flights. Tour rate depends on departure; hotel/car rates average occupied days; round-trip flight rates average both travel dates. Admin-created listings retain flat rates. Checkout uses the identical server-side pricing function and revalidates capacity and total. Previously confirmed bookings retain their saved prices.
- Flight schedules remain recurring simulated listings (not actual scheduled airline inventory). Availability comes from confirmed SQLite bookings; unbooked dates may legitimately show identical capacity. No real provider or payment gateway.
- Available-only checkbox hides listings with insufficient capacity; sorting uses estimated trip totals. Maximum price remains a base-price filter.
- Local photo import: see PHOTO_GUIDE.md. No real photos were obtainable during packaging; the original local SVG illustrations remain visible until photos are added. `npm run photos:local` works without internet once licensed photos are placed in the folders. Optional network importer remains available.
- Run `npm test` for regression tests. Full browser/API integration requires npm dependencies and must be checked on the presentation machine.

## Version 2.2 — Flight search
Run `npm run setup` after upgrading to populate the expanded flight catalogue. Choose From, To, trip type, dates, passengers and cabin. Results refresh automatically. The original flight records are archived, not deleted, and existing bookings remain stored. Route combinations are illustrative, not verified real schedules. Faisalabad is a departure option only in the current destination catalogue. One-way fares use 55% of the base round-trip fare before cabin/weekday adjustments; one-way inventory reserves only the departure date. The stored end date for a one-way booking is an internal next-day exclusive boundary (not a return ticket); the UI and receipt label it one-way. Round trips use demo itinerary inventory rather than live directional airline inventory. Original local illustrations and other booking modules are retained.
