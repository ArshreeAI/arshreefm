import { describe, expect, it } from "vitest";
import { parseYouTubeSource, youtubePlayerOptions } from "@/lib/youtube-source";

describe("YouTube source normalization", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXc&t=12",
    "https://m.youtube.com/watch?v=dQw4w9WgXc",
    "https://youtu.be/dQw4w9WgXc?si=share",
    "https://m.youtube.com/shorts/dQw4w9WgXc",
    "dQw4w9WgXc",
  ])("extracts a video ID from %s", (input) => {
    expect(parseYouTubeSource(input)).toEqual({ kind: "video", id: "dQw4w9WgXc" });
  });

  it.each([
    " PL123_example ",
    "https://www.youtube.com/playlist?list=PL123_example",
    "https://m.youtube.com/watch?v=dQw4w9WgXc&list=PL123_example&index=2",
  ])("queues the whole playlist from %s", (input) => {
    const source = parseYouTubeSource(input);
    expect(source).toEqual({ kind: "playlist", id: "PL123_example" });
    if (!source) throw new Error("Expected playlist");
    expect(youtubePlayerOptions(source).playerVars).toEqual({ autoplay: 1, playsinline: 1, listType: "playlist", list: "PL123_example" });
  });

  it("does not configure a video as a playlist", () => {
    expect(youtubePlayerOptions({ kind: "video", id: "dQw4w9WgXc" }).playerVars).not.toHaveProperty("listType");
  });

  it.each(["ordinary pasted text", "https://example.com/watch?v=dQw4w9WgXc", "https://youtube.com/watch?v=bad"])("rejects invalid sources: %s", (input) => {
    expect(parseYouTubeSource(input)).toBeNull();
  });
});