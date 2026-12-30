import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AdminOnly } from "@/components/restaurant/admin-only";
import { EmptyState, ErrorState, LoadingState, PageHeading } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { createMenuItem, listMenu, updateMenuItem } from "@/lib/restaurant/api";
import { money } from "@/lib/restaurant/format";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";
import type { MenuItem } from "@/lib/restaurant/types";

export const Route = createFileRoute("/dashboard/menu")({
  component: () => (
    <AdminOnly>
      <MenuAdminPage />
    </AdminOnly>
  ),
});

function MenuAdminPage() {
  const read = useRead((db) => listMenu(db));
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);

  function toggle(item: MenuItem, available: boolean) {
    try {
      call((db, actor) => updateMenuItem(db, actor, item.id, { available }));
      toast.success(`${item.name} is now ${available ? "available" : "unavailable"}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title="Menu">
          Every item, including ones guests can't see right now.
        </PageHeading>
        <Button onClick={() => setEditing("new")}>Add item</Button>
      </div>
      {read.status === "loading" ? <LoadingState label="Loading the menu" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" && read.data.length === 0 ? (
        <EmptyState title="The menu is empty">Add the first item.</EmptyState>
      ) : null}
      {read.status === "ready" && read.data.length > 0 ? (
        <ul className="divide-y rounded-lg border bg-card">
          {read.data.map((m) => (
            <li
              key={m.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3"
              aria-label={m.name}
            >
              <div className="flex min-w-0 items-center gap-3">
                {m.photo ? (
                  <figure className="w-16 shrink-0">
                    <img
                      src={m.photo.src}
                      alt={m.name}
                      loading="lazy"
                      className="h-14 w-16 rounded-md object-cover"
                    />
                  </figure>
                ) : null}
                <div className="min-w-0">
                  <p
                    className={`font-semibold ${m.available ? "" : "text-muted-foreground line-through"}`}
                  >
                    {m.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    <span className="capitalize">{m.category}</span> · {money(m.price)}
                    {m.description ? ` · ${m.description}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Switch
                  checked={m.available}
                  onCheckedChange={(v) => toggle(m, v)}
                  aria-label={`${m.name} available`}
                />
                <Button size="sm" variant="outline" onClick={() => setEditing(m)}>
                  Edit
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <Dialog open={editing !== null} onOpenChange={(o) => (o ? undefined : setEditing(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add menu item" : "Edit menu item"}</DialogTitle>
            <DialogDescription>Name, price and category are required.</DialogDescription>
          </DialogHeader>
          {editing !== null ? (
            <MenuForm
              key={editing === "new" ? "new" : editing.id}
              item={editing === "new" ? null : editing}
              onDone={() => setEditing(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function MenuForm({ item, onDone }: { item: MenuItem | null; onDone: () => void }) {
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [available, setAvailable] = useState(item?.available ?? true);
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const input = { name, description, price: Number(price), category, available };
    try {
      const saved = call((db, actor) =>
        item ? updateMenuItem(db, actor, item.id, input) : createMenuItem(db, actor, input),
      );
      toast.success(`${saved.name} saved`);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="menu-name">Name</Label>
        <Input id="menu-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="menu-description">Description</Label>
        <Input
          id="menu-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="menu-price">Price</Label>
          <Input
            id="menu-price"
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="menu-category">Category</Label>
          <Input
            id="menu-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="mains"
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Switch id="menu-available" checked={available} onCheckedChange={setAvailable} />
        <Label htmlFor="menu-available">Available to guests</Label>
      </div>
      {error ? <ErrorState message={error} /> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Close
        </Button>
        <Button type="submit">Save item</Button>
      </div>
    </form>
  );
}
