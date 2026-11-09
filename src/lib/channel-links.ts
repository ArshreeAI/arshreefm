import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import type { Channel } from "@/lib/fm-store";

const schema = z.object({
  devotional: fallback(z.string(), "").optional(),
  bollywood: fallback(z.string(), "").optional(),
  inspirational: fallback(z.string(), "").optional(),
  musical: fallback(z.string(), "").optional(),
});

export const channelSearchValidator = zodValidator(schema);
export type ChannelSearch = z.infer<typeof schema>;
export const channelSearchKeys = ["devotional", "bollywood", "inspirational", "musical"] as const;

export function applyChannelLinks(channels: Channel[], search: ChannelSearch): Channel[] {
  return channels.map((channel) => {
    const link = channel.id === "musical" ? search.bollywood ?? search.musical : search[channel.id];
    return link === undefined ? channel : { ...channel, youtubeId: link };
  });
}

export function channelLinksSearch(channels: Channel[]): ChannelSearch {
  return Object.fromEntries(channels.map((channel) => [channel.id === "musical" ? "bollywood" : channel.id, channel.youtubeId]));
}

/** Share the public listener page even when sharing from an admin address. */
export function listenerShareUrl(address: string, channels?: Channel[]): string {
  const url = new URL(address);
  url.pathname = "/";
  url.hash = "";
  if (channels) {
    for (const [key, value] of Object.entries(channelLinksSearch(channels))) {
      if (value !== undefined) url.searchParams.set(key, value);
    }
    url.searchParams.delete("musical");
  }
  return url.href;
}