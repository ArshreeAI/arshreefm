import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { parseYouTubeSource } from "@/lib/youtube-source";

const input = z.object({
  passcode: z.string().min(1).max(200),
  trackTitle: z.string().trim().min(1).max(200),
  artistName: z.string().trim().min(1).max(200),
  youtubeUrl: z.string().trim().min(1).max(500),
});

/** Admin-only insert: the table is read-only for visitors, so writes go through this passcode check. */
export const addPremiumTrack = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data }) => {
    const expected = process.env["ADMIN_PASSCODE"];
    if (!expected) return { ok: false as const, error: "Admin passcode is not set up yet." };
    if (data.passcode !== expected) return { ok: false as const, error: "Wrong admin passcode." };
    if (!parseYouTubeSource(data.youtubeUrl)) return { ok: false as const, error: "That doesn't look like a YouTube link." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("premium_tracks").insert({
      track_title: data.trackTitle, artist_name: data.artistName, youtube_url: data.youtubeUrl,
    });
    if (error) { console.error(error); return { ok: false as const, error: "Could not save the track." }; }
    return { ok: true as const };
  });
