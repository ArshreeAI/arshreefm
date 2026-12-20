import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import type { Channel } from "@/lib/fm-store";
import { parseYouTubeSource } from "@/lib/youtube-source";

const schema = z.object({
  devotional: fallback(z.string(), "").optional(),
  bollywood: fallback(z.string(), "").optional(),
  inspirational: fallback(z.string(), "").optional(),
  musical: fallback(z.string(), "").optional(),
  msg: fallback(z.string(), "").optional(),
});

export const channelSearchValidator = zodValidator(schema);
export type ChannelSearch = z.infer<typeof schema>;
export const channelSearchKeys = ["devotional", "bollywood", "inspirational", "musical", "msg"] as const;

function compactYouTubeParam(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const parsed = parseYouTubeSource(trimmed);
  if (!parsed) return trimmed;
  // Save only the short ID (or v:list) instead of the entire https://youtube.com... URL
  if (parsed.kind === "playlist" && parsed.videoId) {
    return `${parsed.videoId}:${parsed.id}`;
  }
  return parsed.id;
}

function expandYouTubeParam(param: string): string {
  const trimmed = param.trim();
  if (!trimmed) return "";
  // Expand "videoId:playlistId" back into a clean watch+list URL
  if (trimmed.includes(":") && !trimmed.startsWith("http")) {
    const [v, list] = trimmed.split(":");
    return `https://youtube.com{v}&list=${list}`;
  }
  return trimmed;
}

export function parseChannelSearch(search: string): ChannelSearch {
  const params = new URLSearchParams(search);
  const parsed: ChannelSearch = {};
  for (const key of channelSearchKeys) {
    const value = params.get(key);
    if (value !== null && value.trim() !== "") {
      parsed[key] = key === "msg" ? value.trim() : expandYouTubeParam(value);
    }
  }
  return parsed;
}

export function applyChannelLinks(channels: Channel[], search: ChannelSearch): Channel[] {
  return channels.map((channel) => {
    const rawLink = channel.id === "musical" ? (search.bollywood || search.musical) : search[channel.id];
    const cleanLink = rawLink ? expandYouTubeParam(rawLink) : "";
    if (!cleanLink) return channel;
    return { ...channel, youtubeId: cleanLink };
  });
}

export function channelLinksSearch(channels: Channel[]): ChannelSearch {
  const search: ChannelSearch = {};
  for (const channel of channels) {
    const compact = compactYouTubeParam(channel.youtubeId ?? "");
    if (!compact) continue;
    const key = channel.id === "musical" ? "bollywood" : channel.id;
    search[key] = compact;
  }
  return search;
}

export function channelLinksUrl(address: string, channels: Channel[], liveMsg?: string): string {
  const url = new URL(address);
  const existingMsg = liveMsg !== undefined ? liveMsg.trim() : (url.searchParams.get("msg") ?? "").trim();

  channelSearchKeys.forEach((k) => url.searchParams.delete(k));

  for (const [key, value] of Object.entries(channelLinksSearch(channels))) {
    if (value && value.trim() !== "") {
      url.searchParams.set(key, value.trim());
    }
  }

  if (existingMsg) {
    url.searchParams.set("msg", existingMsg);
  }

  return url.href;
}

export function replaceChannelLinksInAddress(channels: Channel[]): void {
  if (typeof window === "undefined") return;
  window.history.replaceState(window.history.state, "", channelLinksUrl(window.location.href, channels));
}

export function replaceLiveMessageInAddress(message: string): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (message.trim()) url.searchParams.set("msg", message.trim());
  else url.searchParams.delete("msg");
  window.history.replaceState(window.history.state, "", url.href);
}

/** Share the public listener page with clean, short query parameters. */
export function listenerShareUrl(address: string, channels?: Channel[], liveMsg?: string): string {
  const baseUrl = new URL(typeof window !== "undefined" ? window.location.href : address);
  baseUrl.pathname = "/";
  baseUrl.hash = "";
  if (channels) {
    return channelLinksUrl(baseUrl.href, channels, liveMsg);
  }
  return baseUrl.href;
}
