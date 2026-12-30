import type { Db, MenuItem, RestaurantTable } from "./types";

const menu: Omit<MenuItem, "id">[] = [
  { name: "Charred corn ribs", description: "Smoked chilli butter, lime", price: 7.5, category: "starters", available: true },
  { name: "Saffron arancini", description: "Three pieces, roast garlic aioli", price: 8, category: "starters", available: true },
  { name: "Burrata & blistered tomato", description: "Basil oil, grilled sourdough", price: 9.5, category: "starters", available: true },
  { name: "Wood-fired half chicken", description: "Saffron yoghurt, pickled onion", price: 18, category: "mains", available: true },
  { name: "Smoked short rib", description: "Twelve-hour beef, bone marrow jus", price: 24.5, category: "mains", available: true },
  { name: "Coal-roasted aubergine", description: "Tahini, pomegranate, flatbread", price: 15, category: "mains", available: true },
  { name: "Grilled sea bass", description: "Fennel, lemon, brown butter", price: 21, category: "mains", available: false },
  { name: "Burnt honey cheesecake", description: "Sea salt, pistachio crumb", price: 7, category: "desserts", available: true },
  { name: "Cardamom rice pudding", description: "Rose syrup, toasted almond", price: 6, category: "desserts", available: true },
  { name: "Smoked lemonade", description: "Charred lemon, thyme", price: 4, category: "drinks", available: true },
  { name: "Saffron chai", description: "Milk tea, cardamom, saffron", price: 3.5, category: "drinks", available: true },
  { name: "Sparkling water", description: "", price: 2.5, category: "drinks", available: true },
];

const seats = [2, 2, 4, 4, 4, 6, 6, 8];

/** Example data for a first visit. Replace with the restaurant's real menu and tables. */
export function seedDb(): Db {
  const menuItems: MenuItem[] = menu.map((m, i) => ({ id: `seed-menu-${i + 1}`, ...m }));
  const tables: RestaurantTable[] = seats.map((s, i) => ({
    id: `seed-table-${i + 1}`,
    name: `T${i + 1}`,
    seats: s,
    status: "free",
  }));
  return {
    menuItems,
    tables,
    orders: [],
    reservations: [],
    users: [{ id: "seed-admin", name: "Demo Admin", email: "admin@example.com", role: "admin" }],
  };
}
