import { useEffect, useRef, useState } from "react";
import { Pause, Play, Radio, Square } from "lucide-react";
import { useFM } from "@/lib/fm-store";
import { Button } from "@/components/ui/button";
import { parseYouTubeSource, type YouTubeSource } from "@/lib/youtube-source";

function buildYouTubeEmbedSrc(source: YouTubeSource, origin: string): string {
    const base = "https://" + "www." + "youtube" + ".com/embed";
  const params = new URLSearchParams({
    autoplay: "1",
    playsinline: "1",
    rel: "0",
    enablejsapi: "1",
  });
  if (origin) params.set("origin", origin);

  if (source.kind === "playlist") {
    params.set("listType", "playlist");
    params.set("list", source.id);
    if (source.videoId) {
      return `${base}/${source.videoId}?${params.toString()}`;
    }
    return `${base}?${params.toString()}`;
  }

  return `${base}/${source.id}?${params.toString()}`;
}


  return `${base}${source.id}?${params.toString()}`;
}

export function Player() {
  const { nowPlaying, channels, tracks, setNowPlaying } = useFM();
  const channel = nowPlaying?.kind === "channel" ? channels.find((c) => c.id === nowPlaying.channelId) : undefined;
  const track = nowPlaying?.kind === "track" ? tracks.find((t) => t.id === nowPlaying.trackId) : undefined;
  const premium = nowPlaying?.kind === "premium" ? nowPlaying : undefined;
  const source = parseYouTubeSource(premium?.youtubeUrl ?? channel?.youtubeId ?? "");
  const useYouTube = source !== null;
  const src = track?.url ?? (channel && !useYouTube ? channel.mp3Url : "");
  const title = premium?.title ?? track?.title ?? (channel ? `${channel.name} Live` : "Tap Play to tune in");
  const sub =
    premium?.artist ??
    track?.artist ??
    (channel ? (useYouTube ? "Streaming via YouTube" : channel.tagline) : "ArshreeFM");
  const sessionKey = `${channel?.id ?? track?.id ?? premium?.id ?? "idle"}:${source?.kind ?? "audio"}:${source?.id ?? src}:${source?.videoId ?? ""}`;

  const handleStartDefault = () => {
    const firstWithLink = channels.find((c) => c.youtubeId.trim() !== "") ?? channels[0];
    if (firstWithLink) {
      setNowPlaying({ kind: "channel", channelId: firstWithLink.id });
    }
  };

  return (
    <PlaybackSession
      key={sessionKey}
      source={source}
      src={src}
      title={title}
      sub={sub}
      onStartDefault={handleStartDefault}
      onStop={nowPlaying ? () => setNowPlaying(null) : undefined}
    />
  );
}

function PlaybackSession({
  source,
  src,
  title,
  sub,
  onStartDefault,
  onStop,
}: {
  source: YouTubeSource | null;
  src: string;
  title: string;
  sub: string;
  onStartDefault: () => void;
  onStop: (() => void) | undefined;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [playing, setPlaying] = useState(Boolean(source));
  const [error, setError] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    let active = true;
    if (src) {
      a.src = src;
      a.play()
        .then(() => {
          if (active) setPlaying(true);
        })
        .catch(() => {
          if (active) setPlaying(false);
        });
    } else {
      a.pause();
      if (!source) setPlaying(false);
    }
    return () => {
      active = false;
      a.pause();
      a.removeAttribute("src");
      a.load();
    };
  }, [src, source]);

  const sendYouTubeCommand = (func: "playVideo" | "pauseVideo") => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
  };

  const toggle = () => {
    if (!source && !src) {
      onStartDefault();
      return;
    }

    if (source) {
      if (playing) {
        sendYouTubeCommand("pauseVideo");
        setPlaying(false);
      } else {
        sendYouTubeCommand("playVideo");
        setPlaying(true);
      }
      return;
    }

    const a = audio.current;
    if (!a || !src) return;
    if (a.paused) {
      a.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      a.pause();
      setPlaying(false);
    }
  };

  const embedSrc = source && origin ? buildYouTubeEmbedSrc(source, origin) : "";

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur">
      <audio
        ref={audio}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setError(true);
        }}
      />
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-royal text-primary-foreground">
          {playing ? (
            <div className="flex h-5 items-end gap-0.5">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="eq-bar h-full w-1 rounded bg-primary-foreground"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          ) : (
            <Radio className="h-5 w-5" />
          )}
        </div>
        {source && embedSrc && (
          <div className="h-20 w-36 shrink-0 overflow-hidden rounded-md border bg-black">
            <iframe
              ref={iframeRef}
              src={embedSrc}
              title="YouTube stream"
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{error ? "Stream unavailable" : sub}</p>
        </div>
        <Button
          size="icon"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="h-11 w-11 rounded-full shadow-gold"
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
        </Button>
        {onStop && (
          <Button
            variant="outline"
            size="icon"
            onClick={onStop}
            aria-label="Stop"
            className="rounded-full text-muted-foreground"
          >
            <Square className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
