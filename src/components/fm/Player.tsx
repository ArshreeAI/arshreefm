import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import type { YouTubeEvent, YouTubePlayer } from "react-youtube";
import { Pause, Play, Radio, Square } from "lucide-react";
import { useFM } from "@/lib/fm-store";
import { Button } from "@/components/ui/button";
import { parseYouTubeSource, youtubePlayerOptions, type YouTubeSource } from "@/lib/youtube-source";

const YouTube = lazy(() => import("react-youtube"));

export function Player() {
  const { nowPlaying, channels, tracks, setNowPlaying } = useFM();
  const channel = nowPlaying?.kind === "channel" ? channels.find((c) => c.id === nowPlaying.channelId) : undefined;
  const track = nowPlaying?.kind === "track" ? tracks.find((t) => t.id === nowPlaying.trackId) : undefined;
  const premium = nowPlaying?.kind === "premium" ? nowPlaying : undefined;
  const source = parseYouTubeSource(premium?.youtubeUrl ?? channel?.youtubeId ?? "");
  const useYouTube = source !== null;
  const src = track?.url ?? (channel && !useYouTube ? channel.mp3Url : "");
  const title = premium?.title ?? track?.title ?? (channel ? `${channel.name} Live` : "Choose a channel to tune in");
  const sub = premium?.artist ?? track?.artist ?? (channel ? (useYouTube ? "Streaming via YouTube" : channel.tagline) : "ArshreeFM");
  const sessionKey = `${channel?.id ?? track?.id ?? premium?.id ?? "idle"}:${source?.kind}:${source?.id ?? src}`;

  return <PlaybackSession key={sessionKey} source={source} src={src} title={title} sub={sub} onStop={nowPlaying ? () => setNowPlaying(null) : undefined} />;
}

function PlaybackSession({ source, src, title, sub, onStop }: {
  source: YouTubeSource | null; src: string; title: string; sub: string; onStop: (() => void) | undefined;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const youtube = useRef<YouTubePlayer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    let active = true;
    if (src) { a.src = src; a.play().then(() => { if (active) setPlaying(true); }).catch(() => { if (active) setPlaying(false); }); }
    else { a.pause(); setPlaying(false); }
    return () => { active = false; a.pause(); a.removeAttribute("src"); a.load(); youtube.current = null; };
  }, [src]);

  const toggle = () => {
    if (source) {
      const player = youtube.current;
      if (!player) return;
      if (playing) player.pauseVideo(); else {
        player.unMute();
        player.setVolume(100);
        player.playVideo();
      }
      return;
    }
    const a = audio.current;
    if (!a || !src) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); else { a.pause(); setPlaying(false); }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur">
      <audio ref={audio} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => { setPlaying(false); setError(true); }} />
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-royal text-primary-foreground">
          {playing ? (
            <div className="flex h-5 items-end gap-0.5">
              {[0, 1, 2, 3].map((i) => <span key={i} className="eq-bar h-full w-1 rounded bg-primary-foreground" style={{ animationDelay: `${i * 0.15}s` }} />)}
            </div>
          ) : <Radio className="h-5 w-5" />}
        </div>
        {source && (
          <div className="h-14 w-24 shrink-0 overflow-hidden rounded-md border bg-background">
            <ClientOnly><Suspense fallback={null}>
              {origin && <YouTube title="YouTube stream" videoId={source.kind === "video" ? source.id : undefined}
                opts={{ ...youtubePlayerOptions(source, origin), width: 96, height: 56 }}
                onReady={(event: YouTubeEvent) => {
                  youtube.current = event.target;
                  setReady(true);
                  event.target.unMute();
                  event.target.setVolume(100);
                  event.target.playVideo();
                }}
                onStateChange={(event: YouTubeEvent<number>) => setPlaying(event.data === 1)}
                onError={() => { setPlaying(false); setError(true); }} />}
            </Suspense></ClientOnly>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{error ? "Stream unavailable" : sub}</p>
        </div>
          <Button size="icon" onClick={toggle} disabled={source ? !ready : !src} aria-label={playing ? "Pause" : "Play"}
            className="h-11 w-11 rounded-full shadow-gold disabled:opacity-40">
            {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </Button>
        {onStop && (
          <Button variant="outline" size="icon" onClick={onStop} aria-label="Stop" className="rounded-full text-muted-foreground">
            <Square className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
