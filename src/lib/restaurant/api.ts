// Every rule of the restaurant app lives here, as pure functions over the stored data.
// Each function mirrors one API route from docs/Restaurant_Management_Architecture.md:
// it checks the caller's role, validates the input, and returns the new data.
// Failures throw ApiError with an HTTP-style status, like `{ error: "message" }`.
import {
  ORDER_STATUSES,
  TABLE_STATUSES,
  type Actor,
  type Db,
  type MenuItem,
  type Order,
  type OrderLine,
  type OrderStatus,
  type Reservation,
  type RestaurantTable,
  type StaffUser,
  type TableStatus,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface Result<T> {
  db: Db;
  data: T;
}

export const ALLOWED_ORDER_MOVES: Record<OrderStatus, readonly OrderStatus[]> = {
  open: ["preparing", "cancelled"],
  preparing: ["served", "cancelled"],
  served: ["paid"],
  paid: [],
  cancelled: [],
};

const ACTIVE_ORDER: readonly OrderStatus[] = ["open", "preparing", "served"];

function newId(): string {
  let id = "";
  for (let i = 0; i < 24; i++) id += Math.floor(Math.random() * 16).toString(16);
  return id;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function requireStaff(actor: Actor): void {
  if (!actor) throw new ApiError(401, "Sign in to do this.");
}

function requireAdmin(actor: Actor): void {
  requireStaff(actor);
  if (actor !== "admin") throw new ApiError(403, "Only an admin can do this.");
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function setTableStatus(tables: RestaurantTable[], id: string, status: TableStatus) {
  return tables.map((t) => (t.id === id ? { ...t, status } : t));
}

// ---- menu ----

export function listMenu(db: Db, opts: { availableOnly?: boolean } = {}): MenuItem[] {
  return opts.availableOnly ? db.menuItems.filter((m) => m.available) : db.menuItems;
}

export interface MenuInput {
  name: string;
  description?: string;
  price: number;
  category: string;
  available: boolean;
  photo?: MenuItem["photo"];
}

function validateMenu(input: MenuInput): Omit<MenuItem, "id"> {
  const name = text(input.name);
  const category = text(input.category);
  if (!name) throw new ApiError(400, "Name is required.");
  if (typeof input.price !== "number" || !Number.isFinite(input.price) || input.price <= 0) {
    throw new ApiError(400, "Price must be greater than 0.");
  }
  if (!category) throw new ApiError(400, "Category is required.");
  if (typeof input.available !== "boolean") {
    throw new ApiError(400, "Available must be true or false.");
  }
  return {
    name,
    description: text(input.description),
    price: round2(input.price),
    category,
    available: input.available,
    ...(input.photo ? { photo: input.photo } : {}),
  };
}

export function createMenuItem(db: Db, actor: Actor, input: MenuInput): Result<MenuItem> {
  requireAdmin(actor);
  const item: MenuItem = { id: newId(), ...validateMenu(input) };
  return { db: { ...db, menuItems: [...db.menuItems, item] }, data: item };
}

export function updateMenuItem(
  db: Db,
  actor: Actor,
  id: string,
  patch: Partial<MenuInput>,
): Result<MenuItem> {
  requireAdmin(actor);
  const current = db.menuItems.find((m) => m.id === id);
  if (!current) throw new ApiError(404, "Menu item not found.");
  const item: MenuItem = { id, ...validateMenu({ ...current, ...patch }) };
  return {
    db: { ...db, menuItems: db.menuItems.map((m) => (m.id === id ? item : m)) },
    data: item,
  };
}

// ---- tables ----

/** Guests only get the names of free tables for the order form; staff get full rows. */
export function listTables(
  db: Db,
  actor: Actor,
): RestaurantTable[] | { id: string; name: string }[] {
  if (actor) return db.tables;
  return db.tables.filter((t) => t.status === "free").map((t) => ({ id: t.id, name: t.name }));
}

export function listFreeTables(db: Db): { id: string; name: string }[] {
  return db.tables.filter((t) => t.status === "free").map((t) => ({ id: t.id, name: t.name }));
}

export function listAllTables(db: Db, actor: Actor): RestaurantTable[] {
  requireStaff(actor);
  return db.tables;
}

export function createTable(
  db: Db,
  actor: Actor,
  input: { name: string; seats: number },
): Result<RestaurantTable> {
  requireAdmin(actor);
  const name = text(input.name);
  if (!name) throw new ApiError(400, "Table name is required.");
  if (!Number.isInteger(input.seats) || input.seats < 1) {
    throw new ApiError(400, "Seats must be a whole number of at least 1.");
  }
  if (db.tables.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
    throw new ApiError(400, `A table named ${name} already exists.`);
  }
  const table: RestaurantTable = { id: newId(), name, seats: input.seats, status: "free" };
  return { db: { ...db, tables: [...db.tables, table] }, data: table };
}

export function updateTableStatus(
  db: Db,
  actor: Actor,
  id: string,
  status: string,
): Result<RestaurantTable> {
  requireStaff(actor);
  const table = db.tables.find((t) => t.id === id);
  if (!table) throw new ApiError(404, "Table not found.");
  if (!(TABLE_STATUSES as readonly string[]).includes(status)) {
    throw new ApiError(400, "Status must be free, occupied, or reserved.");
  }
  const next = { ...table, status: status as TableStatus };
  return { db: { ...db, tables: db.tables.map((t) => (t.id === id ? next : t)) }, data: next };
}

// ---- orders ----

export function listOrders(db: Db, actor: Actor): Order[] {
  requireStaff(actor);
  return [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface OrderInput {
  tableId: string;
  items: { menuItemId: string; qty: number }[];
}

/** Guests and staff both use this. Totals and status are always set here, never by the caller. */
export function createOrder(db: Db, _actor: Actor, input: OrderInput): Result<Order> {
  const table = db.tables.find((t) => t.id === input.tableId);
  if (!table) throw new ApiError(400, "Choose a table.");
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new ApiError(400, "Add at least one item.");
  }
  if (table.status !== "free") throw new ApiError(400, `Table ${table.name} is not free.`);
  if (db.orders.some((o) => o.tableId === table.id && ACTIVE_ORDER.includes(o.status))) {
    throw new ApiError(400, `Table ${table.name} already has an active order.`);
  }
  const lines: OrderLine[] = input.items.map((line) => {
    if (!Number.isInteger(line.qty) || line.qty < 1) {
      throw new ApiError(400, "Each quantity must be a whole number of at least 1.");
    }
    const item = db.menuItems.find((m) => m.id === line.menuItemId);
    if (!item) throw new ApiError(400, "An item on this order is not on the menu.");
    if (!item.available) throw new ApiError(400, `${item.name} is not available right now.`);
    return { menuItemId: item.id, name: item.name, qty: line.qty, price: item.price };
  });
  const subtotal = round2(lines.reduce((sum, l) => sum + l.qty * l.price, 0));
  const order: Order = {
    id: newId(),
    tableId: table.id,
    items: lines,
    status: "open",
    subtotal,
    total: subtotal,
    createdAt: new Date().toISOString(),
  };
  return {
    db: {
      ...db,
      orders: [...db.orders, order],
      tables: setTableStatus(db.tables, table.id, "occupied"),
    },
    data: order,
  };
}

export function updateOrderStatus(db: Db, actor: Actor, id: string, status: string): Result<Order> {
  requireStaff(actor);
  const order = db.orders.find((o) => o.id === id);
  if (!order) throw new ApiError(404, "Order not found.");
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) {
    throw new ApiError(400, "Unknown order status.");
  }
  const next = status as OrderStatus;
  if (!ALLOWED_ORDER_MOVES[order.status].includes(next)) {
    throw new ApiError(400, `An order cannot move from ${order.status} to ${next}.`);
  }
  let updated: Order = { ...order, status: next };
  let tables = db.tables;
  if (next === "paid") {
    updated = { ...updated, paidAt: new Date().toISOString() };
    tables = setTableStatus(tables, order.tableId, "free");
  }
  if (next === "cancelled") {
    const otherActiveOrder = db.orders.some(
      (o) => o.id !== id && o.tableId === order.tableId && ACTIVE_ORDER.includes(o.status),
    );
    const seatedReservation = db.reservations.some(
      (r) => r.tableId === order.tableId && r.status === "seated",
    );
    if (!otherActiveOrder && !seatedReservation) {
      tables = setTableStatus(tables, order.tableId, "free");
    }
  }
  return {
    db: { ...db, tables, orders: db.orders.map((o) => (o.id === id ? updated : o)) },
    data: updated,
  };
}

// ---- reservations ----

export function listReservations(db: Db, actor: Actor): Reservation[] {
  requireStaff(actor);
  return db.reservations;
}

export interface ReservationInput {
  name: string;
  phone: string;
  partySize: number;
  at: string;
}

export function createReservation(
  db: Db,
  _actor: Actor,
  input: ReservationInput,
): Result<Reservation> {
  const name = text(input.name);
  const phone = text(input.phone);
  if (!name) throw new ApiError(400, "Name is required.");
  if (!phone) throw new ApiError(400, "Phone is required.");
  if (!Number.isInteger(input.partySize) || input.partySize < 1) {
    throw new ApiError(400, "Party size must be a whole number of at least 1.");
  }
  const at = new Date(input.at);
  if (Number.isNaN(at.getTime())) throw new ApiError(400, "Choose a date and time.");
  if (at.getTime() <= Date.now()) throw new ApiError(400, "Choose a time in the future.");
  const reservation: Reservation = {
    id: newId(),
    name,
    phone,
    partySize: input.partySize,
    at: at.toISOString(),
    status: "booked",
    createdAt: new Date().toISOString(),
  };
  return { db: { ...db, reservations: [...db.reservations, reservation] }, data: reservation };
}

export type ReservationAction =
  | { action: "assign"; tableId: string }
  | { action: "seat"; tableId?: string }
  | { action: "cancel" };

export function updateReservation(
  db: Db,
  actor: Actor,
  id: string,
  input: ReservationAction,
): Result<Reservation> {
  requireStaff(actor);
  const current = db.reservations.find((r) => r.id === id);
  if (!current) throw new ApiError(404, "Reservation not found.");
  if (current.status !== "booked") {
    throw new ApiError(400, `A ${current.status} reservation cannot be changed.`);
  }
  let tables = db.tables;
  let updated: Reservation;

  if (input.action === "cancel") {
    updated = { ...current, status: "cancelled" };
    const held = tables.find((t) => t.id === current.tableId);
    if (held && held.status === "reserved") tables = setTableStatus(tables, held.id, "free");
  } else if (input.action === "assign" || input.action === "seat") {
    const tableId = input.tableId ?? current.tableId;
    if (!tableId) throw new ApiError(400, "Choose a table first.");
    const table = tables.find((t) => t.id === tableId);
    if (!table) throw new ApiError(400, "Table not found.");
    if (tableId !== current.tableId) {
      if (table.status !== "free") throw new ApiError(400, `Table ${table.name} is not free.`);
      // Moving to another table releases the earlier hold.
      const previous = tables.find((t) => t.id === current.tableId);
      if (previous && previous.status === "reserved") {
        tables = setTableStatus(tables, previous.id, "free");
      }
    }
    if (input.action === "assign") {
      updated = { ...current, tableId };
      tables = setTableStatus(tables, tableId, "reserved");
    } else {
      updated = { ...current, tableId, status: "seated" };
      tables = setTableStatus(tables, tableId, "occupied");
    }
  } else {
    throw new ApiError(400, "Action must be assign, seat, or cancel.");
  }

  return {
    db: { ...db, tables, reservations: db.reservations.map((r) => (r.id === id ? updated : r)) },
    data: updated,
  };
}

// ---- staff ----

export function listStaff(db: Db, actor: Actor): StaffUser[] {
  requireAdmin(actor);
  return db.users;
}

/** The role is always staff. The password is checked for presence and never kept or returned. */
export function createStaff(
  db: Db,
  actor: Actor,
  input: { name: string; email: string; password: string },
): Result<StaffUser> {
  requireAdmin(actor);
  const name = text(input.name);
  const email = text(input.email).toLowerCase();
  if (!name) throw new ApiError(400, "Name is required.");
  if (!email || !/^\S+@\S+\.\S+$/.test(email))
    throw new ApiError(400, "A valid email is required.");
  if (typeof input.password !== "string" || input.password.length === 0) {
    throw new ApiError(400, "Password is required.");
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    throw new ApiError(400, "A user with this email already exists.");
  }
  const user: StaffUser = { id: newId(), name, email, role: "staff" };
  return { db: { ...db, users: [...db.users, user] }, data: user };
}

// ---- dashboard ----

export function isSameDay(iso: string, day: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === day.getFullYear() &&
    d.getMonth() === day.getMonth() &&
    d.getDate() === day.getDate()
  );
}

export function dashboardCounts(db: Db, actor: Actor, now: Date = new Date()) {
  requireStaff(actor);
  return {
    openOrders: db.orders.filter((o) => o.status === "open").length,
    freeTables: db.tables.filter((t) => t.status === "free").length,
    reservationsToday: db.reservations.filter((r) => isSameDay(r.at, now)).length,
  };
}
