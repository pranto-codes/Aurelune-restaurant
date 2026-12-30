import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-2/3" />
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed bg-card px-6 py-10 text-center">
      <p className="font-display text-2xl font-semibold">{title}</p>
      {children ? <p className="mt-2 text-sm text-muted-foreground">{children}</p> : null}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border border-brass/50 bg-brass/10 px-4 py-3 text-sm text-foreground">
      <span className="font-semibold">Demo — not connected yet. </span>
      {children}
    </p>
  );
}

const TONES: Record<string, string> = {
  free: "border-success/40 bg-success/10 text-success",
  occupied: "border-destructive/40 bg-destructive/10 text-destructive",
  reserved: "border-warning/50 bg-warning/10 text-warning",
  open: "border-warning/50 bg-warning/10 text-warning",
  preparing: "border-brass/60 bg-brass/15 text-foreground",
  served: "border-primary/40 bg-primary/10 text-primary",
  paid: "border-success/40 bg-success/10 text-success",
  cancelled: "border-border bg-muted text-muted-foreground",
  booked: "border-warning/50 bg-warning/10 text-warning",
  seated: "border-success/40 bg-success/10 text-success",
  admin: "border-brass/60 bg-brass/15 text-foreground",
  staff: "border-border bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${TONES[status] ?? TONES["staff"]}`}
    >
      {status}
    </span>
  );
}

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-4xl font-semibold">{title}</h1>
      {children ? <p className="mt-1 text-sm text-muted-foreground">{children}</p> : null}
    </div>
  );
}
