/*
 * Primary dashboard navigation with an active route and dead-letter count.
 * The active key and count come from the containing route layout or page.
 * Navigation links point to the feature routes defined by the build guide.
 */
"use client";

import Link from "next/link";
import { Activity, KeyRound, Layers3, Radio, Webhook } from "lucide-react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/use-me";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { User } from "@/features/auth/api";

const links = [
  { href: "/", label: "Overview", icon: Activity },
  { href: "/events", label: "Events", icon: Radio },
  { href: "/dead-letters", label: "Dead letters", icon: Layers3 },
  { href: "/endpoints", label: "Endpoints", icon: Webhook },
  { href: "/api-keys", label: "API keys", icon: KeyRound },
];

export function Sidebar({
  active = "events",
  deadCount = 14,
}: {
  active?: string;
  deadCount?: number;
}) {
  const session = useMe();
  const logout = useLogout();

  const sessionData = session
    ? session.data?.data
    : {
        id: "1",
        email: "user@example.com",
        tenant_name: "user",
        user_created_at: "now",
      };

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-border bg-card p-4 lg:min-h-screen lg:w-56 lg:border-b-0 lg:border-r lg:p-6">
      <Link href="/" className="mb-6 text-base font-semibold tracking-tight">
        Hookrelay
      </Link>
      <nav
        aria-label="Main navigation"
        className="flex gap-1 overflow-x-auto lg:flex-col"
      >
        {links.map(({ href, label, icon: Icon }) => {
          const selected = active === label.toLowerCase().replace(" ", "-");
          return (
            <Link
              key={href}
              href={href}
              aria-current={selected ? "page" : undefined}
              className={`flex h-10 shrink-0 items-center gap-3 rounded-md border-l-4 px-2 text-sm font-medium ${selected ? "border-brand bg-muted text-foreground" : "border-transparent text-muted-foreground hover:bg-accent"}`}
            >
              <Icon aria-hidden="true" size={20} strokeWidth={1.75} />
              <span>{label}</span>
              {label === "Dead letters" && (
                <span className="ml-auto rounded-full bg-danger-soft px-2 py-0.5 text-xs text-danger">
                  {deadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6 grid gap-2 border-t border-border pt-4 lg:mt-auto">
        <p
          className="truncate text-xs text-muted-foreground"
          title={sessionData?.email}
        >
          {sessionData?.email}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-start px-2 text-muted-foreground"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          <LogOut aria-hidden="true" size={16} strokeWidth={1.75} />
          {logout.isPending ? "Signing out" : "Logout"}
        </Button>
      </div>
    </aside>
  );
}
