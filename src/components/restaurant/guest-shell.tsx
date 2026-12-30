import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { RESTAURANT_NAME } from "@/lib/restaurant/format";

const linkClass =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";
const activeClass = "text-foreground underline decoration-brass decoration-2 underline-offset-8";

export function GuestShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
          <Link to="/" className="font-display text-3xl font-bold tracking-wide text-brass">
            {RESTAURANT_NAME}
          </Link>
          <nav aria-label="Guest" className="flex flex-wrap items-center gap-1">
            <Link
              to="/"
              className={linkClass}
              activeProps={{ className: activeClass }}
              activeOptions={{ exact: true }}
            >
              Menu
            </Link>
            <Link to="/reserve" className={linkClass} activeProps={{ className: activeClass }}>
              Reserve
            </Link>
            <Link to="/order" className={linkClass} activeProps={{ className: activeClass }}>
              Order
            </Link>
            <Link
              to="/login"
              className="ml-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
            >
              Staff sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className={wide ? "w-full flex-1" : "mx-auto w-full max-w-5xl flex-1 px-4 py-10"}>
        {children}
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        {RESTAURANT_NAME} · Menu, reservations and table orders
      </footer>
    </div>
  );
}
