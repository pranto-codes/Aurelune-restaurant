import type { ReactNode } from "react";
import { useSession } from "@/lib/restaurant/store";
import { ErrorState } from "./states";

/** Page-level check. The api functions reject non-admins as well. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { session } = useSession();
  if (session?.role !== "admin") {
    return <ErrorState message="403 — Only an admin can open this page." />;
  }
  return <>{children}</>;
}
