import { describe, expect, it } from "vitest";
import {
  ApiError,
  createMenuItem,
  createOrder,
  createReservation,
  createStaff,
  createTable,
  listFreeTables,
  listMenu,
  listOrders,
  listReservations,
  listStaff,
  updateMenuItem,
  updateOrderStatus,
  updateReservation,
  updateTableStatus,
} from "@/lib/restaurant/api";
import { seedDb } from "@/lib/restaurant/seed";
import type { Db } from "@/lib/restaurant/types";

const T1 = "seed-table-1";
const T2 = "seed-table-2";
const ITEM = "seed-menu-1"; // 7.5
const ITEM2 = "seed-menu-4"; // 18

function status(fn: () => unknown): number {
  try {
    fn();
  } catch (e) {
    if (e instanceof ApiError) return e.status;
    throw e;
  }
  return 200;
}

function tableStatus(db: Db, id: string) {
  return db.tables.find((t) => t.id === id)?.status;
}

function orderFor(db: Db, tableId = T1) {
  return createOrder(db, null, { tableId, items: [{ menuItemId: ITEM, qty: 2 }, { menuItemId: ITEM2, qty: 1 }] });
}

const future = () => new Date(Date.now() + 86_400_000).toISOString();

describe("menu", () => {
  it("public menu hides unavailable items", () => {
    const db = seedDb();
    expect(listMenu(db, { availableOnly: true }).every((m) => m.available)).toBe(true);
    expect(listMenu(db).some((m) => !m.available)).toBe(true);
  });
  it("only an admin can write the menu", () => {
    const db = seedDb();
    const input = { name: "Soup", price: 5, category: "starters", available: true };
    expect(status(() => createMenuItem(db, null, input))).toBe(401);
    expect(status(() => createMenuItem(db, "staff", input))).toBe(403);
    expect(status(() => updateMenuItem(db, "staff", ITEM, { available: false }))).toBe(403);
    expect(createMenuItem(db, "admin", input).data.name).toBe("Soup");
  });
  it("a missing name or a price of 0 is rejected", () => {
    const db = seedDb();
    expect(status(() => createMenuItem(db, "admin", { name: "", price: 5, category: "x", available: true }))).toBe(400);
    expect(status(() => createMenuItem(db, "admin", { name: "A", price: 0, category: "x", available: true }))).toBe(400);
  });
});

describe("tables", () => {
  it("only an admin adds tables, names are unique, new tables start free", () => {
    const db = seedDb();
    expect(status(() => createTable(db, null, { name: "T9", seats: 2 }))).toBe(401);
    expect(status(() => createTable(db, "staff", { name: "T9", seats: 2 }))).toBe(403);
    expect(status(() => createTable(db, "admin", { name: "T1", seats: 2 }))).toBe(400);
    expect(status(() => createTable(db, "admin", { name: "T9", seats: 0 }))).toBe(400);
    expect(createTable(db, "admin", { name: "T9", seats: 2 }).data.status).toBe("free");
  });
  it("staff set any of the three statuses; other values and guests are rejected", () => {
    const db = seedDb();
    for (const s of ["occupied", "reserved", "free"]) {
      expect(updateTableStatus(db, "staff", T1, s).data.status).toBe(s);
    }
    expect(status(() => updateTableStatus(db, "staff", T1, "closed"))).toBe(400);
    expect(status(() => updateTableStatus(db, null, T1, "occupied"))).toBe(401);
  });
});

