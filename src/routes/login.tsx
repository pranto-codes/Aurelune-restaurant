import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { GuestShell } from "@/components/restaurant/guest-shell";
import { DemoNote, PageHeading } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RESTAURANT_NAME } from "@/lib/restaurant/format";
import { signInDemo } from "@/lib/restaurant/store";
import type { Role } from "@/lib/restaurant/types";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: `Staff sign in — ${RESTAURANT_NAME}` },
      { name: "description", content: `Sign in for ${RESTAURANT_NAME} staff and admins.` },
      { property: "og:title", content: `Staff sign in — ${RESTAURANT_NAME}` },
      { property: "og:description", content: `Sign in for ${RESTAURANT_NAME} staff and admins.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  function enter(role: Role) {
    signInDemo(role);
    void navigate({ to: "/dashboard" });
  }

  return (
    <GuestShell>
      <div className="mx-auto max-w-md">
        <PageHeading title="Staff sign in">For staff and admins. Guests don't need an account.</PageHeading>
        <div className="space-y-5 rounded-lg border bg-card p-6">
          <DemoNote>
            Real staff accounts aren't set up, so email and password are switched off. Choose a role
            below to look around the dashboard.
          </DemoNote>
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input id="login-email" type="email" disabled placeholder="Not connected yet" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input id="login-password" type="password" disabled placeholder="Not connected yet" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button size="lg" variant="outline" onClick={() => enter("staff")}>
              Enter as staff (demo)
            </Button>
            <Button size="lg" onClick={() => enter("admin")}>
              Enter as admin (demo)
            </Button>
          </div>
        </div>
      </div>
    </GuestShell>
  );
}
