import type {
  CashRegister,
  Db,
  DiscountRecord,
  Expense,
  FoodReview,
  GiftCard,
  Membership,
  MenuItem,
  PaymentRecord,
  Refund,
  RestaurantTable,
  SalaryRecord,
} from "./types";
import { MENU_PHOTOS_BY_CATEGORY } from "./menu-photos";

const menu: Omit<MenuItem, "id">[] = [
  {
    name: "Charred corn ribs",
    description: "Smoked chilli butter, lime",
    price: 7.5,
    category: "Starters & Appetizers",
    available: true,
  },
  {
    name: "Golden arancini",
    description: "Three pieces, roast garlic aioli",
    price: 8,
    category: "Starters & Appetizers",
    available: true,
  },
  {
    name: "Burrata & blistered tomato",
    description: "Basil oil, grilled sourdough",
    price: 9.5,
    category: "Starters & Appetizers",
    available: true,
  },
  {
    name: "Wood-fired half chicken",
    description: "Saffron yoghurt, pickled onion",
    price: 18,
    category: "Main Course",
    available: true,
  },
  {
    name: "Smoked short rib",
    description: "Twelve-hour beef, bone marrow jus",
    price: 24.5,
    category: "Main Course",
    available: true,
  },
  {
    name: "Coal-roasted aubergine",
    description: "Tahini, pomegranate, flatbread",
    price: 15,
    category: "Main Course",
    available: true,
  },
  {
    name: "Grilled sea bass",
    description: "Fennel, lemon, brown butter",
    price: 21,
    category: "Main Course",
    available: false,
  },
  {
    name: "Burnt honey cheesecake",
    description: "Sea salt, pistachio crumb",
    price: 7,
    category: "Desserts",
    available: true,
  },
  {
    name: "Cardamom rice pudding",
    description: "Rose syrup, toasted almond",
    price: 6,
    category: "Desserts",
    available: true,
  },
  {
    name: "Smoked lemonade",
    description: "Charred lemon, thyme",
    price: 4,
    category: "Drinks & Beverages",
    available: true,
  },
  {
    name: "Saffron chai",
    description: "Milk tea, cardamom, saffron",
    price: 3.5,
    category: "Drinks & Beverages",
    available: true,
  },
  {
    name: "Sparkling water",
    description: "",
    price: 2.5,
    category: "Drinks & Beverages",
    available: true,
  },
];

const menuAdditions: [string, [string, number][]][] = [
  [
    "Starters & Appetizers",
    [
      ["Chicken Lollipop", 320],
      ["Crispy Chicken Wings", 280],
      ["Chicken Spring Rolls", 180],
      ["Chicken Cheese Balls", 220],
      ["French Fries", 150],
      ["Chicken Nuggets", 200],
      ["Garlic Bread", 160],
      ["Chicken Pakora", 220],
      ["Fish Fingers", 280],
      ["Fried Calamari", 450],
    ],
  ],
  [
    "Main Course",
    [
      ["Grilled Chicken Steak", 550],
      ["Chicken Parmesan", 480],
      ["Beef Steak", 750],
      ["Chicken Curry", 280],
      ["Beef Bhuna", 380],
      ["Chicken Shashlik", 350],
      ["Grilled Fish Fillet", 480],
      ["Chicken Alfredo", 420],
      ["Beef Stroganoff", 550],
      ["Mixed Grill Platter", 850],
    ],
  ],
  [
    "Fried Rice & Rice Dishes",
    [
      ["Chicken Fried Rice", 280],
      ["Thai Mixed Fried Rice", 350],
      ["Egg Fried Rice", 200],
      ["Beef Fried Rice", 350],
      ["Prawn Fried Rice", 420],
      ["Vegetable Fried Rice", 180],
      ["Special Mixed Fried Rice", 400],
      ["Chicken Schezwan Fried Rice", 320],
      ["Nasi Goreng", 350],
      ["Steamed Rice", 100],
    ],
  ],
  [
    "Noodles & Pasta",
    [
      ["Chicken Chow Mein", 280],
      ["Beef Chow Mein", 350],
      ["Seafood Noodles", 420],
      ["Vegetable Noodles", 200],
      ["Spaghetti Bolognese", 380],
      ["Chicken Alfredo Pasta", 420],
      ["Creamy Mushroom Pasta", 350],
      ["Arrabbiata Pasta", 320],
      ["Chicken Carbonara", 450],
      ["Mixed Hakka Noodles", 380],
    ],
  ],
  [
    "Burgers & Sandwiches",
    [
      ["Classic Beef Burger", 280],
      ["Crispy Chicken Burger", 220],
      ["Double Cheese Burger", 380],
      ["BBQ Chicken Burger", 280],
      ["Spicy Zinger Burger", 250],
      ["Mushroom Swiss Burger", 350],
      ["Club Sandwich", 280],
      ["Grilled Chicken Sandwich", 250],
      ["Chicken Sub Sandwich", 280],
      ["Beef Cheese Sandwich", 320],
    ],
  ],
  [
    "Pizza",
    [
      ["Margherita Pizza", 450],
      ["Pepperoni Pizza", 650],
      ["BBQ Chicken Pizza", 580],
      ["Chicken Cheese Pizza", 520],
      ["Beef Pizza", 600],
      ["Seafood Pizza", 750],
      ["Four Cheese Pizza", 650],
      ["Hawaiian Pizza", 580],
      ["Mexican Spicy Pizza", 600],
      ["Special Supreme Pizza", 750],
    ],
  ],
  [
    "Soup & Salad",
    [
      ["Thai Soup", 220],
      ["Chicken Corn Soup", 180],
      ["Cream of Mushroom Soup", 250],
      ["Hot & Sour Soup", 220],
      ["Sweet Corn Vegetable Soup", 180],
      ["Caesar Salad", 280],
      ["Greek Salad", 300],
      ["Grilled Chicken Salad", 350],
      ["Garden Fresh Salad", 180],
      ["Seafood Salad", 450],
    ],
  ],
  [
    "Desserts",
    [
      ["Chocolate Lava Cake", 250],
      ["New York Cheesecake", 280],
      ["Chocolate Brownie", 180],
      ["Tiramisu", 320],
      ["Vanilla Ice Cream", 120],
      ["Chocolate Mousse", 220],
      ["Red Velvet Cake", 250],
      ["Caramel Pudding", 120],
      ["Apple Pie", 220],
      ["Chocolate Fudge Cake", 250],
    ],
  ],
  [
    "Drinks & Beverages",
    [
      ["Fresh Mango Juice", 180],
      ["Fresh Orange Juice", 200],
      ["Strawberry Milkshake", 220],
      ["Chocolate Milkshake", 220],
      ["Vanilla Milkshake", 180],
      ["Iced Coffee", 180],
      ["Cold Coffee", 200],
      ["Lemon Mint Mojito", 150],
      ["Fresh Lime Soda", 120],
      ["Soft Drinks", 60],
    ],
  ],
  [
    "Special Platters & Combos",
    [
      ["Chicken Steak Combo", 650],
      ["Chinese Special Combo", 450],
      ["Fried Chicken Meal", 350],
      ["BBQ Chicken Platter", 650],
      ["Mixed Grill Platter", 950],
      ["Beef Steak Combo", 850],
      ["Seafood Platter", 1100],
      ["Family Meal Box", 1500],
      ["Executive Lunch Combo", 400],
      ["Special Chef's Platter", 1200],
    ],
  ],
];

