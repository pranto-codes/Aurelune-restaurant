import { useState, type FormEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createOrder, listFreeTables, listMenu } from "@/lib/restaurant/api";
import { money } from "@/lib/restaurant/format";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";
import type { MenuItem, Order } from "@/lib/restaurant/types";
import { EmptyState, ErrorState, LoadingState } from "./states";

/** The same order form for guests on /order and for staff on the orders page. */
export function OrderForm() {
  const read = useRead((db) => ({
    tables: listFreeTables(db),
    menu: listMenu(db, { availableOnly: true }),
  }));
  const [tableId, setTableId] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ order: Order; tableName: string } | null>(null);

  if (read.status === "loading") return <LoadingState label="Loading tables and menu" />;
  if (read.status === "error") return <ErrorState message={read.error} />;
  const { tables, menu } = read.data;

  if (done) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center" role="status">
        <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Order sent
        </p>
        <h2 className="mt-2 text-4xl font-semibold">Table {done.tableName}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Order id <span className="font-mono text-foreground">{done.order.id}</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Total {money(done.order.total)}</p>
        <Button className="mt-6" variant="outline" onClick={() => setDone(null)}>
          Send another order
        </Button>
      </div>
    );
  }

  const lines = menu.filter((m) => (qty[m.id] ?? 0) > 0);
  const total = lines.reduce((sum, m) => sum + (qty[m.id] ?? 0) * m.price, 0);

  function change(item: MenuItem, delta: number) {
    setQty((q) => ({ ...q, [item.id]: Math.max(0, (q[item.id] ?? 0) + delta) }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const order = call((db, actor) =>
        createOrder(db, actor, {
          tableId,
          items: lines.map((m) => ({ menuItemId: m.id, qty: qty[m.id] ?? 0 })),
        }),
      );
      const tableName = tables.find((t) => t.id === tableId)?.name ?? "";
      setDone({ order, tableName });
      setQty({});
      setTableId("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const byCategory = new Map<string, MenuItem[]>();
  for (const m of menu) byCategory.set(m.category, [...(byCategory.get(m.category) ?? []), m]);

  return (
    <form onSubmit={submit} className="space-y-8">
      <fieldset>
        <legend className="mb-3 font-display text-2xl font-semibold">1. Choose a free table</legend>
        {tables.length === 0 ? (
          <EmptyState title="No free tables">Every table is taken right now.</EmptyState>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tables.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tableId === t.id}
                onClick={() => setTableId(t.id)}
                className={`min-w-16 rounded-md border px-4 py-3 text-sm font-semibold transition-colors ${
                  tableId === t.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-accent"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-2xl font-semibold">2. Pick your items</legend>
        {menu.length === 0 ? (
          <EmptyState title="Nothing to order">No menu items are available right now.</EmptyState>
        ) : (
          <div className="space-y-6">
            {[...byCategory.entries()].map(([category, items]) => (
              <div key={category}>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground [font-family:var(--font-sans)]">
                  {category}
                </h3>
                <ul className="divide-y rounded-lg border bg-card">
                  {items.map((m) => (
                    <li
                      key={m.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {m.photo ? (
                          <figure className="w-16 shrink-0">
                            <img
                              src={m.photo.src}
                              alt={m.name}
                              loading="lazy"
                              className="h-14 w-16 rounded-md object-cover"
                            />
                          </figure>
                        ) : null}
                        <div className="min-w-0">
                          <p className="font-medium">{m.name}</p>
                          <p className="text-sm text-muted-foreground">{money(m.price)}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label={`Remove one ${m.name}`}
                          disabled={(qty[m.id] ?? 0) === 0}
                          onClick={() => change(m, -1)}
                        >
                          <Minus />
                        </Button>
                        <span
                          className="w-6 text-center font-semibold tabular-nums"
                          aria-label={`${m.name} quantity`}
                        >
                          {qty[m.id] ?? 0}
                        </span>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label={`Add one ${m.name}`}
                          onClick={() => change(m, 1)}
                        >
                          <Plus />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-3 font-display text-2xl font-semibold">3. Payment method</legend>
        <div className="rounded-lg border border-primary/40 bg-primary/5 p-4">
          <p className="font-semibold">Pay at the restaurant</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Your order will be sent unpaid. No payment is collected on this page.
          </p>
        </div>
        <div className="rounded-lg border bg-muted/30 p-4">
          <p className="font-semibold">Online checkout — coming soon</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Planned methods: cards with Stripe, plus bKash, Nagad, and supported bank methods
            through SSLCOMMERZ. Online payments are not active yet.
          </p>
        </div>
      </fieldset>

      {error ? <ErrorState message={error} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card px-4 py-4">
        <p className="text-sm text-muted-foreground">
          Total{" "}
          <span className="ml-1 text-xl font-semibold text-foreground tabular-nums">
            {money(total)}
          </span>
        </p>
        <Button type="submit" size="lg">
          Send order
        </Button>
      </div>
    </form>
  );
}
