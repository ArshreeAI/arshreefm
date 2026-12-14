export type YouTubeSource = {
  kind: "video" | "playlist";
  id: string;
  videoId?: string;
};

const playlistId = /^[A-Za-z0-9_-]{10,}$/;
const videoIdRegex = /^[A-Za-z0-9_-]{11}$/;

/** Keep pasted admin text intact; normalize only at the playback boundary. */
export function parseYouTubeSource(input: string): YouTubeSource | null {
  const text = input.trim();
  if (!text) return null;
  if (videoIdRegex.test(text)) return { kind: "video", id: text };
  if (playlistId.test(text)) return { kind: "playlist", id: text };

  const urlText = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(urlText);
    if (!/^(?:(?:www|m|music)\.)?youtube\.com$|^(?:www\.)?youtu\.be$|^(?:www\.)?youtube-nocookie\.com$/i.test(url.hostname)) {
      return null;
    }

    const list = url.searchParams.get("list");
    const vId =
      url.searchParams.get("v") ??
      url.pathname.match(/\/(?:embed\/|shorts\/|live\/)?([A-Za-z0-9_-]{11})(?:\/|$)/)?.[1];

    const validVideoId = vId && videoIdRegex.test(vId) ? vId : undefined;

    if (list && playlistId.test(list)) {
      return { kind: "playlist", id: list, videoId: validVideoId };
    }

    return validVideoId ? { kind: "video", id: validVideoId, videoId: validVideoId } : null;
  } catch {
    return null;
  }
}

export function youtubePlayerOptions(source: YouTubeSource, origin?: string) {
  return {
    playerVars: {
      autoplay: 1 as const,
      playsinline: 1 as const,
      controls: 1 as const,
      rel: 0 as const,
      enablejsapi: 1 as const,
      ...(origin ? { origin } : {}),
      ...(source.kind === "playlist"
        ? { listType: "playlist" as const, list: source.id }
        : {}),
    },
  };
}

export function youtubeEmbedUrl(source: YouTubeSource, origin?: string): string {
  const playerVars = youtubePlayerOptions(source, origin).playerVars;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(playerVars)) {
    params.set(key, String(value));
  }

  const videoId = source.kind === "playlist" ? source.videoId : source.id;
  const path = videoId ? `/${videoId}` : "";
  return `https://www.youtube.com/embed${path}?${params.toString()}`;
}
