# Task tracker

Source of truth for building this restaurant app. Product rules live in `features.md` and `architect.md`. This file only tracks work.

Say **execute task 4** (or **T04**). Do that task only, then update this file.

## How status works

Each task has subtasks and acceptance criteria. Both are checkboxes.

| Status | Meaning |
| --- | --- |
| Not started | No work yet |
| In progress | Some subtasks are checked, or work has started |
| Done | Every subtask and every acceptance criterion is checked |

A story is done only when every task under it is **Done**. Do not mark a task **Done** because the code exists. It is **Done** only when each acceptance criterion has been checked against the running app or a direct API call.

While executing a task:

1. Set that task to **In progress** before editing code.
2. Check subtasks as they finish.
3. Run the acceptance criteria. Check each one that passes. Leave it unchecked if it fails, and leave the task **In progress**.
4. Set the task to **Done** only after every box in that task is checked.
5. Update the summary counts below.
6. Add one line to the log: task number, date, and what was verified.

Stack limits for every task: JavaScript only, no TypeScript, no Mongoose, no schema files, no MVC folders. The API stays in `server/index.js`. The client stays in `client/` as described in the folder suggestion. Prices are numbers with two decimals. Errors are `{ error: "message" }`.

## Summary

| Task | Story | Name | Status |
| --- | --- | --- | --- |
| T01 | S1 | Server boots | Done |
| T02 | S1 | Next.js client boots | Done |
| T03 | S1 | MongoDB connection | In progress |
| T04 | S2 | Better Auth and login | In progress |
| T05 | S2 | First admin | In progress |
| T06 | S3 | Menu API | In progress |
| T07 | S3 | Guest menu page | In progress |
| T08 | S4 | Tables API | In progress |
| T09 | S4 | Create-order API | Not started |
| T10 | S4 | Guest order page | Not started |
| T11 | S5 | Reservation API | Not started |
| T12 | S5 | Guest reservation page | Not started |
| T13 | S6 | Dashboard shell | Not started |
| T14 | S6 | Dashboard home | Not started |
| T15 | S7 | Table updates API | Not started |
| T16 | S7 | Tables page | Not started |
| T17 | S8 | Order status API | Not started |
| T18 | S8 | Orders page | Not started |
| T19 | S9 | Reservation updates API | Not started |
| T20 | S9 | Reservations page | Not started |
| T21 | S10 | Mark-paid API | Not started |
| T22 | S10 | Bills page | Not started |
| T23 | S11 | Menu admin page | Not started |
| T24 | S12 | Staff API | Not started |
| T25 | S12 | Staff page | Not started |
| T26 | S13 | Role guards | Not started |

Stories done: 0 / 13. Tasks done: 1 / 26.

## S1 — Run the two apps

As a developer, I can start the API and the client and see that both respond.

### T01 — Server boots

**Status:** Done  
**Depends on:** none

**Subtasks**

- [x] Add `server/package.json` with Express and a start script
- [x] Add `server/index.js` with JSON body parsing and CORS for `CLIENT_ORIGIN`
- [x] Add `GET /api/health` returning `{ ok: true }`
- [x] Read `PORT` and `CLIENT_ORIGIN` from the environment

**Acceptance criteria**

- [x] `node index.js` listens without crashing
- [x] `GET /api/health` returns 200 and `{ ok: true }`
- [x] No `routes/`, `controllers/`, `models/`, or Mongoose

### T02 — Next.js client boots

**Status:** Done  
**Depends on:** none

**Subtasks**

- [x] Create `client/` with the App Router in JavaScript only (`jsconfig.json`, no `tsconfig`)
- [x] Add Tailwind and daisyUI (`@import "tailwindcss"` and `@plugin "daisyui"`)
- [x] Add a root layout and a guest nav with links to Menu, Reserve, and Order
- [x] Add empty pages for `/`, `/reserve`, `/order`, and `/login`

**Acceptance criteria**

- [x] `npm run dev` renders the guest nav
- [x] `/`, `/reserve`, `/order`, and `/login` all open
- [x] The project has no `.ts` or `.tsx` files

### T03 — MongoDB connection

**Status:** Not started  
**Depends on:** T01

**Subtasks**

- [ ] Connect with `MongoClient` using `MONGODB_URI` inside `server/index.js`
- [ ] Start listening only after the connection succeeds
- [ ] Keep the db handle in that file for later handlers

**Acceptance criteria**

- [ ] The process exits with a clear error when `MONGODB_URI` is missing or the server cannot connect
- [ ] With a valid URI, `/api/health` still returns `{ ok: true }` after a successful connection

## S2 — Staff can sign in

As a staff member or admin, I can sign in with email and password. Guests cannot create accounts.

### T04 — Better Auth and login

**Status:** Not started  
**Depends on:** T02, T03

