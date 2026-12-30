# Restaurant Management Architecture

### TL;DR

A lightweight restaurant operations app lets guests browse a menu, request reservations, and place table orders without accounts, while staff manage floor operations and admins manage menu content and staff access. The system uses a Next.js client, a single-file Express API, MongoDB via the official driver, and Better Auth for staff sessions. No online payment is included; marking an order paid is an operational status change.

---

## Goals

### Business Goals

* Give restaurant staff one place to manage tables, orders, reservations, and bills.
* Enable guests to submit reservations and table orders without creating accounts.
* Restrict administrative capabilities, including menu edits and staff creation, to admins.
* Keep the implementation aligned with the specified compact JavaScript-only stack and single-file API structure.

### User Goals

* Guests can view available menu items, request a reservation, and send an order for a table.
* Staff can see and update floor operations from a signed-in dashboard.
* Admins can maintain menu items and create staff accounts.
* Staff can mark served orders as paid without processing an online payment.

### Non-Goals

* Inventory, kitchen printers, delivery, card payments, tax rules, split bills, or customer accounts.
* TypeScript, Mongoose, or MVC-style `routes/`, `controllers/`, `models/`, or `services/` folders.
* Express-hosted `/login` or `/register` routes.

---

## User Stories

* As a guest, I want to browse available menu items, so that I can decide what to order.
* As a guest, I want to submit my name, phone, party size, and requested time, so that the restaurant can record a reservation request.
* As a guest, I want to select a table number and menu items, so that I can send an order without creating an account.
* As staff, I want to manage tables, orders, reservations, and bills, so that I can run the floor from one dashboard.
* As staff, I want to move an order through its operational statuses and mark it paid, so that the bill and table state stay current.
* As an admin, I want to edit menu items and create staff accounts, so that restaurant configuration and access are maintained securely.

---

## Functional Requirements

* Customer menu and ordering (Priority: High)
  * Public menu: `GET /api/menu?available=true` returns available items for `/`, grouped by category.
  * Public order submission: guests choose a free table and menu items on `/order`. The API validates the table and requested items, snapshots item names and prices into order lines, calculates totals, creates an `open` order, and marks the table occupied.
  * Public reservation submission: `/reserve` collects name, phone, party size, and time; submission creates a `booked` reservation.
* Staff operations (Priority: High)
  * Dashboard: signed-in staff can view open orders, free tables, and today's reservations.
  * Tables: staff can read full table records and update table status; admins can create tables.
  * Orders: staff can list orders and change status among `open`, `preparing`, `served`, `paid`, and `cancelled`.
  * Reservations: staff can list, book, seat, or cancel reservations. Seating sets the assigned table to `occupied`; cancellation frees a table that remains `reserved`.
  * Bills: staff can see served orders and mark them paid. Paying sets `paidAt` and frees the associated table. Paid and cancelled orders cannot change status again.
* Administration and identity (Priority: High)
  * Better Auth owns user and session records in the same MongoDB database. Application authorization reads `user.role`, with values `admin` or `staff`.
  * Admin-only menu management: list, create, and edit menu items.
  * Admin-only staff management: list staff and create a Better Auth user with `role: "staff"`.
  * There is no public sign-up. Staff and admins sign in at the Next.js `/login` page. Express does not implement `/login` or `/register`.
* Client experience (Priority: High)
  * Next.js App Router provides public customer pages and a signed-in dashboard.
  * Dashboard navigation uses a daisyUI drawer with dashboard, menu, tables, orders, reservations, bills, and staff entries.
  * Server components load simple reads; client components own forms.
  * Express calls use `fetch` with `credentials: "include"`.
  * Every screen has loading, empty, and error states.
* API and persistence (Priority: High)
  * All API handlers live in `server/index.js`, grouped with comments for `db`, `menu`, `tables`, `orders`, `reservations`, and `staff`.
  * Use Node.js, Express, `MongoClient`, and `ObjectId`; do not add an ODM or schema library.
  * Validate required fields in handlers before writes. Return JSON; errors use `{ error: "message" }` and an appropriate HTTP status.
  * Configure CORS to allow the Next.js origin with credentials.
  * Read environment variables `PORT`, `MONGODB_URI`, and `CLIENT_ORIGIN`.

### API surface

