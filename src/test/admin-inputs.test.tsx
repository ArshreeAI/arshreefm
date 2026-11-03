import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FMProvider } from "@/lib/fm-store";
import { Admin } from "@/routes/admin-fm";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Admin media fields", () => {
  it.each(["Devotional", "Musical", "Inspirational"])("edits and saves plain text for %s", (channel) => {
    render(<FMProvider><Admin /></FMProvider>);
    const youtube = screen.getByRole("textbox", { name: `${channel} YouTube playlist link` });
    const mp3 = screen.getByRole("textbox", { name: `${channel} MP3 stream URL` });
    const text = "https://www.youtube.com/playlist?list=PLexample&index=2";
    fireEvent.change(youtube, { target: { value: text } });
    fireEvent.change(mp3, { target: { value: "ordinary pasted text" } });
    expect(youtube).toHaveValue(text);
    expect(mp3).toHaveValue("ordinary pasted text");
    fireEvent.click(screen.getByRole("button", { name: `Update ${channel} YouTube link` }));
    fireEvent.click(screen.getByRole("button", { name: `Update ${channel} MP3 URL` }));
    fireEvent.click(screen.getByRole("button", { name: "Dedication Logs" }));
    fireEvent.click(screen.getByRole("button", { name: "Media Link Manager" }));
    expect(screen.getByRole("textbox", { name: `${channel} YouTube playlist link` })).toHaveValue(text);
    expect(screen.getByRole("textbox", { name: `${channel} MP3 stream URL` })).toHaveValue("ordinary pasted text");
  });
});