**Subtasks**

- [ ] Add `client/lib/auth.js` with Better Auth, the MongoDB adapter, and email/password
- [ ] Add a `role` field on the user (`admin` or `staff`)
- [ ] Mount `client/app/api/auth/[...all]/route.js`
- [ ] Add `client/lib/auth-client.js`
- [ ] Turn off public sign-up
- [ ] Build `/login` with email, password, error text, and a redirect to `/dashboard` on success

**Acceptance criteria**

- [ ] There is no sign-up page and the sign-up endpoint does not create a user
- [ ] A known user can sign in at `/login` and land on `/dashboard`
- [ ] A wrong password shows an error and stays on `/login`
- [ ] Express has no `/login` or `/register` route

### T05 — First admin

**Status:** Not started  
**Depends on:** T04

**Subtasks**

- [ ] Add a one-off `server/seed.js` that creates one admin user through Better Auth
- [ ] Set `role` to `admin`
- [ ] Refuse to insert a second admin when that email already exists

**Acceptance criteria**

- [ ] Running the seed once creates an admin that can sign in at `/login`
- [ ] Running the seed again does not create a duplicate
- [ ] The password is not stored in plain text and is not returned by any API

## S3 — Guest browses the menu

As a guest, I can read the available menu grouped by category.

### T06 — Menu API

**Status:** Not started  
**Depends on:** T03, T05

**Subtasks**

- [ ] `GET /api/menu` returns every item, and `?available=true` returns only available items
- [ ] `POST /api/menu` and `PATCH /api/menu/:id` require an admin session
- [ ] Validate `name`, `price` greater than 0, `category`, and `available`; `description` may be empty
- [ ] Store items in `menuItems`

**Acceptance criteria**

- [ ] A guest `GET /api/menu?available=true` returns 200 and only `available: true` items
- [ ] A guest `POST /api/menu` returns 401 or 403
- [ ] An admin can create an item and then mark it unavailable
- [ ] A missing name or a price of 0 returns 400 and `{ error: "message" }`

### T07 — Guest menu page

**Status:** Not started  
**Depends on:** T02, T06

**Subtasks**

- [ ] On `/`, load available items through the API helper
- [ ] Group them by `category`
- [ ] Show name, description, and price with two decimals
- [ ] Show loading, empty, and error states

**Acceptance criteria**

- [ ] `/` shows only available items, grouped by category
- [ ] An unavailable item does not appear
- [ ] An API failure shows an error, not a blank page

## S4 — Guest sends an order

As a guest, I can send an order for a free table without an account.

### T08 — Tables API

**Status:** Not started  
**Depends on:** T03, T05

**Subtasks**

- [ ] `GET /api/tables` returns `name`, `seats`, and `status`
- [ ] `POST /api/tables` is admin-only, with unique `name` and `seats` of at least 1
- [ ] New tables start as `free`
- [ ] Store rows in `tables`

**Acceptance criteria**

- [ ] A guest can list tables
- [ ] A guest or staff `POST /api/tables` is rejected
- [ ] An admin can add `T1`, and a second `T1` is rejected
- [ ] A new table has status `free`

### T09 — Create-order API

**Status:** Not started  
**Depends on:** T06, T08

**Subtasks**

- [ ] `POST /api/orders` accepts `tableId` and `items` of `{ menuItemId, qty }`
- [ ] Reject a table that is not `free`, an empty item list, a bad qty, or an unavailable item
- [ ] Copy `name` and `price` onto each line; compute `subtotal` and `total` on the server
- [ ] Set status `open`, `createdAt`, and the table to `occupied`
- [ ] Reject a second active order for the same table (`open`, `preparing`, or `served`)

**Acceptance criteria**

- [ ] A valid guest post creates an `open` order and the table becomes `occupied`
- [ ] The stored line price stays the same after the menu price changes
- [ ] The client cannot set `subtotal`, `total`, or `status` on create
- [ ] A second order for that table returns 400
- [ ] `total` equals the sum of `qty * price`

### T10 — Guest order page

**Status:** Not started  
**Depends on:** T07, T09

**Subtasks**

- [ ] On `/order`, list free tables and available menu items
- [ ] Let the guest pick one table and quantities
- [ ] Submit to `POST /api/orders`
- [ ] Show the table name and new order id, or the API error

**Acceptance criteria**

- [ ] Occupied tables are not offered
- [ ] Submitting with no items shows an error and does not create an order
- [ ] A successful submit shows the order id and the table is no longer free on a refresh

## S5 — Guest requests a reservation

As a guest, I can ask for a table later without picking the table myself.

### T11 — Reservation API

**Status:** Not started  
**Depends on:** T03

**Subtasks**

