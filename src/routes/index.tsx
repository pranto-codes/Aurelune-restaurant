import { createFileRoute, Link } from "@tanstack/react-router";
import { GuestShell } from "@/components/restaurant/guest-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/restaurant/states";
import { listMenu } from "@/lib/restaurant/api";
import { money, RESTAURANT_NAME } from "@/lib/restaurant/format";
import { useRead } from "@/lib/restaurant/store";
import type { MenuItem } from "@/lib/restaurant/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `Menu — ${RESTAURANT_NAME}` },
      { name: "description", content: `Tonight's menu at ${RESTAURANT_NAME}, by course.` },
      { property: "og:title", content: `Menu — ${RESTAURANT_NAME}` },
      { property: "og:description", content: `Tonight's menu at ${RESTAURANT_NAME}, by course.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
  const read = useRead((db) => listMenu(db, { availableOnly: true }));

  return (
    <GuestShell wide>
      <div className="menu-home bg-[#fbf7ef] text-[#29221f]">
        <section className="relative isolate min-h-[560px] overflow-hidden bg-[#251d1a] sm:min-h-[640px]">
          <img
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2200&q=85"
            alt="Warmly lit dining room set for an evening at Aurelune"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
            fetchPriority="high"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#211916]/90 via-[#211916]/65 to-[#211916]/15" />
          <div className="mx-auto flex min-h-[560px] max-w-7xl items-center px-6 py-16 sm:min-h-[640px] sm:px-10 lg:px-16">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#edc98c]">
                Wood-fired · seasonal · soulful
              </p>
              <h1 className="mt-5 font-display text-6xl font-semibold leading-[0.98] tracking-tight sm:text-8xl">
                Gather around
                <span className="mt-2 block italic text-[#edc98c]">something wonderful.</span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-white/80 sm:text-lg">
                A little smoke, a lot of heart. Discover generous plates inspired by the fire and
                the changing seasons.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  to="/reserve"
                  className="rounded-full bg-[#edc98c] px-7 py-3 text-sm font-bold text-[#30221b] transition-colors hover:bg-white"
                >
                  Book your table
                </Link>
                <a
                  href="#our-menu"
                  className="rounded-full border border-white/50 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Explore the menu
                </a>
              </div>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#fbf7ef]/35 to-transparent" />
        </section>

        <section className="mx-auto grid max-w-7xl gap-6 px-6 py-12 sm:grid-cols-3 sm:px-10 lg:px-16">
          {[
            ["01", "From the fire", "Slow smoke, bold flavor, and ingredients treated with care."],
            [
              "02",
              "Made for sharing",
              "A welcoming table is always better when it’s gathered around.",
            ],
            [
              "03",
              "In season, always",
              "A thoughtful menu that follows the best of what’s growing.",
            ],
          ].map(([number, title, text]) => (
            <div key={number} className="border-l-2 border-[#b7764c] pl-5">
              <p className="text-xs font-bold tracking-[0.2em] text-[#a66542]">{number}</p>
              <h2 className="mt-2 font-display text-2xl font-semibold">{title}</h2>
              <p className="mt-1 text-sm leading-6 text-[#71645c]">{text}</p>
            </div>
          ))}
        </section>

        <section id="our-menu" className="bg-[#f2e9dc] px-6 py-16 sm:px-10 sm:py-20 lg:px-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a66542]">
                  A taste of Aurelune
                </p>
                <h2 className="mt-2 font-display text-5xl font-semibold sm:text-6xl">The menu</h2>
                <p className="mt-3 max-w-xl text-[#71645c]">
                  Start with something bright, stay for something slow-roasted, and always leave
                  room for a little sweetness.
                </p>
              </div>
              <Link
                to="/order"
                className="inline-flex w-fit rounded-full bg-[#4f392e] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6b4a38]"
              >
                Order from your table
              </Link>
            </div>

            {read.status === "loading" ? <LoadingState label="Loading the menu" /> : null}
            {read.status === "error" ? <ErrorState message={read.error} /> : null}
            {read.status === "ready" && read.data.length === 0 ? (
              <EmptyState title="The menu is empty">Nothing is available right now.</EmptyState>
            ) : null}
            {read.status === "ready" && read.data.length > 0 ? (
              <MenuList items={read.data} />
            ) : null}
          </div>
        </section>

        <section className="bg-[#4f392e] px-6 py-14 text-center text-white sm:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#edc98c]">
            Make an evening of it
          </p>
          <h2 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">
            Your table is waiting.
          </h2>
          <Link
            to="/reserve"
            className="mt-6 inline-flex rounded-full bg-[#edc98c] px-7 py-3 text-sm font-bold text-[#30221b] transition-colors hover:bg-white"
          >
            Reserve a table
          </Link>
        </section>
      </div>
    </GuestShell>
  );
}

function MenuList({ items }: { items: MenuItem[] }) {
  const groups = new Map<string, MenuItem[]>();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);

  const categoryDetails: Record<string, { image: string; description: string }> = {
    "Starters & Appetizers": {
      image:
        "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=80",
      description: "A bright beginning, made for the middle of the table.",
    },
    "Main Course": {
      image:
        "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80",
      description: "Fire-kissed favorites, generous and full of character.",
    },
    "Fried Rice & Rice Dishes": {
      image:
        "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=1000&q=80",
      description: "Comforting classics and wok-fired rice favorites.",
    },
    "Noodles & Pasta": {
      image:
        "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1000&q=80",
      description: "Twirl, slurp, and savor every last bite.",
    },
    "Burgers & Sandwiches": {
      image:
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=80",
      description: "Handheld favorites stacked with all the good things.",
    },
    Pizza: {
      image:
        "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1000&q=80",
      description: "Oven-baked, shareable, and always a good idea.",
    },
    "Soup & Salad": {
      image:
        "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=1000&q=80",
      description: "Fresh, warming bowls and crisp garden greens.",
    },
    Desserts: {
      image:
        "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=80",
      description: "A final note worth lingering over.",
    },
    "Drinks & Beverages": {
      image:
        "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1000&q=80",
      description: "Something refreshing, warming, or a little unexpected.",
    },
    "Special Platters & Combos": {
      image:
        "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80",
      description: "A little bit of everything for a table full of people.",
    },
  };

  return (
    <>
      <nav aria-label="Menu categories" className="mb-8 flex flex-wrap gap-2">
        {[...groups.keys()].map((category) => (
          <a
            key={category}
            href={`#${menuCategoryId(category)}`}
            className="rounded-full border border-[#d9c8b6] px-4 py-2 text-sm font-semibold text-[#5c493d] transition-colors hover:border-[#a66542] hover:bg-[#a66542] hover:text-white"
          >
            {category}
          </a>
        ))}
      </nav>
      <div className="grid gap-6 md:grid-cols-2">
        {[...groups.entries()].map(([category, list]) => {
          const details = categoryDetails[category];
          const categoryId = menuCategoryId(category);
          return (
            <section
              key={category}
              id={categoryId}
              aria-labelledby={`${categoryId}-heading`}
              className="overflow-hidden rounded-2xl bg-[#fbf7ef] shadow-[0_14px_40px_-28px_rgba(46,31,22,0.45)]"
            >
              {details ? (
                <div className="relative h-48 overflow-hidden bg-[#d7c8b6]">
                  <img
                    src={details.image}
                    alt={`${category} dishes at Aurelune`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#211916]/75 via-transparent to-transparent" />
                  <h3
                    id={`${categoryId}-heading`}
                    className="absolute bottom-4 left-6 font-display text-3xl font-semibold text-white sm:text-4xl"
                  >
                    {category}
                  </h3>
                </div>
              ) : (
                <div className="border-b border-[#e7ddcf] px-6 pb-4 pt-6">
                  <h3 id={`${categoryId}-heading`} className="font-display text-3xl font-semibold">
                    {category}
                  </h3>
                </div>
              )}
              <div className="px-6 py-5">
                {details ? (
                  <p className="mb-5 text-sm text-[#78685d]">{details.description}</p>
                ) : null}
                <ul className="divide-y divide-[#e9e0d5]">
                  {list.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-1 gap-3">
                        {item.photo ? (
                          <figure className="w-20 shrink-0 sm:w-24">
                            <img
                              src={item.photo.src}
                              alt={item.name}
                              loading="lazy"
                              className="h-16 w-full rounded-lg object-cover"
                            />
                          </figure>
                        ) : null}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#352922]">{item.name}</p>
                          {item.description ? (
                            <p className="mt-1 text-sm leading-5 text-[#78685d]">
                              {item.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <p className="shrink-0 font-display text-xl font-semibold tabular-nums text-[#a66542]">
                        {money(item.price)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

function menuCategoryId(category: string): string {
  return `menu-${category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}
