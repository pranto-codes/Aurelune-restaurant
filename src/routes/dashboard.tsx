import { useEffect, useState } from "react";
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Receipt,
  Users,
  Armchair,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { LoadingState, StatusBadge } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { RESTAURANT_NAME } from "@/lib/restaurant/format";
import { signOut, useSession, type Session } from "@/lib/restaurant/store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: `Dashboard — ${RESTAURANT_NAME}` },
      { name: "description", content: `Staff dashboard for ${RESTAURANT_NAME}.` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardLayout,
});

type NavTo =
  | "/dashboard"
  | "/dashboard/tables"
  | "/dashboard/orders"
  | "/dashboard/reservations"
  | "/dashboard/bills"
  | "/dashboard/menu"
  | "/dashboard/staff"
  | "/dashboard/finance";

const NAV: { to: NavTo; label: string; icon: LucideIcon; adminOnly?: true }[] = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/dashboard/tables", label: "Tables", icon: Armchair },
  { to: "/dashboard/orders", label: "Orders", icon: ClipboardList },
  { to: "/dashboard/reservations", label: "Reservations", icon: CalendarClock },
  { to: "/dashboard/bills", label: "Bills", icon: Receipt },
  { to: "/dashboard/menu", label: "Menu", icon: BookOpen, adminOnly: true },
  { to: "/dashboard/staff", label: "Staff", icon: Users, adminOnly: true },
  { to: "/dashboard/finance", label: "Finance", icon: WalletCards, adminOnly: true },
];

function DashboardLayout() {
  const { ready, session } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && !session) void navigate({ to: "/login" });
  }, [ready, session, navigate]);

  if (!ready || !session) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <LoadingState label="Checking your sign-in" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden bg-sidebar text-sidebar-foreground lg:block">
        <div className="sticky top-0 h-screen">
          <Drawer session={session} onNavigate={() => undefined} />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex items-center justify-between gap-3 border-b bg-card px-4 py-3 lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Open navigation">
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-64 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
            >
              <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
              <Drawer session={session} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="font-display text-2xl font-bold text-brass">{RESTAURANT_NAME}</span>
          <StatusBadge status={session.role} />
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Drawer({ session, onNavigate }: { session: Session; onNavigate: () => void }) {
  const navigate = useNavigate();
  const items = NAV.filter((n) => !n.adminOnly || session.role === "admin");

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-sidebar-border px-5 py-5">
        <p className="font-display text-3xl font-bold text-brass">{RESTAURANT_NAME}</p>
        <p className="mt-1 text-xs uppercase tracking-widest text-sidebar-foreground/70">
          Dashboard
        </p>
      </div>
      <nav aria-label="Dashboard" className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            activeOptions={{ exact: item.to === "/dashboard" }}
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
          >
            <item.icon className="size-4 shrink-0" aria-hidden />
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="space-y-3 border-t border-sidebar-border p-4">
        <div className="text-sm">
          <p className="font-semibold">{session.name}</p>
          <p className="text-xs capitalize text-sidebar-foreground/70">{session.role} · demo</p>
        </div>
        <Link
          to="/"
          onClick={onNavigate}
          className="block text-sm text-sidebar-foreground/85 underline-offset-4 hover:underline"
        >
          View guest site
        </Link>
        <Button
          variant="outline"
          className="w-full border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={() => {
            onNavigate();
            signOut();
            void navigate({ to: "/login" });
          }}
        >
          <LogOut /> Sign out
        </Button>
      </div>
    </div>
  );
}