| Method | Path | Access | Behavior |
| --- | --- | --- | --- |
| GET | `/api/menu` | Guest | Query `available=true` for the public menu |
| POST | `/api/menu` | Admin | Create menu item |
| PATCH | `/api/menu/:id` | Admin | Update menu item |
| GET | `/api/tables` | Guest/staff | Guests may read table names for ordering; staff receive full rows |
| POST | `/api/tables` | Admin | Create table |
| PATCH | `/api/tables/:id` | Staff | Update table |
| GET | `/api/orders` | Staff | List orders |
| POST | `/api/orders` | Guest or staff | Create an order |
| PATCH | `/api/orders/:id` | Staff | Change order status using `{ status }` |
| GET | `/api/reservations` | Staff | List reservations |
| POST | `/api/reservations` | Guest or staff | Create reservation |
| PATCH | `/api/reservations/:id` | Staff | Update reservation |
| GET | `/api/staff` | Admin | List staff |
| POST | `/api/staff` | Admin | Create a Better Auth user with staff role |

### Data model

| Collection | Fields and rules |
| --- | --- |
| `menuItems` | `name`, `description`, `price`, `category`, `available` |
| `tables` | `name`, `seats`, `status`; status is `free`, `occupied`, or `reserved` |
| `orders` | `tableId`, `items`, `status`, `subtotal`, `total`, `paidAt`, `createdAt` |
| `reservations` | `name`, `phone`, `partySize`, `tableId`, `at`, `status`; status is `booked`, `seated`, or `cancelled` |
| Better Auth `user` and `session` | Owned by Better Auth; application code reads `user.role` (`admin` or `staff`) |

Each order item is `{ menuItemId, name, qty, price }`. The copied name and price preserve the order's bill if a menu item changes later. `subtotal` is the sum of `qty * price`; `total` equals `subtotal` for now. Prices are decimal numbers with two fraction digits, stored as numbers (for example, `12.5`). No tax or service charge is calculated.

---

## User Experience

**Entry Point & First-Time User Experience**

* Guests enter through `/` and do not need a session or account.
* Staff and admins sign in at `/login` with email and password. Public sign-up is not available; admins create staff accounts from the dashboard.
* After authentication, dashboard access is limited to signed-in users. Menu and staff management are visible only to admins.

**Core Experience**

* Guest menu journey
  * Open `/`.
  * See menu items grouped by category, limited to records with `available: true`.
* Guest reservation journey
  * Open `/reserve`.
  * Enter name, phone, party size, and requested time.
  * Submit to create a reservation with status `booked`.
* Guest order journey
  * Open `/order`, choose a free table number, and add menu items.
  * Submit the order. The API validates the table and items, writes an `open` order with copied item names and prices, and marks the table `occupied`.
* Staff floor journey
  * Sign in and use the dashboard drawer to navigate to dashboard, menu, tables, orders, reservations, bills, or staff, subject to role permissions.
  * Review open orders, free tables, and today's reservations on `/dashboard`.
  * Move orders through `preparing` and `served` as work progresses.
  * On the bills screen, mark a served order `paid`; the system records `paidAt` and frees its table.
  * Book, seat, or cancel reservations. Seating marks the assigned table occupied; cancellation frees a table if it is still reserved.
* Admin journey
  * Use `/dashboard/menu` to list, create, and edit menu items.
  * Use `/dashboard/staff` to list staff and create staff accounts.

**Advanced Features & Edge Cases**

* A paid or cancelled order cannot transition to another status.
* Menu item name and price are copied to order lines at order creation, so menu edits do not change existing orders.
* The public table read exposes only the names needed by the order form; staff receive full table rows.
* Each screen must support loading, empty, and error states.
* The supplied example order handler validates allowed status values and sets `paidAt` for paid orders. Production behavior must also enforce the stated table-freeing rule and terminal status rule.
* Reservation table assignment mechanics and conflict handling are not fully specified; resolve before implementation.

**UI/UX Highlights**

* Use a responsive Next.js App Router experience with Tailwind CSS and daisyUI.
* Use a daisyUI drawer for dashboard navigation.
* Keep guest flows account-free and focused on menu browsing, reservation submission, and table ordering.
* Show clear loading, empty, and error states on each screen.
* The specification does not define detailed accessibility behavior, visual styling, or validation copy; these remain design decisions.

---

## Narrative

A guest visits the restaurant's site, browses the available menu, and submits a table order without creating an account. Another guest requests a reservation using a short form. Both actions create records the restaurant team can handle in the same operational system.

On the floor, staff sign in to a dashboard and see the information needed to coordinate service: orders, tables, reservations, and bills. They move orders through preparation and service, seat reservation parties, and mark bills paid when payment has been handled in person. The app records payment as an order status change rather than taking payment online, and a paid order releases its table.

