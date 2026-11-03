import { useEffect, useRef, useState } from "react";
import { Pause, Play, Radio, Square } from "lucide-react";
import { useFM } from "@/lib/fm-store";

export function Player() {
  const { nowPlaying, channels, tracks, setNowPlaying } = useFM();
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  const channel = nowPlaying?.kind === "channel" ? channels.find((c) => c.id === nowPlaying.channelId) : undefined;
  const track = nowPlaying?.kind === "track" ? tracks.find((t) => t.id === nowPlaying.trackId) : undefined;
  const useYouTube = !!channel && !!channel.youtubeId.trim();
  const src = track?.url ?? (channel && !useYouTube ? channel.mp3Url : "");

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (src) { a.src = src; a.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
    else { a.pause(); setPlaying(false); }
  }, [src]);

  const toggle = () => {
    const a = audio.current;
    if (!a || !src) return;
    if (a.paused) a.play().then(() => setPlaying(true)); else { a.pause(); setPlaying(false); }
  };

  const ytId = channel?.youtubeId.trim() ?? "";
  const ytSrc = ytId.startsWith("PL")
    ? `https://www.youtube.com/embed/videoseries?list=${ytId}&autoplay=1&enablejsapi=1`
    : `https://www.youtube.com/embed/${ytId}?autoplay=1&enablejsapi=1`;
  const title = track?.title ?? (channel ? `${channel.name} Live` : "Choose a channel to tune in");
  const sub = track?.artist ?? (channel ? (useYouTube ? "Streaming via YouTube" : channel.tagline) : "ArshreeFM");
  const live = useYouTube || playing;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur">
      <audio ref={audio} onEnded={() => setPlaying(false)} />
      {useYouTube && (
        <iframe title="YouTube stream" src={ytSrc} allow="autoplay; encrypted-media" className="pointer-events-none absolute h-px w-px opacity-0" />
      )}
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-royal text-primary-foreground">
          {live ? (
            <div className="flex h-5 items-end gap-0.5">
              {[0, 1, 2, 3].map((i) => <span key={i} className="eq-bar h-full w-1 rounded bg-primary-foreground" style={{ animationDelay: `${i * 0.15}s` }} />)}
            </div>
          ) : <Radio className="h-5 w-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{sub}</p>
        </div>
        {!useYouTube && (
          <button onClick={toggle} disabled={!src} aria-label={playing ? "Pause" : "Play"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-gold disabled:opacity-40">
            {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>
        )}
        {nowPlaying && (
          <button onClick={() => setNowPlaying(null)} aria-label="Stop" className="flex h-9 w-9 items-center justify-center rounded-full border text-muted-foreground">
            <Square className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