- [ ] `POST /api/reservations` accepts `name`, `phone`, `partySize`, and `at`
- [ ] Require a non-empty name and phone, `partySize` of at least 1, and a future `at`
- [ ] Save status `booked`, no `tableId`, and `createdAt`
- [ ] `GET /api/reservations` is staff-or-admin only

**Acceptance criteria**

- [ ] A guest post creates a `booked` reservation without a table
- [ ] A past time or an empty name returns 400
- [ ] A guest `GET /api/reservations` is rejected

### T12 — Guest reservation page

**Status:** Not started  
**Depends on:** T02, T11

**Subtasks**

- [ ] Build the `/reserve` form for name, phone, party size, and time
- [ ] Show a confirmation with name and time
- [ ] Show the API error on failure

**Acceptance criteria**

- [ ] A valid submit shows the confirmation and the row exists as `booked` with no table
- [ ] An empty name does not create a row
- [ ] Loading and error states are visible

## S6 — Staff see the floor

As a staff member, I land in a dashboard and see what needs attention.

### T13 — Dashboard shell

**Status:** Not started  
**Depends on:** T04

**Subtasks**

- [ ] Add `client/app/dashboard/layout.js` with a daisyUI drawer
- [ ] Link Home, Tables, Orders, Reservations, and Bills for every signed-in user
- [ ] Link Menu and Staff only when `role` is `admin`
- [ ] Redirect a missing session to `/login`
- [ ] Add a sign-out control

**Acceptance criteria**

- [ ] A signed-out visit to `/dashboard` ends on `/login`
- [ ] Staff see the floor links and do not see Menu or Staff
- [ ] Admin sees Menu and Staff
- [ ] Sign-out returns to `/login` and `/dashboard` is blocked again

### T14 — Dashboard home

**Status:** Not started  
**Depends on:** T09, T11, T13

**Subtasks**

- [ ] On `/dashboard`, show counts for open orders, free tables, and reservations whose `at` is today
- [ ] Show loading, empty, and error states

**Acceptance criteria**

- [ ] The three counts match the database for the signed-in user
- [ ] Zero is shown as an empty state, not an error
- [ ] A guest who is not signed in cannot see the counts

## S7 — Staff manage tables

As a staff member, I can change table status. As an admin, I can add a table.

### T15 — Table updates API

**Status:** Not started  
**Depends on:** T08

**Subtasks**

- [ ] `PATCH /api/tables/:id` accepts `free`, `occupied`, or `reserved`
- [ ] Allow staff or admin only
- [ ] Reject any other status

**Acceptance criteria**

- [ ] Staff can set a table to each of the three statuses
- [ ] A guest patch is rejected
- [ ] Status `closed` returns 400 and does not change the row

### T16 — Tables page

**Status:** Not started  
**Depends on:** T13, T15

**Subtasks**

- [ ] List every table with name, seats, and status
- [ ] Let staff change status
- [ ] Let admin add a table with name and seats
- [ ] Hide the add form from staff

**Acceptance criteria**

- [ ] A status change on the page matches `GET /api/tables` after refresh
- [ ] Staff do not see the add form
- [ ] Admin can add a table and it appears as `free`

## S8 — Staff run orders

As a staff member, I can move an order through the kitchen and cancel it before it is served.

### T17 — Order status API

**Status:** Not started  
**Depends on:** T09

**Subtasks**

- [ ] `GET /api/orders` is staff-or-admin only
- [ ] `PATCH /api/orders/:id` accepts a new status and ignores other body fields
- [ ] Allow only `open` → `preparing` or `cancelled`, `preparing` → `served` or `cancelled`, `served` → `paid`
- [ ] Reject moves out of `paid` or `cancelled`
- [ ] Leave `paidAt` and table freeing to T21

**Acceptance criteria**

- [ ] Staff can move an order `open` → `preparing` → `served`
- [ ] Staff can cancel from `open` or `preparing`
- [ ] A jump from `open` to `served` returns 400 and leaves the stored status
- [ ] A guest cannot list or patch orders

### T18 — Orders page

**Status:** Not started  
**Depends on:** T13, T17

**Subtasks**

- [ ] List orders with table, lines, total, and status
- [ ] Show only the status buttons that the API allows
- [ ] Include the same new-order form staff can use, posted to `POST /api/orders`

**Acceptance criteria**

- [ ] Buttons follow the allowed moves and a rejected move shows the API error
- [ ] Staff can create an order for a free table from this page
- [ ] `paid` and `cancelled` orders have no status buttons

## S9 — Staff manage reservations

As a staff member, I can assign a table, seat the party, or cancel.

### T19 — Reservation updates API

**Status:** Not started  
**Depends on:** T08, T11

**Subtasks**

- [ ] `PATCH /api/reservations/:id` supports assign, seat, and cancel
- [ ] Assign while `booked` sets `tableId` and the table to `reserved`
- [ ] Seat sets status `seated` and the table to `occupied`
- [ ] Cancel sets status `cancelled` and frees a table that is still `reserved`
- [ ] Reject changes after `seated` or `cancelled`