describe("orders", () => {
  it("a guest order is open, totals the lines, and occupies the table", () => {
    const { db, data } = orderFor(seedDb());
    expect(data.status).toBe("open");
    expect(data.subtotal).toBe(33);
    expect(data.total).toBe(33);
    expect(tableStatus(db, T1)).toBe("occupied");
    expect(listFreeTables(db).some((t) => t.id === T1)).toBe(false);
  });
  it("line prices stay the same after the menu price changes", () => {
    let { db, data } = orderFor(seedDb());
    db = updateMenuItem(db, "admin", ITEM, { price: 99 }).db;
    expect(db.orders.find((o) => o.id === data.id)?.items[0]?.price).toBe(7.5);
  });
  it("rejects a non-free table, an empty list, a bad qty, and an unavailable item", () => {
    const db = seedDb();
    const taken = orderFor(db).db;
    expect(status(() => orderFor(taken))).toBe(400);
    expect(status(() => createOrder(db, null, { tableId: T1, items: [] }))).toBe(400);
    expect(status(() => createOrder(db, null, { tableId: T1, items: [{ menuItemId: ITEM, qty: 0 }] }))).toBe(400);
    expect(status(() => createOrder(db, null, { tableId: T1, items: [{ menuItemId: "seed-menu-7", qty: 1 }] }))).toBe(400);
  });
  it("rejects a second active order even when the table was set back to free", () => {
    let { db } = orderFor(seedDb());
    db = updateTableStatus(db, "staff", T1, "free").db;
    expect(status(() => orderFor(db))).toBe(400);
  });
  it("moves open → preparing → served → paid and nothing else", () => {
    let { db, data } = orderFor(seedDb());
    expect(status(() => updateOrderStatus(db, "staff", data.id, "served"))).toBe(400);
    expect(status(() => updateOrderStatus(db, "staff", data.id, "paid"))).toBe(400);
    expect(db.orders[0]?.status).toBe("open");
    db = updateOrderStatus(db, "staff", data.id, "preparing").db;
    db = updateOrderStatus(db, "staff", data.id, "served").db;
    expect(status(() => updateOrderStatus(db, "staff", data.id, "cancelled"))).toBe(400);
    const paid = updateOrderStatus(db, "staff", data.id, "paid");
    expect(paid.data.paidAt).toBeTruthy();
    expect(tableStatus(paid.db, T1)).toBe("free");
    expect(status(() => updateOrderStatus(paid.db, "staff", data.id, "paid"))).toBe(400);
    expect(status(() => updateOrderStatus(paid.db, "staff", data.id, "open"))).toBe(400);
  });
  it("cancel from open or preparing frees the table; cancelled is final", () => {
    const { db, data } = orderFor(seedDb());
    const cancelled = updateOrderStatus(db, "staff", data.id, "cancelled");
    expect(tableStatus(cancelled.db, T1)).toBe("free");
    expect(status(() => updateOrderStatus(cancelled.db, "staff", data.id, "preparing"))).toBe(400);
    const prep = updateOrderStatus(db, "staff", data.id, "preparing").db;
    expect(updateOrderStatus(prep, "staff", data.id, "cancelled").data.status).toBe("cancelled");
  });
  it("guests cannot list or change orders", () => {
    const { db, data } = orderFor(seedDb());
    expect(status(() => listOrders(db, null))).toBe(401);
    expect(status(() => updateOrderStatus(db, null, data.id, "preparing"))).toBe(401);
  });
});

describe("reservations", () => {
  const book = (db: Db) =>
    createReservation(db, null, { name: "Ana", phone: "555", partySize: 3, at: future() });

  it("a guest request is booked with no table; bad input is rejected", () => {
    const db = seedDb();
    const { data } = book(db);
    expect(data.status).toBe("booked");
    expect(data.tableId).toBeUndefined();
    const past = new Date(Date.now() - 60_000).toISOString();
    expect(status(() => createReservation(db, null, { name: "Ana", phone: "555", partySize: 2, at: past }))).toBe(400);
    expect(status(() => createReservation(db, null, { name: " ", phone: "555", partySize: 2, at: future() }))).toBe(400);
    expect(status(() => createReservation(db, null, { name: "Ana", phone: "555", partySize: 0, at: future() }))).toBe(400);
    expect(status(() => listReservations(db, null))).toBe(401);
  });
  it("assign keeps it booked and reserves the table; seat occupies it", () => {
    let { db, data } = book(seedDb());
    const assigned = updateReservation(db, "staff", data.id, { action: "assign", tableId: T2 });
    expect(assigned.data.status).toBe("booked");
    expect(tableStatus(assigned.db, T2)).toBe("reserved");
    const seated = updateReservation(assigned.db, "staff", data.id, { action: "seat" });
    expect(seated.data.status).toBe("seated");
    expect(tableStatus(seated.db, T2)).toBe("occupied");
    db = seated.db;
    expect(status(() => updateReservation(db, "staff", data.id, { action: "cancel" }))).toBe(400);
    expect(status(() => updateReservation(db, "staff", data.id, { action: "seat" }))).toBe(400);
  });
  it("cancel frees a table that is still only reserved", () => {
    const { db, data } = book(seedDb());
    const assigned = updateReservation(db, "staff", data.id, { action: "assign", tableId: T2 }).db;
    const cancelled = updateReservation(assigned, "staff", data.id, { action: "cancel" });
    expect(cancelled.data.status).toBe("cancelled");
    expect(tableStatus(cancelled.db, T2)).toBe("free");
  });
  it("party size is not checked against seats", () => {
    const db = seedDb();
    const big = createReservation(db, null, { name: "Ana", phone: "555", partySize: 20, at: future() });
    expect(updateReservation(big.db, "staff", big.data.id, { action: "assign", tableId: T1 }).data.tableId).toBe(T1);
  });
});

describe("staff accounts", () => {
  const input = { name: "Sam", email: "sam@example.com", password: "secret-pass" };
  it("only an admin lists or creates staff; the role is always staff; no password is kept", () => {
    const db = seedDb();
    expect(status(() => listStaff(db, "staff"))).toBe(403);
    expect(status(() => listStaff(db, null))).toBe(401);
    expect(status(() => createStaff(db, "staff", input))).toBe(403);
    const made = createStaff(db, "admin", { ...input, role: "admin" } as typeof input);
    expect(made.data.role).toBe("staff");
    expect(JSON.stringify(made.db)).not.toContain("secret-pass");
    expect(status(() => createStaff(made.db, "admin", input))).toBe(400);
  });
});
