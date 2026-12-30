import { describe, expect, it } from "vitest";
import {
  ApiError,
  addExpense,
  addLoyaltyPoints,
  createMenuItem,
  createOrder,
  createReservation,
  createStaff,
  createTable,
  createFoodReview,
  issueGiftCard,
  joinMembership,
  listFreeTables,
  listMenu,
  listOrders,
  listReservations,
  listStaff,
  listWishlist,
  toggleWishlist,
  updateMenuItem,
  updateOrderStatus,
  updateReservation,
  updateTableStatus,
} from "@/lib/restaurant/api";
import { seedDb } from "@/lib/restaurant/seed";
import { dateTime, money, shortId } from "@/lib/restaurant/format";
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
  return createOrder(db, null, {
    tableId,
    items: [
      { menuItemId: ITEM, qty: 2 },
      { menuItemId: ITEM2, qty: 1 },
    ],
  });
}

const future = () => new Date(Date.now() + 86_400_000).toISOString();

describe("format and seed helpers", () => {
  it("formats money and short ids safely", () => {
    expect(money(7)).toBe("৳7");
    expect(money(7.5)).toBe("৳7.5");
    expect(money(1100)).toBe("৳1,100");
    expect(money(Number.NaN)).toBe("৳0");
    expect(money(Number.POSITIVE_INFINITY)).toBe("৳0");
    expect(shortId("seed-menu-123456")).toBe("123456");
    expect(shortId("")).toBe("");
  });

  it("does not render an invalid date as a browser locale string", () => {
    expect(dateTime("not-a-date")).toBe("Invalid date");
  });

  it("returns independent seeded menu and table records", () => {
    const first = seedDb();
    const second = seedDb();
    first.menuItems[0].name = "Changed";
    first.tables[0].name = "Changed";

    expect(second.menuItems[0].name).toBe("Charred corn ribs");
    expect(second.tables[0].name).toBe("T1");
  });

  it("seeds the full requested menu with BDT prices and distinct combo pricing", () => {
    const items = seedDb().menuItems;

    expect(items).toHaveLength(112);
    expect(items.find((item) => item.name === "Family Meal Box")?.price).toBe(1500);
    expect(
      items.find((item) => item.name === "Mixed Grill Platter" && item.category === "Main Course")
        ?.price,
    ).toBe(850);
    expect(
      items.find(
        (item) =>
          item.name === "Mixed Grill Platter" && item.category === "Special Platters & Combos",
      )?.price,
    ).toBe(950);
    expect(new Set(items.map((item) => item.category)).size).toBe(10);
    expect(items.every((item) => item.photo?.src)).toBe(true);
    for (const category of new Set(items.map((item) => item.category))) {
      const categoryItems = items.filter((item) => item.category === category);
      expect(new Set(categoryItems.map((item) => item.photo?.src)).size).toBe(categoryItems.length);
    }
  });
});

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
    expect(
      status(() =>
        createMenuItem(db, "admin", { name: "", price: 5, category: "x", available: true }),
      ),
    ).toBe(400);
    expect(
      status(() =>
        createMenuItem(db, "admin", { name: "A", price: 0, category: "x", available: true }),
      ),
    ).toBe(400);
  });
});

describe("wishlist and food reviews", () => {
  it("guests can save, remove, and review menu items", () => {
    const db = seedDb();
    const saved = toggleWishlist(db, null, ITEM);
    expect(saved.data).toEqual([ITEM]);
    expect(listWishlist(saved.db).map((item) => item.id)).toEqual([ITEM]);

    const removed = toggleWishlist(saved.db, null, ITEM);
    expect(removed.data).toEqual([]);

    const reviewed = createFoodReview(db, null, {
      menuItemId: ITEM,
      name: "Asha",
      rating: 5,
      comment: "Bright and smoky.",
    });
    expect(reviewed.data.name).toBe("Asha");
    expect(reviewed.data.rating).toBe(5);
  });

  it("rejects invalid review content", () => {
    const db = seedDb();
    expect(status(() =>
      createFoodReview(db, null, { menuItemId: "missing", name: "Asha", rating: 5, comment: "Great" }),
    )).toBe(400);
    expect(status(() =>
      createFoodReview(db, null, { menuItemId: ITEM, name: "", rating: 5, comment: "Great" }),
    )).toBe(400);
    expect(status(() =>
      createFoodReview(db, null, { menuItemId: ITEM, name: "Asha", rating: 6, comment: "Great" }),
    )).toBe(400);
  });
});

