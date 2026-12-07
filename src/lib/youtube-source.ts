export type YouTubeSource = { kind: "video" | "playlist"; id: string };

const playlistId = /^(?:PL|UU|LL|FL|RD|OLAK5uy_)[A-Za-z0-9_-]+$/;
const videoId = /^[A-Za-z0-9_-]{11}$/;

/** Keep pasted admin text intact; normalize only at the playback boundary. */
export function parseYouTubeSource(input: string): YouTubeSource | null {
  const text = input.trim();
  if (playlistId.test(text)) return { kind: "playlist", id: text };
  if (videoId.test(text)) return { kind: "video", id: text };
  const urlText = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(urlText);
    if (!/^(?:(?:www|m|music)\.)?youtube\.com$|^(?:www\.)?youtu\.be$|^(?:www\.)?youtube-nocookie\.com$/i.test(url.hostname)) return null;
    // A watch URL with a list parameter represents the entire queue, not just v.
    const list = url.searchParams.get("list");
    if (list && playlistId.test(list)) return { kind: "playlist", id: list };
    const id = url.searchParams.get("v") ?? url.pathname.match(/\/(?:embed\/|shorts\/|live\/)?([A-Za-z0-9_-]{11})(?:\/|$)/)?.[1];
    return id && videoId.test(id) ? { kind: "video", id } : null;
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
      enablejsapi: 1 as const,
      ...(origin ? { origin } : {}),
      ...(source.kind === "playlist" ? { listType: "playlist" as const, list: source.id } : {}),
    },
  };
}