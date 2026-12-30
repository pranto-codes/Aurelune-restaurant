import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/restaurant/types";

describe("restaurant store seed migration", () => {
  it("adds new seed menu items while preserving saved items and edits", async () => {
    vi.resetModules();
    const values = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });
    const savedDb: Db = {
      menuItems: [
        {
          id: "seed-menu-1",
          name: "Edited corn",
          description: "Saved description",
          price: 11,
          category: "starters",
          available: true,
        },
        {
          id: "custom-menu-1",
          name: "Seasonal special",
          description: "",
          price: 500,
          category: "Seasonal",
          available: true,
        },
      ],
      tables: [],
      orders: [],
      reservations: [],
      users: [],
      wishlistMenuItemIds: [],
      foodReviews: [],
    };
    window.localStorage.setItem("restaurant-db-v1", JSON.stringify(savedDb));

    const { useRead } = await import("@/lib/restaurant/store");

    function StoreSnapshot() {
      const read = useRead((db) => db);
      return <output>{read.status === "ready" ? read.data.menuItems.length : read.status}</output>;
    }

    render(<StoreSnapshot />);

    expect(await screen.findByText("113")).toBeInTheDocument();
    const persisted = JSON.parse(window.localStorage.getItem("restaurant-db-v1") ?? "null") as Db;
    expect(persisted.menuItems.find((item) => item.id === "seed-menu-1")).toMatchObject({
      name: "Edited corn",
      price: 11,
      category: "Starters & Appetizers",
    });
    expect(persisted.menuItems.find((item) => item.id === "seed-menu-1")?.photo?.src).toContain(
      "images.unsplash.com",
    );
    expect(persisted.menuItems.find((item) => item.id === "custom-menu-1")?.name).toBe(
      "Seasonal special",
    );
    expect(persisted.menuItems.find((item) => item.name === "Family Meal Box")?.price).toBe(1500);
  });
});
