import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { Lock, Play, Flame, Music2, Sparkles, CheckCircle2, X, PartyPopper, Gift } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useFM, type ChannelId } from "@/lib/fm-store";
import { premiumTracksQuery, type PremiumTrack } from "@/lib/premium-tracks";
import { Checkout } from "@/components/fm/Checkout";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ArshreeFM — Devotional, Musical & Inspirational Live Radio" },
      { name: "description", content: "Tune into ArshreeFM's live channels, unlock premium songs from ₹21 and send dedications to loved ones." },
      { property: "og:title", content: "ArshreeFM — Live Audio Streaming" },
      { property: "og:description", content: "Three live channels, premium songs from ₹21 and heartfelt dedications." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const icons: Record<ChannelId, typeof Flame> = { devotional: Flame, musical: Music2, inspirational: Sparkles };

function Home() {
  const fm = useFM();
  const [buying, setBuying] = useState<PremiumTrack | null>(null);
  const premium = useQuery(premiumTracksQuery);
  const activeChannel = fm.nowPlaying?.kind === "channel" ? fm.nowPlaying.channelId : null;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-32">
      <section className="bg-glow -mx-4 px-4 pt-12 pb-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">● On Air 24/7</p>
        <div role="img" aria-label="Live radio equalizer" className="mx-auto mt-5 flex h-20 w-64 items-end justify-center gap-2">
          {Array.from({ length: 15 }, (_, i) => (
            <span key={i} className="eq-bar h-full w-2 rounded-sm bg-royal motion-reduce:animate-none" style={{ animationDelay: `${(i % 5) * 0.17}s` }} />
          ))}
        </div>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">Royal sound for the soul — devotion, melody and inspiration, live.</p>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Live Channels</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {fm.channels.map((c) => {
            const Icon = icons[c.id]; const on = activeChannel === c.id;
            return (
              <button key={c.id} onClick={() => fm.setNowPlaying({ kind: "channel", channelId: c.id })}
                className={`group rounded-2xl border bg-card p-5 text-left transition hover:-translate-y-0.5 ${on ? "border-primary shadow-gold" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal text-primary-foreground"><Icon className="h-5 w-5" /></span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${on ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"}`}>{on ? "Playing" : "Live"}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold">{c.name}</h3>
                <p className="text-sm text-muted-foreground">{c.tagline}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-xl font-bold">Premium Store</h2>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">Unlock for ₹21 or more per song</span>
        </div>
        {premium.isPending ? (
          <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">Loading premium songs…</p>
        ) : premium.isError ? (
          <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">Premium songs couldn't load. Please refresh.</p>
        ) : !premium.data.length ? (
          <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">New premium songs are coming soon.</p>
        ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {premium.data.map((t) => {
            const locked = !fm.unlocked.includes(t.id);
            const play = () => fm.setNowPlaying({ kind: "premium", id: t.id, title: t.track_title, artist: t.artist_name, youtubeUrl: t.youtube_url });
            return (
              <button key={t.id} onClick={() => (locked ? setBuying(t) : play())}
                className="relative overflow-hidden rounded-2xl border bg-card p-4 text-left">
                <div className={`flex items-center gap-3 ${locked ? "blur-sm" : ""}`}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary text-primary"><Play className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{t.track_title}</p>
                    <p className="truncate text-xs text-muted-foreground">{t.artist_name}</p>
                  </div>
                </div>
                {locked && (
                  <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/40 text-sm font-semibold text-primary">
                    <Lock className="h-4 w-4" /> Unlock · ₹{t.price_in_rupees}+
                  </div>
                )}
                {!locked && <span className="absolute right-3 top-3 text-[10px] font-bold uppercase text-success">Unlocked</span>}
              </button>
            );
          })}
        </div>
        )}
      </section>

      <Dedications />

      {buying && (
        <Checkout track={{ title: buying.track_title }} onClose={() => setBuying(null)}
          onPaid={(amt, m) => {
            fm.recordPayment(buying.id, amt, m, buying.track_title);
            fm.setNowPlaying({ kind: "premium", id: buying.id, title: buying.track_title, artist: buying.artist_name, youtubeUrl: buying.youtube_url });
            setBuying(null);
          }} />
      )}
    </main>
  );
}

const CONFETTI_COLORS = ["var(--gold)", "var(--ember)", "var(--success)", "var(--primary-foreground)"];

function ConfettiBurst() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        duration: 2.4 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 240,
        size: 6 + Math.random() * 8,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: Math.random() > 0.5,
      })),
    [],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * (p.round ? 1 : 0.4),
            background: p.color,
            borderRadius: p.round ? "50%" : "2px",
            animationDelay: `${p.delay}s`,
            ["--confetti-duration" as string]: `${p.duration}s`,
            ["--confetti-drift" as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

function Dedications() {
  const fm = useFM();
  const empty = { name: "", eventType: "Birthday", dedicatedTo: "", message: "", song: "" };
  const [f, setF] = useState(empty);
  const [ok, setOk] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const field = "w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    fm.addDedication(f);
    setF(empty);
    setOk(true);
    setConfetti(true);
    window.setTimeout(() => setConfetti(false), 4200);
  };

  return (
    <section className="mt-12 rounded-2xl border bg-card p-5 sm:p-8">
      <h2 className="text-xl font-bold">Send a Dedication</h2>
      <p className="mb-5 text-sm text-muted-foreground">Make someone's day — we'll give them a shoutout on air.</p>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <input required placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} />
        <select value={f.eventType} onChange={(e) => setF({ ...f, eventType: e.target.value })} className={field}>
          <option>Birthday</option><option>Anniversary</option><option>Other</option>
        </select>
        <input required placeholder="Dedicated to" value={f.dedicatedTo} onChange={(e) => setF({ ...f, dedicatedTo: e.target.value })} className={field} />
        <select required value={f.song} onChange={(e) => setF({ ...f, song: e.target.value })} className={field}>
          <option value="">Choose a song</option>
          {fm.tracks.map((t) => <option key={t.id}>{t.title}</option>)}
        </select>
        <textarea required rows={3} placeholder="Personal message" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className={`${field} sm:col-span-2`} />
        <button className="rounded-lg bg-royal py-3 font-bold text-primary-foreground sm:col-span-2">Send Dedication</button>
      </form>
      {ok && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-2xl border bg-card p-6 text-center shadow-gold">
            <button onClick={() => setOk(false)} aria-label="Close" className="absolute right-3 top-3 text-muted-foreground"><X className="h-5 w-5" /></button>
            <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
            <h3 className="mt-3 text-lg font-bold">Dedication Request Submitted Successfully!</h3>
            <p className="mt-1 text-sm text-muted-foreground">Keep listening — your shoutout may be next on air.</p>
            <button onClick={() => setOk(false)} className="mt-5 w-full rounded-lg bg-primary py-2.5 font-semibold text-primary-foreground">Wonderful</button>
          </div>
        </div>
      )}
      {confetti && <ConfettiBurst />}

      <div className="mt-8 rounded-2xl border bg-card p-5 sm:p-8">
        <div className="mb-4 flex items-center gap-2">
          <PartyPopper className="h-5 w-5 text-accent" />
          <h3 className="text-xl font-bold">Live Dedication Stream</h3>
        </div>
        {fm.dedications.length === 0 ? (
          <p className="text-sm text-muted-foreground">No dedications yet — be the first to send one!</p>
        ) : (
          <ul className="grid min-w-0 gap-3 [&>li]:min-w-0">
            {fm.dedications.map((d) => (
              <li key={d.id} className="flex items-start gap-3 rounded-xl border bg-background/60 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-royal text-primary-foreground">
                  <Gift className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {d.name} dedicated <span className="text-primary">{d.song}</span> to {d.dedicatedTo}
                    <span className="text-muted-foreground"> for {d.eventType === "Other" ? "a special moment" : `their ${d.eventType}`}!</span>
                  </p>
                  {d.message && <p className="mt-1 truncate text-xs text-muted-foreground">“{d.message}”</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${d.status === "Played" ? "bg-accent text-accent-foreground" : d.status === "Approved" ? "bg-secondary text-secondary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {d.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
