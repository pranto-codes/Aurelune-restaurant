// The one place the app reads and writes saved data. Everything is kept in this
// browser for now; moving to a real database later only changes this file.
import { useSyncExternalStore } from "react";
import { ApiError, type Result } from "./api";
import { seedDb } from "./seed";
import type { Actor, Db, Role } from "./types";

const DB_KEY = "restaurant-db-v1";
const SESSION_KEY = "restaurant-session-v1";
const LEGACY_CATEGORIES: Record<string, string> = {
  starters: "Starters & Appetizers",
  mains: "Main Course",
  desserts: "Desserts",
  drinks: "Drinks & Beverages",
};

export interface Session {
  role: Role;
  name: string;
}

interface State {
  ready: boolean;
  db: Db | null;
  error: string | null;
  session: Session | null;
}

const SERVER_STATE: State = { ready: false, db: null, error: null, session: null };
let state: State = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function readAll(): State {
  let session: Session | null = null;
  try {
    const rawSession = window.localStorage.getItem(SESSION_KEY);
    if (rawSession) {
      const parsed = JSON.parse(rawSession) as Partial<Session>;
      if (parsed.role === "admin" || parsed.role === "staff") {
        session = { role: parsed.role, name: parsed.name ?? parsed.role };
      }
    }
    const raw = window.localStorage.getItem(DB_KEY);
    let db: Db;
    if (raw) {
      db = JSON.parse(raw) as Db;
      const seededItems = seedDb().menuItems;
      const seededById = new Map(seededItems.map((item) => [item.id, item]));
      let changed = false;
      const wishlistMenuItemIds = db.wishlistMenuItemIds ?? [];
      const foodReviews = db.foodReviews ?? seedDb().foodReviews;
      const memberships = db.memberships ?? seedDb().memberships;
      const giftCards = db.giftCards ?? seedDb().giftCards;
      const expenses = db.expenses ?? seedDb().expenses;
      const refunds = db.refunds ?? seedDb().refunds;
      const salaries = db.salaries ?? seedDb().salaries;
      const payments = db.payments ?? seedDb().payments;
      const discounts = db.discounts ?? seedDb().discounts;
      const cashRegisters = db.cashRegisters ?? seedDb().cashRegisters;
      if (
        db.wishlistMenuItemIds === undefined ||
        db.foodReviews === undefined ||
        db.memberships === undefined ||
        db.giftCards === undefined ||
        db.expenses === undefined ||
        db.refunds === undefined ||
        db.salaries === undefined ||
        db.payments === undefined ||
        db.discounts === undefined ||
        db.cashRegisters === undefined
      ) changed = true;
      const menuItems = db.menuItems.map((item) => {
        const category = LEGACY_CATEGORIES[item.category.toLowerCase()] ?? item.category;
        const photo = item.photo ?? seededById.get(item.id)?.photo;
        if (category === item.category && photo === item.photo) return item;
        changed = true;
        return { ...item, category, ...(photo ? { photo } : {}) };
      });
      const existingMenuIds = new Set(db.menuItems.map((item) => item.id));
      const newSeedItems = seededItems.filter((item) => !existingMenuIds.has(item.id));
      if (changed || newSeedItems.length > 0) {
        db = {
          ...db,
          menuItems: [...menuItems, ...newSeedItems],
          wishlistMenuItemIds,
          foodReviews,
          memberships,
          giftCards,
          expenses,
          refunds,
          salaries,
          payments,
          discounts,
          cashRegisters,
        };
        window.localStorage.setItem(DB_KEY, JSON.stringify(db));
      }
    } else {
      db = seedDb();
      window.localStorage.setItem(DB_KEY, JSON.stringify(db));
    }
    return { ready: true, db, error: null, session };
  } catch {
    return {
      ready: true,
      db: null,
      error: "We couldn't load the restaurant's data in this browser.",
      session,
    };
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = readAll();
  window.addEventListener("storage", (e) => {
    if (e.key === DB_KEY || e.key === SESSION_KEY) {
      state = readAll();
      emit();
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): State {
  load();
  return state;
}

function getServerSnapshot(): State {
  return SERVER_STATE;
}

function useStore(): State {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export type Read<T> =
  { status: "loading" } | { status: "error"; error: string } | { status: "ready"; data: T };

/** Read data through an api function, with loading and error states. */
export function useRead<T>(fn: (db: Db, actor: Actor) => T): Read<T> {
  const s = useStore();
  if (!s.ready) return { status: "loading" };
  if (!s.db) return { status: "error", error: s.error ?? "Something went wrong." };
  try {
    return { status: "ready", data: fn(s.db, s.session?.role ?? null) };
  } catch (e) {
    return { status: "error", error: errorMessage(e) };
  }
}

/** Run an api function that changes data, and save the result. Throws ApiError on failure. */
export function call<T>(fn: (db: Db, actor: Actor) => Result<T>): T {
  load();
  if (!state.db) throw new ApiError(500, state.error ?? "The restaurant's data is not loaded.");
  const result = fn(state.db, state.session?.role ?? null);
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(result.db));
  } catch {
    throw new ApiError(500, "We couldn't save this change in this browser.");
  }
  state = { ...state, db: result.db };
  emit();
  return result.data;
}

export function useSession(): { ready: boolean; session: Session | null } {
  const s = useStore();
  return { ready: s.ready, session: s.session };
}

export function signInDemo(role: Role) {
  load();
  const session: Session = { role, name: role === "admin" ? "Demo Admin" : "Demo Staff" };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  state = { ...state, session };
  emit();
}

export function signOut() {
  load();
  window.localStorage.removeItem(SESSION_KEY);
  state = { ...state, session: null };
  emit();
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong.";
}
