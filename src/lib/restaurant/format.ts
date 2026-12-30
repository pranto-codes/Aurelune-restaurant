export const RESTAURANT_NAME = "Saffron & Smoke";

export function money(n: number): string {
  return n.toFixed(2);
}

export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function shortId(id: string): string {
  return id.slice(-6).toUpperCase();
}