**Acceptance criteria**

- [ ] Assign does not change reservation status away from `booked`
- [ ] Seat sets the reservation to `seated` and the table to `occupied`
- [ ] Cancel of a `reserved` hold sets the table back to `free`
- [ ] A second patch on a `seated` reservation returns 400

### T20 — Reservations page

**Status:** Not started  
**Depends on:** T13, T19

**Subtasks**

- [ ] List reservations with name, phone, party size, time, table, and status
- [ ] Provide assign, seat, and cancel actions that match the API rules
- [ ] Show today's rows first

**Acceptance criteria**

- [ ] Staff can assign a free table, seat that party, and see the table become `occupied`
- [ ] Cancel is available for `booked` and hidden after `seated`
- [ ] Party size is shown and not validated against `seats`

## S10 — Staff close a bill

As a staff member, I can mark a served order paid. That is the whole payment. There is no card charge.

### T21 — Mark-paid API

**Status:** Not started  
**Depends on:** T17

**Subtasks**

- [ ] When status becomes `paid`, set `paidAt` to the current time
- [ ] Set that order's table to `free`
- [ ] Do not add a `bills` collection
- [ ] Keep `total` equal to `subtotal`

**Acceptance criteria**

- [ ] Patching a `served` order to `paid` sets `paidAt` and frees the table
- [ ] Patching a `paid` order again does not change `paidAt`
- [ ] No `bills` collection is created

### T22 — Bills page

**Status:** Not started  
**Depends on:** T13, T21

**Subtasks**

- [ ] On `/dashboard/bills`, list `served` orders with table, lines, and total
- [ ] Add a Mark paid action
- [ ] Remove the order from this list after success

**Acceptance criteria**

- [ ] Only `served` orders appear
- [ ] Mark paid updates the order and the table, and the row leaves the list
- [ ] `open` and `preparing` orders are not on this page

## S11 — Admin edits the menu

As an admin, I can add and edit menu items. Staff cannot.

### T23 — Menu admin page

**Status:** Not started  
**Depends on:** T06, T13

**Subtasks**

- [ ] On `/dashboard/menu`, list every item, including unavailable ones
- [ ] Add a create form and an edit form for name, description, price, category, and available
- [ ] Submit to the menu API

**Acceptance criteria**

- [ ] An admin can create an item and it shows on `/` when available
- [ ] Marking it unavailable removes it from `/` and keeps it on the admin list
- [ ] A staff session that calls the page or the write API is rejected

## S12 — Admin creates staff

As an admin, I can add a staff account. That person can sign in. They are not an admin.

### T24 — Staff API

**Status:** Not started  
**Depends on:** T05

**Subtasks**

- [ ] `GET /api/staff` returns name, email, and role for admin only
- [ ] `POST /api/staff` creates a Better Auth user with `role: "staff"`
- [ ] Require name, email, and password
- [ ] Reject a duplicate email
- [ ] Do not accept a role in the body

**Acceptance criteria**

- [ ] Admin can create a staff user and then see them in the list
- [ ] The new user can sign in and `role` is `staff`
- [ ] A duplicate email returns 400
- [ ] Staff and guests cannot list or create users
- [ ] The response has no password

### T25 — Staff page

**Status:** Not started  
**Depends on:** T13, T24

**Subtasks**

- [ ] On `/dashboard/staff`, list name, email, and role
- [ ] Add a create form with name, email, and password
- [ ] Show the API error for a duplicate email

**Acceptance criteria**

- [ ] Admin can create a user and the new row appears without a reload failure
- [ ] There is no delete and no role picker
- [ ] Staff do not get a working form

## S13 — Access is consistent

As an owner, I know each route enforces the same rules as the pages.

### T26 — Role guards

**Status:** Not started  
**Depends on:** T06, T08, T09, T11, T15, T17, T19, T21, T24

**Subtasks**

- [ ] Confirm guest access is limited to menu read, table read, create order, and create reservation
- [ ] Confirm staff cannot write menu, create tables, or touch staff accounts
- [ ] Confirm admin can do every staff action
- [ ] Confirm dashboard links match those rules

**Acceptance criteria**

- [ ] A checklist of every route in architect.md is tried as guest, staff, and admin
- [ ] Each mismatch is fixed in `server/index.js` or the dashboard nav before this task is marked Done
- [ ] Hidden links are not the only protection. The API rejects the call too

## Log

Record one line per finished or blocked task.

| Date | Task | Result |
| --- | --- | --- |
| 2026-12-30 | T01 | `node index.js` listened on port 4000. `GET /api/health` returned 200 `{ ok: true }`. No MVC folders and no Mongoose. |
