import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AdminOnly } from "@/components/restaurant/admin-only";
import { DemoNote, EmptyState, ErrorState, LoadingState, PageHeading, StatusBadge } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createStaff, listStaff } from "@/lib/restaurant/api";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";

export const Route = createFileRoute("/dashboard/staff")({
  component: () => (
    <AdminOnly>
      <StaffPage />
    </AdminOnly>
  ),
});

function StaffPage() {
  const read = useRead((db, actor) => listStaff(db, actor));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const user = call((db, actor) => createStaff(db, actor, { name, email, password }));
      toast.success(`${user.name} added as staff`);
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeading title="Staff">People who can use the dashboard. New accounts are always staff.</PageHeading>

      <form onSubmit={submit} noValidate className="mb-6 space-y-4 rounded-lg border bg-card p-5">
        <h2 className="text-2xl font-semibold">Add a staff member</h2>
        <DemoNote>
          New people appear in the list below, but they can't sign in until real accounts are set up.
          The password is checked and then thrown away, never saved.
        </DemoNote>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="staff-name">Name</Label>
            <Input id="staff-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-email">Email</Label>
            <Input id="staff-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-password">Password</Label>
            <Input id="staff-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </div>
        {error ? <ErrorState message={error} /> : null}
        <Button type="submit">Create staff</Button>
      </form>

      {read.status === "loading" ? <LoadingState label="Loading staff" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" && read.data.length === 0 ? <EmptyState title="No staff yet" /> : null}
      {read.status === "ready" && read.data.length > 0 ? (
        <ul className="divide-y rounded-lg border bg-card">
          {read.data.map((u) => (
            <li key={u.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{u.name}</p>
                <p className="truncate text-sm text-muted-foreground">{u.email}</p>
              </div>
              <StatusBadge status={u.role} />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