An admin maintains the menu and creates staff accounts, while role checks keep those operations unavailable to ordinary staff. Better Auth manages staff identity and sessions; the Express API performs application data operations against MongoDB. By keeping the API in one file and avoiding an ODM or extra architectural folders, the implementation stays aligned with the requested small-app scope. The result is a shared operational view for the restaurant while preserving a simple, account-free experience for guests.

---

## Success Metrics

### User-Centric Metrics

* Guest reservation submissions successfully created; target and measurement window: TBD.
* Guest orders successfully created; target and measurement window: TBD.
* Staff completion of core dashboard workflows; target and measurement method: TBD.

### Business Metrics

* Reduction in time or manual effort required to coordinate table service; baseline, target, and measurement method: TBD.
* Reservation and order handling adoption by restaurant staff; target and measurement window: TBD.

### Technical Metrics

* API availability, request latency, and error-rate targets: TBD.
* Authentication and authorization test coverage for protected endpoints: TBD.

### Tracking Plan

* Track successful and failed public reservation submissions.
* Track successful and failed guest order submissions.
* Track order status transitions, including paid and cancelled outcomes.
* Track reservation status transitions and table status changes.
* Track admin menu edits and staff account creation.
* Define event naming, retention, consent, and analytics tooling before implementation; not specified.

---

## Technical Considerations

### Technical Needs

* API: Node.js and Express in `server/index.js`; JSON responses and real HTTP error statuses.
* Database: MongoDB using the official `MongoClient` and `ObjectId`; no Mongoose, ODM, or schema library.
* Client: Next.js App Router using `.js` and `.jsx`; server components for simple reads and client components for forms.
* UI: Tailwind CSS and daisyUI.
* Authentication: Better Auth email/password with MongoDB adapter using the same database. Application authorization uses the session's user role.
* Cross-origin requests: configure CORS for `CLIENT_ORIGIN` and credentials; client calls include `credentials: "include"`.
* Environment: `PORT`, `MONGODB_URI`, and `CLIENT_ORIGIN`.

### Integration Points

* Better Auth and its MongoDB adapter share the MongoDB database with application collections.
* Next.js communicates with the Express API and Better Auth routes.
* No payment provider or other third-party integration is in scope.

### Data Storage & Privacy

* Store menu items, tables, orders, and reservations in MongoDB collections.
* Better Auth owns user and session storage. Application code reads `user.role`.
* Reservation records contain guest name and phone; access, retention, and deletion rules are not specified and require a product decision.
* Guest order and reservation routes remain public. All other writes require a session; menu edits and staff changes require admin authorization.
* Do not expose full table records through the guest table lookup; guest access is limited to table names for the order form.

### Scalability & Performance

* Expected user volume, deployment topology, latency objectives, backup requirements, and scaling thresholds are TBD. The supplied design targets a small restaurant app and does not specify numeric service objectives.

### Potential Challenges

* Ensure authorization is enforced on the server for every protected route, not only hidden in the UI.
* Validate MongoDB object IDs and required fields before database operations; invalid ID behavior is not specified.
* Avoid race conditions when multiple guests select the same free table or when staff update table and order statuses concurrently.
* Keep table state consistent across order payment, reservation seating, and reservation cancellation.
* The example order update is not sufficient by itself to enforce terminal statuses or free the table; handler logic must meet the full stated requirements.
* Better Auth staff-user creation from the admin API must use the supported server-side user creation mechanism; exact API details are not provided.
* Reservation assignment, time-zone handling, duplicate/conflicting bookings, and validation bounds need decisions.

---

## Milestones & Sequencing

### Project Estimate

* Overall estimate: TBD. The feature scope is defined, but no delivery date, team availability, deployment target, or acceptance criteria for operational quality were supplied.

### Team Size & Composition

* Proposed lean implementation: 1–2 people, covering product/design decisions and full-stack engineering. Named owners are TBD.

### Suggested Phases

**Foundation and access control (duration TBD)**

* Key Deliverables: initialize the Next.js client and single-file Express API; connect MongoDB; configure Better Auth, CORS, and role checks.
* Dependencies: environment values and a decision on deployment/session cookie configuration.

**Guest and floor workflows (duration TBD)**

* Key Deliverables: public menu, reservation and order flows; staff dashboard for tables, orders, reservations, and bills; loading, empty, and error states.
* Dependencies: foundation, defined reservation assignment rules, and validated table/order state transitions.

**Admin workflows and verification (duration TBD)**

* Key Deliverables: admin menu management and staff creation; endpoint authorization checks; workflow and edge-case testing.
* Dependencies: Better Auth server-side staff creation details and acceptance criteria for concurrency and data validation.