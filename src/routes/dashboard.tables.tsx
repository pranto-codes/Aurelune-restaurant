import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingState, PageHeading, StatusBadge } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createTable, listAllTables, updateTableStatus } from "@/lib/restaurant/api";
import { call, errorMessage, useRead, useSession } from "@/lib/restaurant/store";
import { TABLE_STATUSES } from "@/lib/restaurant/types";

export const Route = createFileRoute("/dashboard/tables")({
  component: TablesPage,
});

function TablesPage() {
  const { session } = useSession();
  const read = useRead((db, actor) => listAllTables(db, actor));

  function setStatus(id: string, status: string) {
    try {
      const t = call((db, actor) => updateTableStatus(db, actor, id, status));
      toast.success(`${t.name} is now ${t.status}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeading title="Tables">Change a table between free, occupied and reserved.</PageHeading>
      {session?.role === "admin" ? <AddTable /> : null}
      {read.status === "loading" ? <LoadingState label="Loading tables" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" && read.data.length === 0 ? (
        <EmptyState title="No tables yet">An admin can add the first table.</EmptyState>
      ) : null}
      {read.status === "ready" && read.data.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {read.data.map((t) => (
            <li key={t.id} className="rounded-lg border bg-card p-5" aria-label={`Table ${t.name}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-3xl font-semibold">{t.name}</h2>
                  <p className="text-sm text-muted-foreground">{t.seats} seats</p>
                </div>
                <StatusBadge status={t.status} />
              </div>
              <div className="mt-4">
                <Select value={t.status} onValueChange={(v) => setStatus(t.id, v)}>
                  <SelectTrigger aria-label={`Status of ${t.name}`} className="w-full capitalize">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TABLE_STATUSES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

function AddTable() {
  const [name, setName] = useState("");
  const [seats, setSeats] = useState("4");
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const t = call((db, actor) => createTable(db, actor, { name, seats: Number(seats) }));
      toast.success(`Table ${t.name} added`);
      setName("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mb-6 space-y-3 rounded-lg border bg-card p-5">
      <h2 className="text-2xl font-semibold">Add a table</h2>
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="table-name">Name</Label>
          <Input id="table-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="T9" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="table-seats">Seats</Label>
          <Input id="table-seats" type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} />
        </div>
        <Button type="submit">Add table</Button>
      </div>
      {error ? <ErrorState message={error} /> : null}
    </form>
  );
}
