import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { OrderCard } from "@/components/restaurant/order-card";
import { EmptyState, ErrorState, LoadingState, PageHeading } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { listAllTables, listOrders, updateOrderStatus } from "@/lib/restaurant/api";
import { money } from "@/lib/restaurant/format";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";

export const Route = createFileRoute("/dashboard/bills")({
  component: BillsPage,
});

function BillsPage() {
  const read = useRead((db, actor) => ({
    orders: listOrders(db, actor).filter((o) => o.status === "served"),
    tables: listAllTables(db, actor),
  }));

  function pay(id: string) {
    try {
      const o = call((db, actor) => updateOrderStatus(db, actor, id, "paid"));
      toast.success(`Bill of ${money(o.total)} marked paid. The table is free.`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeading title="Bills">
        Served orders waiting to be paid. Payment is taken in person; this only records it.
      </PageHeading>
      {read.status === "loading" ? <LoadingState label="Loading bills" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" && read.data.orders.length === 0 ? (
        <EmptyState title="No bills to close">Orders appear here once they are served.</EmptyState>
      ) : null}
      {read.status === "ready" && read.data.orders.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {read.data.orders.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              tableName={read.data.tables.find((t) => t.id === o.tableId)?.name ?? "?"}
            >
              <Button size="sm" onClick={() => pay(o.id)}>
                Mark paid
              </Button>
            </OrderCard>
          ))}
        </div>
      ) : null}
    </>
  );
}
