import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ChevronDown, Heart, Star } from "lucide-react";
import { GuestShell } from "@/components/restaurant/guest-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/restaurant/states";
import {
  createFoodReview,
  joinMembership,
  listFoodReviews,
  listMenu,
  lookupGiftCard,
  toggleWishlist,
} from "@/lib/restaurant/api";
import { money, RESTAURANT_NAME } from "@/lib/restaurant/format";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";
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

        <MembershipAndGiftCards />
        <FoodReviewWishlist />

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

function MembershipAndGiftCards() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [memberMessage, setMemberMessage] = useState("");
  const [giftCode, setGiftCode] = useState("");
  const giftCardRead = useRead((db) => lookupGiftCard(db, giftCode));

  function join(event: FormEvent) {
    event.preventDefault();
    try {
      const member = call((db, actor) => joinMembership(db, actor, { name, phone }));
      setMemberMessage(`${member.name} is ${member.tier} member with ${member.points} points.`);
      setName("");
      setPhone("");
    } catch (error) {
      setMemberMessage(errorMessage(error));
    }
  }

  return (
    <section className="bg-[#efe4d2] px-6 py-16 sm:px-10 sm:py-20 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-9">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a66542]">
            Aurelune rewards
          </p>
          <h2 className="mt-2 font-display text-5xl font-semibold sm:text-6xl">
            Membership & gift cards
          </h2>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Bronze", "0–499 pts", "Welcome treats and member-only updates"],
              ["Silver", "500–1,499 pts", "Priority offers and birthday surprises"],
              ["Gold", "1,500+ pts", "Best perks, dining rewards and concierge service"],
            ].map(([tier, points, benefit], index) => (
              <article
                key={tier}
                className={`rounded-2xl border p-6 ${
                  index === 2
                    ? "border-[#b7764c] bg-[#4f392e] text-white"
                    : "border-[#d7c7af] bg-[#fbf7ef]"
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#b7764c]">{tier}</p>
                <p className="mt-3 font-display text-3xl font-semibold">{points}</p>
                <p className={`mt-3 text-sm leading-6 ${index === 2 ? "text-white/70" : "text-[#71645c]"}`}>
                  {benefit}
                </p>
              </article>
            ))}
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-[0_14px_40px_-28px_rgba(46,31,22,0.45)]">
            <h3 className="font-display text-3xl font-semibold">Join or check a gift card</h3>
            <form onSubmit={join} className="mt-5 space-y-3">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Full name"
                className="h-11 w-full rounded-lg border border-[#d6c7b2] px-3 outline-none focus:border-[#a66542]"
              />
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Phone number"
                className="h-11 w-full rounded-lg border border-[#d6c7b2] px-3 outline-none focus:border-[#a66542]"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#4f392e] px-5 py-3 text-sm font-bold text-white"
              >
                Join Aurelune rewards
              </button>
            </form>
            {memberMessage ? <p role="status" className="mt-3 text-sm text-[#71645c]">{memberMessage}</p> : null}

            <div className="mt-6 border-t border-[#e5dac8] pt-5">
              <label className="text-sm font-semibold" htmlFor="gift-code">Gift card code</label>
              <input
                id="gift-code"
                value={giftCode}
                onChange={(event) => setGiftCode(event.target.value)}
                placeholder="AUR-XXX-XXX"
                className="mt-2 h-11 w-full rounded-lg border border-[#d6c7b2] px-3 uppercase outline-none focus:border-[#a66542]"
              />
              {giftCode ? (
                giftCardRead.status === "ready" ? (
                  giftCardRead.data ? (
                    <p className="mt-3 rounded-lg bg-[#f4eddf] px-3 py-2 text-sm">
                      {money(giftCardRead.data.balance)} remaining · {giftCardRead.data.status}
                    </p>
                  ) : (
                    <p className="mt-3 text-sm text-red-700">Gift card not found.</p>
                  )
                ) : null
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FoodReviewWishlist() {
  const menuRead = useRead((db) => listMenu(db, { availableOnly: true }));
  const wishlistRead = useRead((db) => db.wishlistMenuItemIds);
  const reviewsRead = useRead((db) => listFoodReviews(db));
  const [name, setName] = useState("");
  const [menuItemId, setMenuItemId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  function toggle(itemId: string) {
    try {
      call((db, actor) => toggleWishlist(db, actor, itemId));
    } catch (error) {
      setReviewMessage({ type: "error", text: errorMessage(error) });
    }
  }

  function submitReview(event: FormEvent) {
    event.preventDefault();
    setReviewMessage(null);
    try {
      call((db, actor) => createFoodReview(db, actor, { menuItemId, name, rating, comment }));
      setName("");
      setMenuItemId("");
      setRating(5);
      setComment("");
      setReviewMessage({ type: "success", text: "Your review has been added. Thank you!" });
    } catch (error) {
      setReviewMessage({ type: "error", text: errorMessage(error) });
    }
  }

  if (menuRead.status !== "ready" || wishlistRead.status !== "ready" || reviewsRead.status !== "ready") {
    return null;
  }

  const menuItems = menuRead.data;
  const wishlist = menuItems.filter((item) => wishlistRead.data.includes(item.id));
  const featured = wishlist.length > 0 ? wishlist.slice(0, 4) : menuItems.slice(0, 4);
  const reviews = reviewsRead.data;

  return (
    <section className="bg-[#251d1a] px-6 py-16 text-[#f9f3e8] sm:px-10 sm:py-20 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#edc98c]">
              {wishlist.length > 0 ? "Saved for later" : "Food wishlists"}
            </p>
            <h2 className="mt-3 font-display text-5xl font-semibold sm:text-6xl">
              {wishlist.length > 0 ? "Your next bites" : "Save a plate to remember"}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
              {wishlist.length > 0
                ? "Your favorites, ready for the next visit."
                : "Tap the heart on a dish, then come back here to find your wishlist."}
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {featured.map((item) => {
                const saved = wishlistRead.data.includes(item.id);
                return (
                  <article
                    key={item.id}
                    className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.055]"
                  >
                    {item.photo ? (
                      <img
                        src={item.photo.src}
                        alt={item.name}
                        loading="lazy"
                        className="h-44 w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : null}
                    <div className="flex items-start justify-between gap-4 p-5">
                      <div>
                        <p className="font-display text-2xl font-semibold">{item.name}</p>
                        <p className="mt-1 text-sm text-[#edc98c]">{money(item.price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggle(item.id)}
                        aria-label={saved ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
                        aria-pressed={saved}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 transition-colors hover:border-[#edc98c] hover:bg-[#edc98c] hover:text-[#30221b]"
                      >
                        <Heart className="h-5 w-5" fill={saved ? "currentColor" : "none"} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {wishlist.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {menuItems
                  .filter((item) => wishlistRead.data.includes(item.id))
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggle(item.id)}
                      className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition-colors hover:border-[#edc98c] hover:text-[#edc98c]"
                    >
                      {item.name} ×
                    </button>
                  ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-3xl bg-[#f4eddf] p-6 text-[#352922] sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#a66542]">
              Diner notes
            </p>
            <h3 className="mt-2 font-display text-4xl font-semibold">Review a favorite</h3>

            {reviews.length > 0 ? (
              <div className="mt-5 space-y-3">
                {reviews.slice(0, 2).map((review) => {
                  const dish = menuItems.find((item) => item.id === review.menuItemId);
                  return (
                    <article key={review.id} className="border-b border-[#ded1be] pb-4 last:border-0">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold">{review.name}</p>
                        <div className="flex text-[#b7764c]" aria-label={`${review.rating} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className="h-4 w-4"
                              fill={star <= review.rating ? "currentColor" : "none"}
                            />
                          ))}
                        </div>
                      </div>
                      {dish ? <p className="mt-1 text-xs font-bold text-[#a66542]">{dish.name}</p> : null}
                      <p className="mt-2 text-sm leading-6 text-[#71645c]">“{review.comment}”</p>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-5 text-sm text-[#71645c]">Be the first to leave a diner note.</p>
            )}

            <form onSubmit={submitReview} className="mt-6 space-y-4" noValidate>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Your name
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="mt-2 h-11 w-full rounded-lg border border-[#d6c7b2] bg-white px-3 font-normal outline-none focus:border-[#a66542]"
                    placeholder="Diner name"
                  />
                </label>
                <label className="text-sm font-semibold">
                  Dish
                  <select
                    value={menuItemId}
                    onChange={(event) => setMenuItemId(event.target.value)}
                    className="mt-2 h-11 w-full rounded-lg border border-[#d6c7b2] bg-white px-3 font-normal outline-none focus:border-[#a66542]"
                  >
                    <option value="">Choose a dish</option>
                    {menuItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold">Rating</legend>
                <div className="mt-2 flex gap-1" aria-label="Choose a rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      aria-pressed={rating === star}
                      className="text-[#b7764c]"
                    >
                      <Star className="h-6 w-6" fill={star <= rating ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="block text-sm font-semibold">
                Your review
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  maxLength={280}
                  rows={3}
                  className="mt-2 w-full resize-none rounded-lg border border-[#d6c7b2] bg-white px-3 py-3 font-normal outline-none focus:border-[#a66542]"
                  placeholder="What did you love?"
                />
              </label>

              {reviewMessage ? (
                <p
                  role="status"
                  className={reviewMessage.type === "success" ? "text-sm text-[#52745d]" : "text-sm text-red-700"}
                >
                  {reviewMessage.text}
                </p>
              ) : null}

              <button
                type="submit"
                className="w-full rounded-full bg-[#4f392e] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#6b4a38]"
              >
                Share your review
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

function MenuList({ items }: { items: MenuItem[] }) {
  const groups = new Map<string, MenuItem[]>();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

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

  const activeList = activeCategory ? groups.get(activeCategory) ?? [] : [];
  const activeDetails = activeCategory ? categoryDetails[activeCategory] : undefined;

  return (
    <div>
      <nav aria-label="Menu categories" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[...groups.entries()].map(([category, list], index) => {
          const details = categoryDetails[category];
          const open = activeCategory === category;
          return (
            <button
              key={category}
              type="button"
              aria-expanded={open}
              onClick={() => setActiveCategory(open ? null : category)}
              className={`group relative min-h-56 overflow-hidden rounded-2xl text-left shadow-[0_18px_45px_-32px_rgba(46,31,22,0.65)] transition-transform duration-300 hover:-translate-y-1 ${
                open ? "ring-2 ring-[#a66542] ring-offset-4 ring-offset-[#f2e9dc]" : ""
              }`}
            >
              {details ? (
                <img
                  src={details.image}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-[#5c493d]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#211916] via-[#211916]/35 to-[#211916]/10" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white">
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.24em] text-[#edc98c]">
                    Course {String(index + 1).padStart(2, "0")} · {list.length} dishes
                  </p>
                  <h3 className="mt-2 max-w-[13rem] font-display text-3xl font-semibold leading-none">
                    {category}
                  </h3>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/50 bg-[#211916]/30 backdrop-blur-sm">
                  <ChevronDown
                    className={`h-5 w-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                  />
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      {activeCategory ? (
        <section
          id={menuCategoryId(activeCategory)}
          aria-labelledby={`${menuCategoryId(activeCategory)}-heading`}
          className="mt-8 overflow-hidden rounded-3xl border border-[#dfcfba] bg-[#fbf7ef] shadow-[0_24px_55px_-38px_rgba(46,31,22,0.7)]"
        >
          <header className="flex flex-col justify-between gap-4 border-b border-[#e7ddcf] px-6 py-6 sm:flex-row sm:items-end sm:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#a66542]">
                Aurelune selection
              </p>
              <h3
                id={`${menuCategoryId(activeCategory)}-heading`}
                className="mt-2 font-display text-4xl font-semibold sm:text-5xl"
              >
                {activeCategory}
              </h3>
            </div>
            <p className="max-w-md text-sm leading-6 text-[#78685d]">
              {activeDetails?.description ?? "A thoughtful selection from our kitchen."}
            </p>
          </header>

          <div className="grid gap-px bg-[#e7ddcf] sm:grid-cols-2">
            {activeList.map((item) => (
              <article
                key={item.id}
                className="flex gap-4 bg-[#fbf7ef] p-5 sm:p-6"
              >
                {item.photo ? (
                  <img
                    src={item.photo.src}
                    alt={item.name}
                    loading="lazy"
                    className="h-24 w-24 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="h-24 w-24 shrink-0 rounded-xl bg-[#e7ddcf]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-display text-xl font-semibold leading-tight text-[#352922]">
                      {item.name}
                    </p>
                    <p className="shrink-0 font-display text-lg font-bold text-[#a66542]">
                      {money(item.price)}
                    </p>
                  </div>
                  {item.description ? (
                    <p className="mt-2 text-sm leading-5 text-[#78685d]">{item.description}</p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function menuCategoryId(category: string): string {
  return `menu-${category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}