describe("memberships, gift cards and expenses", () => {
  it("joins membership tiers and adds loyalty points", () => {
    const db = seedDb();
    const member = joinMembership(db, null, { name: "Tahmina", phone: "01700000099" }).data;
    expect(member.tier).toBe("Bronze");

    const gold = addLoyaltyPoints({ ...db, memberships: [member] }, "staff", member.id, 1600).data;
    expect(gold.points).toBe(1600);
    expect(gold.tier).toBe("Gold");
  });

  it("issues a gift card and records an expense", () => {
    const db = seedDb();
    const card = issueGiftCard(db, "staff", { initialBalance: 1000 }).data;
    expect(card.balance).toBe(1000);
    expect(card.code).toMatch(/^AUR-/);

    const expense = addExpense(db, "staff", {
      description: "Cleaning supplies",
      category: "Operations",
      amount: 750,
      date: "2026-12-30",
      paidBy: "Staff",
    }).data;
    expect(expense.amount).toBe(750);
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
    const order = orderFor(seedDb());
    let db = order.db;
    const data = order.data;
    db = updateMenuItem(db, "admin", ITEM, { price: 99 }).db;
    expect(db.orders.find((o) => o.id === data.id)?.items[0]?.price).toBe(7.5);
  });
  it("rejects a non-free table, an empty list, a bad qty, and an unavailable item", () => {
    const db = seedDb();
    const taken = orderFor(db).db;
    expect(status(() => orderFor(taken))).toBe(400);
    expect(status(() => createOrder(db, null, { tableId: T1, items: [] }))).toBe(400);
    expect(
      status(() => createOrder(db, null, { tableId: T1, items: [{ menuItemId: ITEM, qty: 0 }] })),
    ).toBe(400);
    expect(
      status(() =>
        createOrder(db, null, { tableId: T1, items: [{ menuItemId: "seed-menu-7", qty: 1 }] }),
      ),
    ).toBe(400);
  });
  it("rejects a second active order even when the table was set back to free", () => {
    let { db } = orderFor(seedDb());
    db = updateTableStatus(db, "staff", T1, "free").db;
    expect(status(() => orderFor(db))).toBe(400);
  });
  it("moves open → preparing → served → paid and nothing else", () => {
    const order = orderFor(seedDb());
    let db = order.db;
    const data = order.data;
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
    expect(
      status(() =>
        createReservation(db, null, { name: "Ana", phone: "555", partySize: 2, at: past }),
      ),
    ).toBe(400);
    expect(
      status(() =>
        createReservation(db, null, { name: " ", phone: "555", partySize: 2, at: future() }),
      ),
    ).toBe(400);
    expect(
      status(() =>
        createReservation(db, null, { name: "Ana", phone: "555", partySize: 0, at: future() }),
      ),
    ).toBe(400);
    expect(status(() => listReservations(db, null))).toBe(401);
  });
  it("assign keeps it booked and reserves the table; seat occupies it", () => {
    const booking = book(seedDb());
    let db = booking.db;
    const data = booking.data;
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
    const big = createReservation(db, null, {
      name: "Ana",
      phone: "555",
      partySize: 20,
      at: future(),
    });
    expect(
      updateReservation(big.db, "staff", big.data.id, { action: "assign", tableId: T1 }).data
        .tableId,
    ).toBe(T1);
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
