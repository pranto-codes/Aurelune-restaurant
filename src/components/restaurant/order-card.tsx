import type { ReactNode } from "react";
import { dateTime, money, shortId } from "@/lib/restaurant/format";
import type { Order } from "@/lib/restaurant/types";
import { StatusBadge } from "./states";

export function OrderCard({
  order,
  tableName,
  children,
}: {
  order: Order;
  tableName: string;
  children?: ReactNode;
}) {
  return (
    <article className="rounded-lg border bg-card p-5" aria-label={`Order ${shortId(order.id)}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Table {tableName}</h2>
          <p className="text-xs text-muted-foreground">
            #{shortId(order.id)} · {dateTime(order.createdAt)}
            {order.paidAt ? ` · paid ${dateTime(order.paidAt)}` : ""}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <ul className="mt-4 space-y-1 text-sm">
        {order.items.map((line, i) => (
          <li key={`${line.menuItemId}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <span>
              {line.qty} × {line.name}
            </span>
            <span className="tabular-nums text-muted-foreground">{money(line.qty * line.price)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="text-sm font-semibold">Total</span>
        <span className="text-lg font-semibold tabular-nums">{money(order.total)}</span>
      </div>
      {children ? <div className="mt-4 flex flex-wrap gap-2">{children}</div> : null}
    </article>
  );
}
