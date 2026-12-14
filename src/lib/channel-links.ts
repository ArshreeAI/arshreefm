import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import type { Channel } from "@/lib/fm-store";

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

export function parseChannelSearch(search: string): ChannelSearch {
  const params = new URLSearchParams(search);
  const parsed: ChannelSearch = {};
  for (const key of channelSearchKeys) {
    const value = params.get(key);
    if (value !== null && value.trim() !== "") {
      parsed[key] = value.trim();
    }
  }
  return parsed;
}

export function applyChannelLinks(channels: Channel[], search: ChannelSearch): Channel[] {
  return channels.map((channel) => {
    const rawLink =
      channel.id === "musical"
        ? (search.bollywood !== undefined ? search.bollywood : search.musical)
        : search[channel.id];
    if (rawLink === undefined) return channel;
    return { ...channel, youtubeId: rawLink.trim() };
  });
}

export function channelLinksSearch(channels: Channel[]): ChannelSearch {
  const search: ChannelSearch = {};
  for (const channel of channels) {
    const link = channel.youtubeId?.trim();
    if (!link) continue;
    if (channel.id === "musical") {
      search.bollywood = link;
      search.musical = link;
    } else {
      search[channel.id] = link;
    }
  }
  return search;
}

export function channelLinksUrl(address: string, channels: Channel[], liveMsg?: string): string {
  const url = new URL(address);
  const existingMsg = liveMsg !== undefined ? liveMsg.trim() : (url.searchParams.get("msg") ?? "").trim();

  // Clear old channel params before writing clean encoded ones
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

/** Share the public listener page even when sharing from an admin address. */
export function listenerShareUrl(address: string, channels?: Channel[], liveMsg?: string): string {
  const baseUrl = new URL(typeof window !== "undefined" ? window.location.href : address);
  baseUrl.pathname = "/";
  baseUrl.hash = "";
  if (channels) {
    return channelLinksUrl(baseUrl.href, channels, liveMsg);
  }
  return baseUrl.href;
}
