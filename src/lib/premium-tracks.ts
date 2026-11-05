import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type PremiumTrack = { id: string; track_title: string; artist_name: string; youtube_url: string; price_in_rupees: number };

export const premiumTracksQuery = queryOptions({
  queryKey: ["premium_tracks"],
  queryFn: async (): Promise<PremiumTrack[]> => {
    const { data, error } = await supabase
      .from("premium_tracks")
      .select("id, track_title, artist_name, youtube_url, price_in_rupees")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});
