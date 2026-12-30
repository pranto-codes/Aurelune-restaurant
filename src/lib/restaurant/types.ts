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

export interface FoodReview {
  id: string;
  menuItemId: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type MembershipTier = "Bronze" | "Silver" | "Gold";

export interface Membership {
  id: string;
  name: string;
  phone: string;
  points: number;
  tier: MembershipTier;
  joinedAt: string;
}

export interface GiftCard {
  id: string;
  code: string;
  initialBalance: number;
  balance: number;
  status: "active" | "redeemed";
  issuedAt: string;
}

export interface Expense {
  id: string;
  description: string;
  category: string;
  amount: number;
  date: string;
  paidBy: string;
}

export interface Refund {
  id: string;
  orderId: string;
  amount: number;
  reason: string;
  method: "cash" | "card";
  createdAt: string;
}

export interface SalaryRecord {
  id: string;
  employeeName: string;
  month: string;
  gross: number;
  deductions: number;
  net: number;
  status: "pending" | "paid";
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  method: "cash" | "card";
  amount: number;
  paidAt: string;
  reconciled: boolean;
}

export interface DiscountRecord {
  id: string;
  orderId: string;
  description: string;
  amount: number;
  createdAt: string;
}

export interface CashRegister {
  id: string;
  date: string;
  openingCash: number;
  cashSales: number;
  cashOut: number;
  closingCash: number;
  reconciled: boolean;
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
  wishlistMenuItemIds: string[];
  foodReviews: FoodReview[];
  memberships: Membership[];
  giftCards: GiftCard[];
  expenses: Expense[];
  refunds: Refund[];
  salaries: SalaryRecord[];
  payments: PaymentRecord[];
  discounts: DiscountRecord[];
  cashRegisters: CashRegister[];
}