const seats = [2, 2, 4, 4, 4, 6, 6, 8];

/** Example data for a first visit. Replace with the restaurant's real menu and tables. */
export function seedDb(): Db {
  const additions = menuAdditions.flatMap(([category, items]) =>
    items.map(([name, price]) => ({
      name,
      description: "",
      price,
      category,
      available: true,
    })),
  );
  const photoIndexes = new Map<string, number>();
  const menuItems: MenuItem[] = [...menu, ...additions].map((m, i) => {
    const id = `seed-menu-${i + 1}`;
    const photos = MENU_PHOTOS_BY_CATEGORY[m.category] ?? [];
    const photoIndex = photoIndexes.get(m.category) ?? 0;
    photoIndexes.set(m.category, photoIndex + 1);
    const src = photos.length ? photos[photoIndex % photos.length] : undefined;
    return { id, ...m, ...(src ? { photo: { src } } : {}) };
  });
  const tables: RestaurantTable[] = seats.map((s, i) => ({
    id: `seed-table-${i + 1}`,
    name: `T${i + 1}`,
    seats: s,
    status: "free",
  }));
  const foodReviews: FoodReview[] = [
    {
      id: "seed-review-1",
      menuItemId: "seed-menu-4",
      name: "Nadia",
      rating: 5,
      comment: "Tender, smoky, and exactly the kind of plate you keep talking about.",
      createdAt: "2026-10-18T18:30:00.000Z",
    },
    {
      id: "seed-review-2",
      menuItemId: "seed-menu-8",
      name: "Farhan",
      rating: 5,
      comment: "The burnt honey cheesecake was rich without being too heavy.",
      createdAt: "2026-10-21T19:10:00.000Z",
    },
  ];
  const memberships: Membership[] = [
    { id: "member-1", name: "Asha Rahman", phone: "01700000001", points: 1850, tier: "Gold", joinedAt: "2025-09-12T10:00:00.000Z" },
    { id: "member-2", name: "Imran Hossain", phone: "01700000002", points: 820, tier: "Silver", joinedAt: "2026-01-20T10:00:00.000Z" },
  ];
  const giftCards: GiftCard[] = [
    { id: "gift-1", code: "AUR-5H82-K9", initialBalance: 5000, balance: 3200, status: "active", issuedAt: "2026-12-12T10:00:00.000Z" },
  ];
  const expenses: Expense[] = [
    { id: "expense-1", description: "Produce and dairy delivery", category: "Ingredients", amount: 12500, date: "2026-12-28", paidBy: "Admin" },
  ];
  const refunds: Refund[] = [];
  const salaries: SalaryRecord[] = [
    { id: "salary-1", employeeName: "Demo Staff", month: "2026-12", gross: 30000, deductions: 1500, net: 28500, status: "pending" },
  ];
  const payments: PaymentRecord[] = [];
  const discounts: DiscountRecord[] = [
    { id: "discount-1", orderId: "seed-order-welcome", description: "Welcome membership discount", amount: 350, createdAt: "2026-12-28T18:30:00.000Z" },
  ];
  const cashRegisters: CashRegister[] = [
    { id: "register-1", date: "2026-12-28", openingCash: 5000, cashSales: 18000, cashOut: 2300, closingCash: 20700, reconciled: true },
  ];
  return {
    menuItems,
    tables,
    orders: [],
    reservations: [],
    users: [{ id: "seed-admin", name: "Demo Admin", email: "admin@example.com", role: "admin" }],
    wishlistMenuItemIds: [],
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
}
