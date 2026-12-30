import { createFileRoute, Link } from "@tanstack/react-router";
import { GuestShell } from "@/components/restaurant/guest-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/restaurant/states";
import { listMenu } from "@/lib/restaurant/api";
import { money, RESTAURANT_NAME } from "@/lib/restaurant/format";
import { useRead } from "@/lib/restaurant/store";
import type { MenuItem } from "@/lib/restaurant/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `Menu — ${RESTAURANT_NAME}` },
      { name: "description", content: `Tonight's menu at ${RESTAURANT_NAME}, by course.` },
      { property: "og:title", content: `Menu — ${RESTAURANT_NAME}` },
      { property: "og:description", content: `Tonight's menu at ${RESTAURANT_NAME}, by course.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
  const read = useRead((db) => listMenu(db, { availableOnly: true }));

  return (
    <GuestShell>
      <div className="mb-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-brass">The menu</p>
        <h1 className="mt-3 text-6xl font-semibold text-primary sm:text-7xl">{RESTAURANT_NAME}</h1>
        <div className="mx-auto mt-6 h-px w-24 bg-brass" />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/reserve"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Reserve a table
          </Link>
          <Link
            to="/order"
            className="rounded-md border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
          >
            Order from your table
          </Link>
        </div>
      </div>

      {read.status === "loading" ? <LoadingState label="Loading the menu" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" && read.data.length === 0 ? (
        <EmptyState title="The menu is empty">Nothing is available right now.</EmptyState>
      ) : null}
      {read.status === "ready" && read.data.length > 0 ? <MenuList items={read.data} /> : null}
    </GuestShell>
  );
}

function MenuList({ items }: { items: MenuItem[] }) {
  const groups = new Map<string, MenuItem[]>();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);

  return (
    <div className="mx-auto max-w-3xl space-y-12">
      {[...groups.entries()].map(([category, list]) => (
        <section key={category} aria-labelledby={`cat-${category}`}>
          <h2 id={`cat-${category}`} className="mb-5 text-center text-3xl font-semibold capitalize">
            {category}
          </h2>
          <ul className="space-y-5">
            {list.map((item) => (
              <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4">
                <div className="min-w-0">
                  <p className="text-lg font-semibold">{item.name}</p>
                  {item.description ? (
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  ) : null}
                </div>
                <p className="shrink-0 font-display text-2xl font-semibold tabular-nums text-primary">
                  {money(item.price)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
