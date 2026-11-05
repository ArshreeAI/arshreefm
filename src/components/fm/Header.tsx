import { Link } from "@tanstack/react-router";
import { Radio } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-royal text-primary-foreground"><Radio className="h-4 w-4" /></span>
          <span className="font-display text-lg font-bold text-royal">ArshreeFM</span>
        </Link>
      </div>
    </header>
  );
}
