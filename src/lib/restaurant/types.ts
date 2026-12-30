export type Role = "admin" | "staff";
/** Who is making a call: a signed-in role, or null for a guest. */
export type Actor = Role | null;

export type TableStatus = "free" | "occupied" | "reserved";
export type OrderStatus = "open" | "preparing" | "served" | "paid" | "cancelled";
export type ReservationStatus = "booked" | "seated" | "cancelled";

export const TABLE_STATUSES: readonly TableStatus[] = ["free", "occupied", "reserved"];
export const ORDER_STATUSES: readonly OrderStatus[] = [
  "open",
  "preparing",
  "served",
  "paid",
  "cancelled",
];

export interface MenuPhoto {
  src: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available: boolean;
  photo?: MenuPhoto;
}

export interface RestaurantTable {
  id: string;
  name: string;
  seats: number;
  status: TableStatus;
}

export interface OrderLine {
  menuItemId: string;
  name: string;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  tableId: string;
  items: OrderLine[];
  status: OrderStatus;
  subtotal: number;
  total: number;
  paidAt?: string;
  createdAt: string;
}

export interface Reservation {
  id: string;
  name: string;
  phone: string;
  partySize: number;
  at: string;
  tableId?: string;
  status: ReservationStatus;
  createdAt: string;
}

/** Staff list entry. Passwords are never stored or returned. */
export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Db {
  menuItems: MenuItem[];
  tables: RestaurantTable[];
  orders: Order[];
  reservations: Reservation[];
  users: StaffUser[];
}
