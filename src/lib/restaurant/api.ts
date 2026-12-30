// Every rule of the restaurant app lives here, as pure functions over the stored data.
// Each function mirrors one API route from docs/Restaurant_Management_Architecture.md:
// it checks the caller's role, validates the input, and returns the new data.
// Failures throw ApiError with an HTTP-style status, like `{ error: "message" }`.
import {
  ORDER_STATUSES,
  TABLE_STATUSES,
  type Actor,
  type CashRegister,
  type Db,
  type DiscountRecord,
  type Expense,
  type FoodReview,
  type GiftCard,
  type Membership,
  type MembershipTier,
  type MenuItem,
  type Order,
  type OrderLine,
  type OrderStatus,
  type PaymentRecord,
  type Refund,
  type Reservation,
  type RestaurantTable,
  type SalaryRecord,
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

export function listWishlist(db: Db): MenuItem[] {
  return db.menuItems.filter((item) => db.wishlistMenuItemIds.includes(item.id));
}

export function toggleWishlist(db: Db, _actor: Actor, menuItemId: string): Result<string[]> {
  const item = db.menuItems.find((menuItem) => menuItem.id === menuItemId);
  if (!item) throw new ApiError(404, "Menu item not found.");
  const saved = db.wishlistMenuItemIds.includes(menuItemId);
  const wishlistMenuItemIds = saved
    ? db.wishlistMenuItemIds.filter((id) => id !== menuItemId)
    : [...db.wishlistMenuItemIds, menuItemId];
  return {
    db: { ...db, wishlistMenuItemIds },
    data: wishlistMenuItemIds,
  };
}

export function listFoodReviews(db: Db): FoodReview[] {
  return [...db.foodReviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface FoodReviewInput {
  menuItemId: string;
  name: string;
  rating: number;
  comment: string;
}

export function createFoodReview(
  db: Db,
  _actor: Actor,
  input: FoodReviewInput,
): Result<FoodReview> {
  if (!db.menuItems.some((item) => item.id === input.menuItemId)) {
    throw new ApiError(400, "Choose a dish to review.");
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    throw new ApiError(400, "Choose a rating from 1 to 5.");
  }
  const name = text(input.name);
  const comment = text(input.comment);
  if (!name) throw new ApiError(400, "Name is required.");
  if (!comment) throw new ApiError(400, "Tell us what you enjoyed.");
  if (comment.length > 280) throw new ApiError(400, "Keep your review under 280 characters.");
  const review: FoodReview = {
    id: newId(),
    menuItemId: input.menuItemId,
    name,
    rating: input.rating,
    comment,
    createdAt: new Date().toISOString(),
  };
  return {
    db: { ...db, foodReviews: [...db.foodReviews, review] },
    data: review,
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

// ---- memberships, loyalty and gift cards ----

function membershipTier(points: number): MembershipTier {
  return points >= 1500 ? "Gold" : points >= 500 ? "Silver" : "Bronze";
}

export function listMemberships(db: Db, actor: Actor): Membership[] {
  requireStaff(actor);
  return db.memberships;
}

export function joinMembership(
  db: Db,
  _actor: Actor,
  input: { name: string; phone: string },
): Result<Membership> {
  const name = text(input.name);
  const phone = text(input.phone);
  if (!name) throw new ApiError(400, "Name is required.");
  if (!phone) throw new ApiError(400, "Phone number is required.");
  const existing = db.memberships.find((member) => member.phone === phone);
  if (existing) return { db, data: existing };
  const member: Membership = {
    id: newId(),
    name,
    phone,
    points: 0,
    tier: "Bronze",
    joinedAt: new Date().toISOString(),
  };
  return { db: { ...db, memberships: [...db.memberships, member] }, data: member };
}

export function addLoyaltyPoints(
  db: Db,
  actor: Actor,
  memberId: string,
  points: number,
): Result<Membership> {
  requireStaff(actor);
  if (!Number.isInteger(points) || points < 1) {
    throw new ApiError(400, "Points must be a positive whole number.");
  }
  const member = db.memberships.find((entry) => entry.id === memberId);
  if (!member) throw new ApiError(404, "Member not found.");
  const updated = { ...member, points: member.points + points, tier: membershipTier(member.points + points) };
  return {
    db: { ...db, memberships: db.memberships.map((entry) => (entry.id === memberId ? updated : entry)) },
    data: updated,
  };
}

export function listGiftCards(db: Db, actor: Actor): GiftCard[] {
  requireStaff(actor);
  return db.giftCards;
}

export function issueGiftCard(
  db: Db,
  actor: Actor,
  input: { initialBalance: number },
): Result<GiftCard> {
  requireStaff(actor);
  if (!Number.isFinite(input.initialBalance) || input.initialBalance <= 0) {
    throw new ApiError(400, "Gift card value must be greater than 0.");
  }
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  const card: GiftCard = {
    id: newId(),
    code: `AUR-${random.slice(0, 3)}-${random.slice(3)}`,
    initialBalance: round2(input.initialBalance),
    balance: round2(input.initialBalance),
    status: "active",
    issuedAt: new Date().toISOString(),
  };
  return { db: { ...db, giftCards: [...db.giftCards, card] }, data: card };
}

export function lookupGiftCard(db: Db, code: string): GiftCard | null {
  return db.giftCards.find((card) => card.code.toUpperCase() === code.trim().toUpperCase()) ?? null;
}

export function redeemGiftCard(
  db: Db,
  actor: Actor,
  code: string,
  amount: number,
): Result<GiftCard> {
  requireStaff(actor);
  const card = db.giftCards.find((entry) => entry.code.toUpperCase() === code.trim().toUpperCase());
  if (!card) throw new ApiError(404, "Gift card not found.");
  if (card.status !== "active") throw new ApiError(400, "This gift card has been redeemed.");
  if (!Number.isFinite(amount) || amount <= 0) throw new ApiError(400, "Enter a valid amount.");
  if (amount > card.balance) throw new ApiError(400, "Amount exceeds the gift card balance.");
  const balance = round2(card.balance - amount);
  const updated: GiftCard = { ...card, balance, status: balance === 0 ? "redeemed" : "active" };
  return {
    db: { ...db, giftCards: db.giftCards.map((entry) => (entry.id === card.id ? updated : entry)) },
    data: updated,
  };
}

// ---- financial management ----

export interface FinancialSummary {
  dailyRevenue: number;
  monthlyRevenue: number;
  totalExpenses: number;
  refunds: number;
  discounts: number;
  vat: number;
  profit: number;
  unreconciledPayments: number;
  cashInRegister: number;
}

export function getFinancialSummary(db: Db, actor: Actor, now = new Date()): FinancialSummary {
  requireStaff(actor);
  return getFinancialSummaryForDate(db, actor, now);
}

export function getFinancialSummaryForDate(
  db: Db,
  actor: Actor,
  now: Date,
): FinancialSummary {
  requireStaff(actor);
  const today = now.toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const paidOrders = db.orders.filter((order) => order.status === "paid");
  const dailyRevenue = round2(
    paidOrders
      .filter((order) => (order.paidAt ?? order.createdAt).slice(0, 10) === today)
      .reduce((sum, order) => sum + order.total, 0),
  );
  const monthlyRevenue = round2(
    paidOrders
      .filter((order) => (order.paidAt ?? order.createdAt).slice(0, 7) === month)
      .reduce((sum, order) => sum + order.total, 0),
  );
  const totalExpenses = round2(
    db.expenses.filter((expense) => expense.date.slice(0, 7) === month).reduce((sum, expense) => sum + expense.amount, 0),
  );
  const refunds = round2(
    db.refunds
      .filter((refund) => refund.createdAt.slice(0, 7) === month)
      .reduce((sum, refund) => sum + refund.amount, 0),
  );
  const discounts = round2(
    db.discounts
      .filter((discount) => discount.createdAt.slice(0, 7) === month)
      .reduce((sum, discount) => sum + discount.amount, 0),
  );
  const vat = round2(monthlyRevenue * 0.05);
  const profit = round2(monthlyRevenue - totalExpenses - refunds - vat);
  return {
    dailyRevenue,
    monthlyRevenue,
    totalExpenses,
    refunds,
    discounts,
    vat,
    profit,
    unreconciledPayments: db.payments.filter((payment) => !payment.reconciled).length,
    cashInRegister: round2(
      db.cashRegisters
        .filter((register) => register.date === today)
        .reduce((sum, register) => sum + register.closingCash, 0),
    ),
  };
}

export function addExpense(
  db: Db,
  actor: Actor,
  input: { description: string; category: string; amount: number; date: string; paidBy: string },
): Result<Expense> {
  requireStaff(actor);
  const description = text(input.description);
  if (!description) throw new ApiError(400, "Expense description is required.");
  if (!text(input.category)) throw new ApiError(400, "Expense category is required.");
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new ApiError(400, "Enter a valid expense amount.");
  if (!text(input.date)) throw new ApiError(400, "Choose an expense date.");
  const expense: Expense = {
    id: newId(),
    description,
    category: text(input.category),
    amount: round2(input.amount),
    date: input.date,
    paidBy: text(input.paidBy) || "Restaurant",
  };
  return { db: { ...db, expenses: [...db.expenses, expense] }, data: expense };
}

export function createRefund(
  db: Db,
  actor: Actor,
  input: { orderId: string; amount: number; reason: string; method: "cash" | "card" },
): Result<Refund> {
  requireStaff(actor);
  const order = db.orders.find((entry) => entry.id === input.orderId);
  if (!order) throw new ApiError(404, "Order not found.");
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > order.total) {
    throw new ApiError(400, "Refund amount must be within the order total.");
  }
  const reason = text(input.reason);
  if (!reason) throw new ApiError(400, "Refund reason is required.");
  if (input.method !== "cash" && input.method !== "card") throw new ApiError(400, "Choose cash or card.");
  const refund: Refund = {
    id: newId(),
    orderId: order.id,
    amount: round2(input.amount),
    reason,
    method: input.method,
    createdAt: new Date().toISOString(),
  };
  return { db: { ...db, refunds: [...db.refunds, refund] }, data: refund };
}

export function addSalary(
  db: Db,
  actor: Actor,
  input: { employeeName: string; month: string; gross: number; deductions: number },
): Result<SalaryRecord> {
  requireAdmin(actor);
  const employeeName = text(input.employeeName);
  if (!employeeName) throw new ApiError(400, "Employee name is required.");
  if (!text(input.month)) throw new ApiError(400, "Pay month is required.");
  if (!Number.isFinite(input.gross) || input.gross < 0) throw new ApiError(400, "Enter a valid gross salary.");
  if (!Number.isFinite(input.deductions) || input.deductions < 0) throw new ApiError(400, "Enter valid deductions.");
  const gross = round2(input.gross);
  const deductions = round2(input.deductions);
  const salary: SalaryRecord = {
    id: newId(),
    employeeName,
    month: input.month,
    gross,
    deductions,
    net: round2(gross - deductions),
    status: "pending",
  };
  return { db: { ...db, salaries: [...db.salaries, salary] }, data: salary };
}

export function reconcileCashRegister(
  db: Db,
  actor: Actor,
  input: { date: string; openingCash: number; cashSales: number; cashOut: number },
): Result<CashRegister> {
  requireStaff(actor);
  if (!text(input.date)) throw new ApiError(400, "Choose a date.");
  for (const value of [input.openingCash, input.cashSales, input.cashOut]) {
    if (!Number.isFinite(value) || value < 0) throw new ApiError(400, "Cash values must be zero or greater.");
  }
  const openingCash = round2(input.openingCash);
  const cashSales = round2(input.cashSales);
  const cashOut = round2(input.cashOut);
  const register: CashRegister = {
    id: newId(),
    date: input.date,
    openingCash,
    cashSales,
    cashOut,
    closingCash: round2(openingCash + cashSales - cashOut),
    reconciled: true,
  };
  const existing = db.cashRegisters.find((entry) => entry.date === input.date);
  return {
    db: {
      ...db,
      cashRegisters: existing
        ? db.cashRegisters.map((entry) => (entry.date === input.date ? { ...register, id: entry.id } : entry))
        : [...db.cashRegisters, register],
    },
    data: existing ? { ...register, id: existing.id } : register,
  };
}

export function reconcilePayment(
  db: Db,
  actor: Actor,
  paymentId: string,
): Result<PaymentRecord> {
  requireStaff(actor);
  const payment = db.payments.find((entry) => entry.id === paymentId);
  if (!payment) throw new ApiError(404, "Payment not found.");
  const updated = { ...payment, reconciled: true };
  return {
    db: { ...db, payments: db.payments.map((entry) => (entry.id === paymentId ? updated : entry)) },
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
