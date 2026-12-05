import { Link } from "@tanstack/react-router";
import { Radio, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { listenerShareUrl } from "@/lib/channel-links";
import { useFM, type Channel } from "@/lib/fm-store";

async function shareApp(channels: Channel[]) {
  const url = listenerShareUrl(window.location.href, channels);
  const data = { title: "ArshreeFM", text: "Listen to ArshreeFM — devotional, musical & inspirational live radio!", url };
  if (navigator.share) {
    try {
      await navigator.share(data);
      return;
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied — share it with friends!");
  } catch {
    toast.error("Couldn't share right now");
  }
}

export function Header() {
  const { channels } = useFM();
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-royal text-primary-foreground"><Radio className="h-4 w-4" /></span>
          <span className="font-display text-lg font-bold text-shine">ArshreeFM</span>
        </Link>
        <Button onClick={() => void shareApp(channels)} className="flex items-center gap-1.5 rounded-full bg-royal px-4 py-2 text-sm font-bold text-primary-foreground shadow-gold">
          <Share2 className="h-4 w-4" /> Share App
        </Button>
      </div>
    </header>
  );
}
