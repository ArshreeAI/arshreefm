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
    if (value !== null) parsed[key] = value;
  }
  return parsed;
}

export function applyChannelLinks(channels: Channel[], search: ChannelSearch): Channel[] {
  return channels.map((channel) => {
    const link = channel.id === "musical" ? search.bollywood ?? search.musical : search[channel.id];
    return link === undefined ? channel : { ...channel, youtubeId: link };
  });
}

export function channelLinksSearch(channels: Channel[]): ChannelSearch {
  const search: ChannelSearch = Object.fromEntries(channels.map((channel) => [channel.id === "musical" ? "bollywood" : channel.id, channel.youtubeId]));
  const musical = channels.find((channel) => channel.id === "musical")?.youtubeId;
  if (musical !== undefined) search.musical = musical;
  return search;
}

export function channelLinksUrl(address: string, channels: Channel[]): string {
  const url = new URL(address);
  for (const [key, value] of Object.entries(channelLinksSearch(channels))) {
    if (value !== undefined) url.searchParams.set(key, value);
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
export function listenerShareUrl(address: string, channels?: Channel[]): string {
  const url = new URL(address);
  url.pathname = "/";
  url.hash = "";
  if (channels) {
    return channelLinksUrl(url.href, channels);
  }
  return url.href;
}