import { Link, useLocation } from "@tanstack/react-router";
import { Shield, Radio } from "lucide-react";

export function Header() {
  const admin = useLocation({ select: (l) => l.pathname === "/admin" || l.pathname.startsWith("/admin-fm") });
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-royal text-primary-foreground"><Radio className="h-4 w-4" /></span>
          <span className="font-display text-lg font-bold text-royal">ArshreeFM</span>
        </Link>
        <Link to={admin ? "/" : "/admin"}
          className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-secondary">
          <Shield className="h-3.5 w-3.5" /> {admin ? "Listener View" : "Admin View"}
        </Link>
      </div>
    </header>
  );
}
