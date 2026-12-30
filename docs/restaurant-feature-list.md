# Feature List

Product list for the restaurant app. This is not a schema file. MongoDB has no Mongoose models. Handlers in `server/index.js` check these fields when the app is built.

Matches `architect.md`: JavaScript only, one Express file, Next.js, Better Auth, Tailwind, daisyUI.

## Roles

| Role | Session | What they are for |
| --- | --- | --- |
| Guest | None | Customer site. No account, no sign-up. |
| Staff | Better Auth, `role: "staff"` | Floor work: tables, orders, reservations, bills. |
| Admin | Better Auth, `role: "admin"` | Everything staff can do, plus menu and staff accounts. |

One admin account is created by hand the first time (seed or a one-off script). After that, admins create staff from the dashboard. Public sign-up stays off so guests cannot become staff.

`user` and `session` belong to Better Auth. The app only adds `role` on the user. It does not keep a separate staff collection.

## Features

### Guest

- See the menu grouped by category. Hidden when `available` is false.
- Request a reservation with name, phone, party size, and time. No table pick.
- Send an order for a free table. Pick items and quantities. No payment on this page.
- See a short confirmation after a reservation or an order (name or table, and the new id). No order history.

### Staff

- Sign in and sign out.
- Home counts: open orders, free tables, reservations for today.
- Change a table among `free`, `occupied`, and `reserved`.
- See orders and move status: `open` → `preparing` → `served`. Cancel from `open` or `preparing`.
- Take an order at the table the same way a guest does.
- See reservations. Assign a table, seat the party, or cancel.
- On bills, mark a `served` order as `paid`. That sets `paidAt` and frees the table.

### Admin

- Create and edit menu items (name, description, price, category, available).
- Add tables (name, seats).
- Create a staff user (name, email, password). Role is always `staff` from this form.
- See the staff list (name, email, role). No delete and no password reset in this version.

Staff who open an admin page see the drawer link hidden and get a 403 from the API.

## Pages

| Page | Who | Features on the page |
| --- | --- | --- |
| `/` | Guest | Menu list |
| `/reserve` | Guest | Reservation form and confirmation |
| `/order` | Guest | Free tables, menu, quantities, confirmation |
| `/login` | Staff, admin | Email and password |
| `/dashboard` | Staff, admin | Counts for orders, tables, today's reservations |
| `/dashboard/menu` | Admin | Menu list, create, edit, mark unavailable |
| `/dashboard/tables` | Staff, admin | Table list and status. Admin can add a table |
| `/dashboard/orders` | Staff, admin | Order list, status buttons, new order |
| `/dashboard/reservations` | Staff, admin | List, assign table, seat, cancel |
| `/dashboard/bills` | Staff, admin | Served orders, total, mark paid |
| `/dashboard/staff` | Admin | Staff list and create form |

Each page shows loading, empty, and error states. Dashboard uses a daisyUI drawer.

## Main flows

### Guest orders food

1. Guest opens `/order` and sees free tables and available menu items.
2. They choose one table and at least one item with a quantity.
3. The API checks the table is `free` and every item is still available.
4. It writes an `open` order. Line items copy `name` and `price` from the menu.
5. It sets that table to `occupied`.
6. The page shows the table name and order id. The guest is done.

Staff then move the order to `preparing`, then `served`. A second open order for the same table is rejected until the first is `paid` or `cancelled`.

### Guest books a table

1. Guest opens `/reserve` and enters name, phone, party size, and a future time.
2. The API writes a reservation with status `booked` and no table yet.
3. The page confirms the name and time.
4. Staff later assign a table (`reserved`) or seat the party (`occupied`).
5. Cancel sets the reservation to `cancelled` and frees a table that is still only `reserved`.

Party size is not checked against `seats`. Staff pick a table that fits.

### Staff close the bill

1. Staff open `/dashboard/bills` and see orders in `served`.
2. They mark one paid.
3. The API sets status to `paid`, sets `paidAt`, and sets the table to `free`.
4. A `paid` or `cancelled` order cannot change status again.

There is no card charge. `total` is the sum of the lines. No tax and no tip.

### Admin adds staff

1. Admin opens `/dashboard/staff` and enters name, email, and password.
2. The API creates a Better Auth user with `role: "staff"`.
3. That person signs in at `/login`.

## Collection fields

No schema files. These are the fields the handlers will accept later.

Money is a number with two decimal places, such as `12.5`. Status values are the strings below, not numbers.

### menuItems

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Short label on the menu and on order lines. |
| `description` | no | One line. Empty string is fine. |
| `price` | yes | Number greater than 0. |
| `category` | yes | Plain string, such as `mains` or `drinks`. The menu groups on this. |
| `available` | yes | `true` or `false`. Public menu and new orders only use `true`. |

No photo, no cost price, no stock count.

### tables

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | What the guest sees, such as `T1`. Unique. |
| `seats` | yes | Integer greater than 0. Informational. |
| `status` | yes | `free`, `occupied`, or `reserved`. New tables start `free`. |

`occupied` means an open order or a seated reservation. `reserved` means a booked reservation is holding it and nobody is sitting yet.

### orders

| Field | Required | Notes |
| --- | --- | --- |
| `tableId` | yes | `ObjectId` of a table. |
| `items` | yes | At least one line: `menuItemId`, `name`, `qty`, `price`. |
| `status` | yes | `open`, `preparing`, `served`, `paid`, `cancelled`. New orders start `open`. |
| `subtotal` | yes | Sum of `qty * price`, computed by the server. |
| `total` | yes | Same as `subtotal` until tax exists. |
| `paidAt` | when paid | `Date` or absent. Set only when status becomes `paid`. |
| `createdAt` | yes | `Date` set by the server. |

`name` and `price` are copied onto each line so a later menu edit does not change an open bill. `qty` is an integer of at least 1. The client does not send `subtotal` or `total`.

Allowed status moves:

- `open` → `preparing`, `cancelled`
- `preparing` → `served`, `cancelled`
- `served` → `paid`
- `paid` and `cancelled` stop

Cancelling an order sets the table to `free` only when no other active order or seated reservation holds it. Active means order status `open`, `preparing`, or `served`.

### reservations

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Guest name. |
| `phone` | yes | Stored as a string. No SMS. |
| `partySize` | yes | Integer of at least 1. |
| `at` | yes | `Date` in the future when the guest submits. |
| `tableId` | no | Absent until staff assign or seat. |
| `status` | yes | `booked`, `seated`, `cancelled`. New rows start `booked`. |
| `createdAt` | yes | `Date` set by the server. |

`tableId` is optional on purpose. The guest form does not ask for a table.

Allowed status moves:

- `booked` → `seated` or `cancelled`
- `seated` and `cancelled` stop

Assigning a table while still `booked` sets that table to `reserved` and does not change reservation status. Seating sets status to `seated` and the table to `occupied`.

### user (Better Auth)

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Shown on the staff list. |
| `email` | yes | Sign-in. Unique. |
| `role` | yes | `admin` or `staff`. |

Password is hashed by Better Auth. The app never stores or returns it. `session` stays as Better Auth creates it.

## Other decisions

- One active order per table.
- Guests never read the order list. Confirmation is only the response from the create call.
- Staff order create uses the same `POST /api/orders` as guests.
- Menu, staff, and new tables are admin-only. Status changes on tables, orders, and reservations are staff or admin.
- Errors are `{ error: "message" }` with an HTTP status. Forms show that message.
- Left out on purpose: photos, tax, tips, split bills, card payments, stock, printers, delivery, customer accounts, and a separate bills collection.
