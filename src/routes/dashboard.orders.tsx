import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { OrderCard } from "@/components/restaurant/order-card";
import { OrderForm } from "@/components/restaurant/order-form";
import { EmptyState, ErrorState, LoadingState, PageHeading } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { ALLOWED_ORDER_MOVES, listAllTables, listOrders, updateOrderStatus } from "@/lib/restaurant/api";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";
import type { OrderStatus } from "@/lib/restaurant/types";

export const Route = createFileRoute("/dashboard/orders")({
  component: OrdersPage,
});

const MOVE_LABEL: Record<OrderStatus, string> = {
  open: "Reopen",
  preparing: "Start preparing",
  served: "Mark served",
  paid: "Mark paid",
  cancelled: "Cancel order",
};

function OrdersPage() {
  const [adding, setAdding] = useState(false);
  const read = useRead((db, actor) => ({
    orders: listOrders(db, actor),
    tables: listAllTables(db, actor),
  }));

  function move(id: string, status: OrderStatus) {
    try {
      const o = call((db, actor) => updateOrderStatus(db, actor, id, status));
      toast.success(`Order is now ${o.status}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title="Orders">Move each order through the kitchen.</PageHeading>
        <Button variant={adding ? "outline" : "default"} onClick={() => setAdding((a) => !a)}>
          {adding ? "Close new order" : "New order"}
        </Button>
      </div>

      {adding ? (
        <section aria-label="New order" className="mb-8 rounded-lg border bg-secondary/50 p-5">
          <OrderForm />
        </section>
      ) : null}

      {read.status === "loading" ? <LoadingState label="Loading orders" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" && read.data.orders.length === 0 ? (
        <EmptyState title="No orders yet">New orders from guests and staff appear here.</EmptyState>
      ) : null}
      {read.status === "ready" && read.data.orders.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {read.data.orders.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              tableName={read.data.tables.find((t) => t.id === o.tableId)?.name ?? "?"}
            >
              {ALLOWED_ORDER_MOVES[o.status].length > 0
                ? ALLOWED_ORDER_MOVES[o.status].map((next) => (
                    <Button
                      key={next}
                      size="sm"
                      variant={next === "cancelled" ? "outline" : "default"}
                      onClick={() => move(o.id, next)}
                    >
                      {MOVE_LABEL[next]}
                    </Button>
                  ))
                : null}
            </OrderCard>
          ))}
        </div>
      ) : null}
    </>
  );
}
