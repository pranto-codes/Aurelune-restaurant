import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingState, PageHeading, StatusBadge } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  isSameDay,
  listAllTables,
  listReservations,
  updateReservation,
  type ReservationAction,
} from "@/lib/restaurant/api";
import { dateTime } from "@/lib/restaurant/format";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";
import type { Reservation, RestaurantTable } from "@/lib/restaurant/types";

export const Route = createFileRoute("/dashboard/reservations")({
  component: ReservationsPage,
});

function ReservationsPage() {
  const read = useRead((db, actor) => {
    const now = new Date();
    const rows = [...listReservations(db, actor)].sort((a, b) => {
      const ta = isSameDay(a.at, now) ? 0 : 1;
      const tb = isSameDay(b.at, now) ? 0 : 1;
      return ta - tb || a.at.localeCompare(b.at);
    });
    return { rows, tables: listAllTables(db, actor), now };
  });

  return (
    <>
      <PageHeading title="Reservations">Assign a table, seat the party, or cancel. Today's come first.</PageHeading>
      {read.status === "loading" ? <LoadingState label="Loading reservations" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" && read.data.rows.length === 0 ? (
        <EmptyState title="No reservations yet">Requests from the guest site appear here.</EmptyState>
      ) : null}
      {read.status === "ready" && read.data.rows.length > 0 ? (
        <ul className="space-y-4">
          {read.data.rows.map((r) => (
            <ReservationRow key={r.id} r={r} tables={read.data.tables} today={isSameDay(r.at, read.data.now)} />
          ))}
        </ul>
      ) : null}
    </>
  );
}

function ReservationRow({ r, tables, today }: { r: Reservation; tables: RestaurantTable[]; today: boolean }) {
  const [pick, setPick] = useState("");
  const assigned = tables.find((t) => t.id === r.tableId);
  const free = tables.filter((t) => t.status === "free");

  function act(input: ReservationAction, done: string) {
    try {
      call((db, actor) => updateReservation(db, actor, r.id, input));
      toast.success(done);
      setPick("");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <li className="rounded-lg border bg-card p-5" aria-label={`Reservation for ${r.name}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-semibold">{r.name}</h2>
          <p className="text-sm text-muted-foreground">
            {today ? <span className="mr-2 font-semibold text-primary">Today</span> : null}
            {dateTime(r.at)} · party of {r.partySize} · {r.phone}
          </p>
          <p className="mt-1 text-sm">
            Table: <span className="font-semibold">{assigned ? `${assigned.name} (${assigned.seats} seats)` : "not assigned"}</span>
          </p>
        </div>
        <StatusBadge status={r.status} />
      </div>

      {r.status === "booked" ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Select value={pick} onValueChange={setPick}>
            <SelectTrigger aria-label={`Table for ${r.name}`} className="w-44">
              <SelectValue placeholder={free.length ? "Choose a free table" : "No free tables"} />
            </SelectTrigger>
            <SelectContent>
              {free.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name} · {t.seats} seats
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            variant="outline"
            disabled={!pick}
            onClick={() => act({ action: "assign", tableId: pick }, "Table assigned and held")}
          >
            Assign table
          </Button>
          <Button
            size="sm"
            disabled={!pick && !r.tableId}
            onClick={() =>
              act(pick ? { action: "seat", tableId: pick } : { action: "seat" }, `${r.name} is seated`)
            }
          >
            Seat party
          </Button>
          <Button size="sm" variant="ghost" onClick={() => act({ action: "cancel" }, "Reservation cancelled")}>
            Cancel
          </Button>
        </div>
      ) : null}
    </li>
  );
}
