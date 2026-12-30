import { createFileRoute, Link } from "@tanstack/react-router";
import { ErrorState, LoadingState, PageHeading } from "@/components/restaurant/states";
import { dashboardCounts } from "@/lib/restaurant/api";
import { useRead } from "@/lib/restaurant/store";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardHome,
});

function DashboardHome() {
  const read = useRead((db, actor) => dashboardCounts(db, actor));

  return (
    <>
      <PageHeading title="Today on the floor">What needs attention right now.</PageHeading>
      {read.status === "loading" ? <LoadingState label="Loading counts" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Count to="/dashboard/orders" label="Open orders" value={read.data.openOrders} empty="No open orders" />
          <Count to="/dashboard/tables" label="Free tables" value={read.data.freeTables} empty="No free tables" />
          <Count
            to="/dashboard/reservations"
            label="Reservations today"
            value={read.data.reservationsToday}
            empty="None today"
          />
        </div>
      ) : null}
    </>
  );
}

function Count({
  to,
  label,
  value,
  empty,
}: {
  to: "/dashboard/orders" | "/dashboard/tables" | "/dashboard/reservations";
  label: string;
  value: number;
  empty: string;
}) {
  return (
    <Link to={to} className="rounded-lg border bg-card p-6 transition-colors hover:border-brass">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-6xl font-semibold tabular-nums text-primary">{value}</p>
      <p className="mt-1 h-5 text-sm text-muted-foreground">{value === 0 ? empty : ""}</p>
    </Link>
  );
}
