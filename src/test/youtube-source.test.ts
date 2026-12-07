import { describe, expect, it } from "vitest";
import { parseYouTubeSource, youtubePlayerOptions } from "@/lib/youtube-source";

describe("YouTube source normalization", () => {
  it.each(["video", "playlist"] as const)("keeps %s playback inline", (kind) => {
    const id = kind === "video" ? "M7lc1UVf-VE" : "PL123_example";
    expect(youtubePlayerOptions({ kind, id }).playerVars).toMatchObject({ autoplay: 1, playsinline: 1, controls: 1, enablejsapi: 1 });
  });

  it("sets the current site origin for YouTube's JavaScript player API", () => {
    expect(youtubePlayerOptions({ kind: "video", id: "M7lc1UVf-VE" }, "https://arshreefm.lovable.app").playerVars)
      .toMatchObject({ enablejsapi: 1, origin: "https://arshreefm.lovable.app" });
  });

  it.each([
    "https://www.youtube.com/watch?v=M7lc1UVf-VE&t=12",
    "https://m.youtube.com/watch?v=M7lc1UVf-VE",
    "https://youtu.be/M7lc1UVf-VE?si=share",
    "https://m.youtube.com/shorts/M7lc1UVf-VE",
    "M7lc1UVf-VE",
  ])("extracts a video ID from %s", (input) => {
    expect(parseYouTubeSource(input)).toEqual({ kind: "video", id: "M7lc1UVf-VE" });
  });

  it.each([
    " PL123_example ",
    "https://www.youtube.com/playlist?list=PL123_example",
    "https://m.youtube.com/watch?v=M7lc1UVf-VE&list=PL123_example&index=2",
  ])("queues the whole playlist from %s", (input) => {
    const source = parseYouTubeSource(input);
    expect(source).toEqual({ kind: "playlist", id: "PL123_example" });
    if (!source) throw new Error("Expected playlist");
    expect(youtubePlayerOptions(source).playerVars).toEqual({ autoplay: 1, playsinline: 1, controls: 1, enablejsapi: 1, listType: "playlist", list: "PL123_example" });
  });

  it("does not configure a video as a playlist", () => {
    expect(youtubePlayerOptions({ kind: "video", id: "M7lc1UVf-VE" }).playerVars).not.toHaveProperty("listType");
  });

  it.each(["ordinary pasted text", "https://example.com/watch?v=M7lc1UVf-VE", "https://youtube.com/watch?v=bad"])("rejects invalid sources: %s", (input) => {
    expect(parseYouTubeSource(input)).toBeNull();
  });
});