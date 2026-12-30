import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Clock3, Instagram, MapPin } from "lucide-react";
import { RESTAURANT_NAME } from "@/lib/restaurant/format";

const linkClass =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";
const activeClass =
  "rounded-full bg-[#176b4d] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_-4px_rgba(23,107,77,0.65)]";

export function GuestShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 overflow-hidden border-b border-[#e3d5c2]/80 bg-[#fbf7ef]/90 shadow-[0_8px_30px_-24px_rgba(66,43,29,0.55)] backdrop-blur-xl">
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3 sm:px-8">
          <div className="aura aura-dual">
            <div className="card bg-base-100">
              <div className="card-body">
                <Link
                  to="/"
                  className="group flex flex-col leading-none"
                  aria-label={`${RESTAURANT_NAME} home`}
                >
                  <span className="font-display text-3xl font-bold tracking-[0.035em] text-[#263b32] transition-colors group-hover:text-[#176b4d]">
                    {RESTAURANT_NAME}
                  </span>
                  <span className="mt-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.28em] text-[#718176]">
                    Wood-fired · seasonal · soulful
                  </span>
                </Link>
              </div>
            </div>
          </div>
          <nav aria-label="Guest" className="flex flex-wrap items-center gap-1">
            <Link
              to="/"
              className={`${linkClass} rounded-full px-4`}
              activeProps={{ className: activeClass }}
              activeOptions={{ exact: true }}
            >
              Menu
            </Link>
            <Link
              to="/reserve"
              className={`${linkClass} rounded-full px-4`}
              activeProps={{ className: activeClass }}
            >
              Reserve
            </Link>
            <Link
              to="/order"
              className={`${linkClass} rounded-full px-4`}
              activeProps={{ className: activeClass }}
            >
              Order
            </Link>
            <Link
              to="/login"
              className="ml-2 rounded-full border border-[#d9c8b6] bg-white/55 px-4 py-2 text-sm font-semibold text-[#5c493d] transition-all hover:border-[#176b4d] hover:bg-[#176b4d] hover:text-white"
            >
              Staff sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className={wide ? "w-full flex-1" : "mx-auto w-full max-w-5xl flex-1 px-4 py-10"}>
        {children}
      </main>
      <footer className="bg-[#251d1a] text-[#f9f3e8]">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-12 md:grid-cols-[1.4fr_0.8fr_1fr] md:px-8">
          <div>
            <Link to="/" className="font-display text-4xl font-bold tracking-wide text-[#edc98c]">
              {RESTAURANT_NAME}
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">
              Seasonal plates, warm hospitality, and a table worth gathering around.
            </p>
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Visit Aurelune on Instagram"
              className="mt-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-[#edc98c] hover:bg-[#edc98c] hover:text-[#30221b]"
            >
              <Instagram className="h-4 w-4" />
            </a>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#edc98c]">Explore</p>
            <nav aria-label="Footer" className="mt-4 flex flex-col gap-3 text-sm text-white/75">
              <Link to="/" className="w-fit transition-colors hover:text-[#edc98c]">
                Menu
              </Link>
              <Link to="/reserve" className="w-fit transition-colors hover:text-[#edc98c]">
                Reserve a table
              </Link>
              <Link to="/order" className="w-fit transition-colors hover:text-[#edc98c]">
                Order from your table
              </Link>
            </nav>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#edc98c]">Visit</p>
            <div className="mt-4 space-y-4 text-sm text-white/75">
              <p className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#edc98c]" />
                Dhaka, Bangladesh
              </p>
              <p className="flex gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#edc98c]" />
                Tuesday–Sunday
                <br />
                12:00 PM–11:00 PM
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-6 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between md:px-8">
            <p>
              © {new Date().getFullYear()} {RESTAURANT_NAME}. All rights reserved.
            </p>
            <p>Wood-fired · seasonal · soulful</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
