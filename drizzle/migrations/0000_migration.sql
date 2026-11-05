CREATE TABLE public.premium_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  track_title text NOT NULL,
  artist_name text NOT NULL,
  youtube_url text NOT NULL,
  price_in_rupees integer NOT NULL DEFAULT 21,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.premium_tracks TO anon, authenticated;
GRANT ALL ON public.premium_tracks TO service_role;
ALTER TABLE public.premium_tracks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view premium tracks" ON public.premium_tracks FOR SELECT TO anon, authenticated USING (true);