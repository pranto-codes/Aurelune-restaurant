import { createFileRoute } from "@tanstack/react-router";
import { GuestShell } from "@/components/restaurant/guest-shell";
import { OrderForm } from "@/components/restaurant/order-form";
import { PageHeading } from "@/components/restaurant/states";
import { RESTAURANT_NAME } from "@/lib/restaurant/format";

export const Route = createFileRoute("/order")({
  head: () => ({
    meta: [
      { title: `Order from your table — ${RESTAURANT_NAME}` },
      { name: "description", content: "Choose your table, pick your dishes and send the order to the kitchen." },
      { property: "og:title", content: `Order from your table — ${RESTAURANT_NAME}` },
      { property: "og:description", content: "Choose your table, pick your dishes and send the order to the kitchen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  return (
    <GuestShell>
      <div className="mx-auto max-w-3xl">
        <PageHeading title="Order from your table">
          Choose your table and what you'd like. You pay your server at the end.
        </PageHeading>
        <OrderForm />
      </div>
    </GuestShell>
  );
}
