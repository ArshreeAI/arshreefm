import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FMProvider, useFM, type Channel } from "@/lib/fm-store";
import { applyChannelLinks, channelLinksSearch, channelLinksUrl, listenerShareUrl, parseChannelSearch, replaceChannelLinksInAddress } from "@/lib/channel-links";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const channels: Channel[] = [
  { id: "devotional", name: "Devotional", tagline: "", youtubeId: "old", mp3Url: "" },
  { id: "musical", name: "Musical", tagline: "", youtubeId: "old", mp3Url: "" },
  { id: "inspirational", name: "Inspirational", tagline: "", youtubeId: "old", mp3Url: "" },
];
const links = {
  devotional: "https://www.youtube.com/watch?v=M7lc1UVf-VE&list=PL123_example",
  bollywood: "https://youtu.be/M7lc1UVf-VE?si=shared",
  inspirational: "PL123_example",
};

function Probe() {
  const fm = useFM();
  return <>
    {fm.channels.map((c) => <output key={c.id} data-testid={c.id}>{c.youtubeId}</output>)}
    <button onClick={() => fm.updateChannel("musical", { youtubeId: links.bollywood })}>Save</button>
  </>;
}

describe("Shared channel URLs", () => {
  it("restores all three URLs exactly, mapping bollywood to the musical channel", () => {
    const restored = applyChannelLinks(channels, links);
    expect(restored.map((c) => c.youtubeId)).toEqual(Object.values(links));
    expect(channelLinksSearch(restored)).toEqual({ ...links, musical: links.bollywood });
  });
  it("prioritizes incoming URLs over the receiver's saved links", () => {
    localStorage.setItem("arshreefm-state-v1", JSON.stringify({ channels }));
    render(<FMProvider channelSearch={links}><Probe /></FMProvider>);
    expect(screen.getByTestId("devotional")).toHaveTextContent(links.devotional);
    expect(screen.getByTestId("musical")).toHaveTextContent(links.bollywood);
    expect(screen.getByTestId("inspirational")).toHaveTextContent(links.inspirational);
  });
  it("publishes changed YouTube links to URL state on save", () => {
    const update = vi.fn();
    render(<FMProvider onChannelLinksChange={update}><Probe /></FMProvider>);
    fireEvent.click(screen.getByText("Save"));
    const savedChannels = update.mock.calls[0]?.[0];
    expect(savedChannels).toBeDefined();
    if (!savedChannels) throw new Error("Expected saved channel links");
    expect(channelLinksSearch(savedChannels).bollywood).toBe(links.bollywood);
  });
  it("shares a listener URL preserving encoded nested query parameters", () => {
    const params = new URLSearchParams(links);
    const shared = new URL(listenerShareUrl(`https://arshreefm.lovable.app/admin-fm?${params}`));
    expect(shared.pathname).toBe("/");
    expect(Object.fromEntries(shared.searchParams)).toEqual(links);
  });
  it("round-trips full YouTube links through encoded address parameters", () => {
    const fullLink = "https://www.youtube.com/watch?v=M7lc1UVf-VE&list=PL123_example&index=2";
    const active = applyChannelLinks(channels, { devotional: fullLink, bollywood: links.bollywood, inspirational: links.inspirational });
    const address = channelLinksUrl("https://arshreefm.lovable.app/admin?keep=this#media", active);
    const parsed = parseChannelSearch(new URL(address).search);
    expect(new URL(address).searchParams.get("devotional")).toBe(fullLink);
    expect(address).toContain("%26list%3D");
    expect(parsed.devotional).toBe(fullLink);
    expect(parsed.bollywood).toBe(links.bollywood);
    expect(parsed.musical).toBe(links.bollywood);
    expect(new URL(address).searchParams.get("keep")).toBe("this");
  });
  it("writes encoded channel links into the address and reads them back", () => {
    const fullLink = "https://www.youtube.com/watch?v=M7lc1UVf-VE&list=PL123_example&index=2";
    const active = applyChannelLinks(channels, { devotional: fullLink, bollywood: links.bollywood, inspirational: links.inspirational });
    window.history.replaceState(window.history.state, "", "/?keep=this");
    replaceChannelLinksInAddress(active);

    const address = new URL(window.location.href);
    expect(address.searchParams.get("devotional")).toBe(fullLink);
    expect(address.searchParams.get("bollywood")).toBe(links.bollywood);
    expect(address.searchParams.get("musical")).toBe(links.bollywood);
    expect(address.searchParams.get("inspirational")).toBe(links.inspirational);
    expect(address.searchParams.get("keep")).toBe("this");
    expect(parseChannelSearch(window.location.search).devotional).toBe(fullLink);
  });
  it("supports legacy musical parameters and explicit empty links", () => {
    expect(applyChannelLinks(channels, { musical: "legacy", devotional: "" }).map((c) => c.youtubeId)).toEqual(["", "legacy", "old"]);
  });
  it("includes all active browser-local channel links in a share even before the address updates", () => {
    const active = applyChannelLinks(channels, links);
    const shared = new URL(listenerShareUrl("https://arshreefm.lovable.app/admin?devotional=stale&musical=legacy#media", active));
    expect(shared.pathname).toBe("/");
    expect(shared.hash).toBe("");
    expect(Object.fromEntries(shared.searchParams)).toEqual({ ...links, musical: links.bollywood });
  });
});