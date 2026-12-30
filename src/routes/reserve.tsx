import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { GuestShell } from "@/components/restaurant/guest-shell";
import { ErrorState, LoadingState, PageHeading } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createReservation } from "@/lib/restaurant/api";
import { dateTime, RESTAURANT_NAME } from "@/lib/restaurant/format";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";
import type { Reservation } from "@/lib/restaurant/types";

export const Route = createFileRoute("/reserve")({
  head: () => ({
    meta: [
      { title: `Reserve a table — ${RESTAURANT_NAME}` },
      { name: "description", content: `Request a table at ${RESTAURANT_NAME} for your party and time.` },
      { property: "og:title", content: `Reserve a table — ${RESTAURANT_NAME}` },
      { property: "og:description", content: `Request a table at ${RESTAURANT_NAME} for your party and time.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReservePage,
});

function ReservePage() {
  const ready = useRead(() => true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [at, setAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Reservation | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const reservation = call((db, actor) =>
        createReservation(db, actor, { name, phone, partySize: Number(partySize), at }),
      );
      setDone(reservation);
      setName("");
      setPhone("");
      setPartySize("2");
      setAt("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <GuestShell>
      <div className="mx-auto max-w-xl">
        <PageHeading title="Reserve a table">
          Tell us who is coming and when. We'll choose the table for you.
        </PageHeading>

        {ready.status === "loading" ? <LoadingState /> : null}
        {ready.status === "error" ? <ErrorState message={ready.error} /> : null}

        {ready.status === "ready" && done ? (
          <div className="rounded-lg border bg-card p-8 text-center" role="status">
            <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Reservation requested
            </p>
            <h2 className="mt-2 text-4xl font-semibold">{done.name}</h2>
            <p className="mt-2 text-muted-foreground">
              Party of {done.partySize} · {dateTime(done.at)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Reservation id <span className="font-mono text-foreground">{done.id}</span>
            </p>
            <Button className="mt-6" variant="outline" onClick={() => setDone(null)}>
              Make another reservation
            </Button>
          </div>
        ) : null}

        {ready.status === "ready" && !done ? (
          <form onSubmit={submit} noValidate className="space-y-5 rounded-lg border bg-card p-6">
            <div className="space-y-2">
              <Label htmlFor="res-name">Name</Label>
              <Input id="res-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="res-phone">Phone</Label>
              <Input id="res-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="res-size">Party size</Label>
                <Input id="res-size" type="number" min={1} step={1} value={partySize} onChange={(e) => setPartySize(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="res-at">Date and time</Label>
                <Input id="res-at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
              </div>
            </div>
            {error ? <ErrorState message={error} /> : null}
            <Button type="submit" size="lg" className="w-full">
              Request reservation
            </Button>
          </form>
        ) : null}
      </div>
    </GuestShell>
  );
}
