import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  applyChannelLinks,
  parseChannelSearch,
  replaceChannelLinksInAddress,
  replaceLiveMessageInAddress,
  type ChannelSearch,
} from "@/lib/channel-links";

export type ChannelId = "devotional" | "musical" | "inspirational";
export type Channel = { id: ChannelId; name: string; tagline: string; youtubeId: string; mp3Url: string };
export type Track = { id: string; title: string; artist: string; url: string; premium: boolean };
export type Dedication = {
  id: string; name: string; eventType: string; dedicatedTo: string; message: string; song: string;
  status: "Pending" | "Approved" | "Played"; createdAt: number;
};
export type Payment = { id: string; trackId: string; trackTitle: string; amount: number; method: "Card" | "UPI"; createdAt: number };
export type NowPlaying =
  | { kind: "channel"; channelId: ChannelId }
  | { kind: "track"; trackId: string }
  | { kind: "premium"; id: string; title: string; artist: string; youtubeUrl: string }
  | null;

type State = {
  channels: Channel[]; tracks: Track[]; dedications: Dedication[]; payments: Payment[];
  unlocked: string[]; visitors: number;
};

const sh = (n: number) => `https://soundhelix.com{n}.mp3`;

const initial: State = {
  channels: [
    { id: "devotional", name: "Devotional", tagline: "Bhajans, aartis & mantras", youtubeId: "PLYA2BGzDqSpU", mp3Url: sh(1) },
    { id: "musical", name: "Musical", tagline: "Melodies around the clock", youtubeId: "PLq-VqmVIEH9z6KBLI33JX-JC6yIDomo9J", mp3Url: sh(2) },
    { id: "inspirational", name: "Inspirational", tagline: "Stories that lift you up", youtubeId: "", mp3Url: sh(3) },
  ],
  tracks: [
    { id: "t1", title: "Morning Raga", artist: "Arshree Ensemble", url: sh(4), premium: false },
    { id: "t2", title: "Ganga Aarti", artist: "Temple Voices", url: sh(5), premium: false },
    { id: "t3", title: "Golden Hour", artist: "Arshree Studio", url: sh(6), premium: true },
    { id: "t4", title: "Shiva Tandav (Live)", artist: "Royal Choir", url: sh(7), premium: true },
    { id: "t5", title: "Rise Again", artist: "Inspire Collective", url: sh(8), premium: true },
    { id: "t6", title: "Midnight Sitar", artist: "Arshree Ensemble", url: sh(9), premium: true },
  ],
  dedications: [
    { id: "d1", name: "Amit", eventType: "Birthday", dedicatedTo: "Neha", message: "Happy birthday, Neha! May your year sparkle.", song: "Golden Hour", status: "Played", createdAt: Date.now() - 3600_000 },
    { id: "d2", name: "Priya", eventType: "Anniversary", dedicatedTo: "Rahul", message: "Ten wonderful years — here's to many more.", song: "Morning Raga", status: "Approved", createdAt: Date.now() - 7200_000 },
    { id: "d3", name: "Sana", eventType: "Other", dedicatedTo: "Ammi", message: "For the strongest woman I know.", song: "Ganga Aarti", status: "Pending", createdAt: Date.now() - 1800_000 },
  ],
  payments: [], unlocked: [], visitors: 0,
};

type Ctx = State & {
  nowPlaying: NowPlaying; setNowPlaying: (n: NowPlaying) => void;
  liveMessage: string; setLiveMessage: (message: string) => void;
  updateChannel: (id: ChannelId, patch: Partial<Channel>) => void;
  addDedication: (d: Omit<Dedication, "id" | "status" | "createdAt">) => void;
  setDedicationStatus: (id: string, status: Dedication["status"]) => void;
  recordPayment: (trackId: string, amount: number, method: Payment["method"], title?: string) => void;
};

const FMContext = createContext<Ctx | null>(null);
const KEY = "arshreefm-state-v1";

export function FMProvider({ children, channelSearch, onChannelLinksChange, onLiveMessageChange }: {
  children: ReactNode;
  channelSearch?: ChannelSearch;
  onChannelLinksChange?: (channels: Channel[]) => void;
  onLiveMessageChange?: (message: string) => void;
}) {
  const getActiveSearch = (): ChannelSearch => {
    const windowSearch = typeof window !== "undefined" ? parseChannelSearch(window.location.search) : {};
    return { ...windowSearch, ...(channelSearch ?? {}) };
  };

  const [state, setState] = useState<State>(() => ({
    ...initial,
    channels: applyChannelLinks(initial.channels, getActiveSearch()),
  }));
  const [nowPlaying, setNowPlaying] = useState<NowPlaying>(null);
  const [liveMessage, setLiveMessageState] = useState(() => getActiveSearch().msg ?? "");
  const loaded = useRef(false);

  useEffect(() => {
    const urlSearch = getActiveSearch();
    try {
      const raw = localStorage.getItem(KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<State>) : {};
      const mergedChannels = applyChannelLinks(saved.channels ?? initial.channels, urlSearch);
      setState((s) => ({
        ...s,
        ...saved,
        channels: mergedChannels,
        visitors: (saved.visitors ?? 0) + 1,
      }));
      replaceChannelLinksInAddress(mergedChannels);
      if (urlSearch.msg) {
        setLiveMessageState(urlSearch.msg);
        replaceLiveMessageInAddress(urlSearch.msg);
      }
    } catch {
      /* ignore */
    }
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (channelSearch) {
      setState((s) => ({ ...s, channels: applyChannelLinks(s.channels, channelSearch) }));
    }
  }, [channelSearch]);

  useEffect(() => {
    if (channelSearch?.msg !== undefined) {
      setLiveMessageState(channelSearch.msg);
    }
  }, [channelSearch?.msg]);

  useEffect(() => {
    if (loaded.current) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const value: Ctx = {
    ...state,
    nowPlaying,
    setNowPlaying,
    liveMessage,
    setLiveMessage: (message) => {
      const cleanMessage = message.trim();
      setLiveMessageState(cleanMessage);
      replaceLiveMessageInAddress(cleanMessage);
      onLiveMessageChange?.(cleanMessage);
    },
    updateChannel: (id, patch) => {
      const channels = state.channels.map((c) => (c.id === id ? { ...c, ...patch } : c));
      setState((s) => ({ ...s, channels }));
      if (patch.youtubeId !== undefined) {
        replaceChannelLinksInAddress(channels);
        onChannelLinksChange?.(channels);
      }
    },
    addDedication: (d) =>
      setState((s) => ({
        ...s,
        dedications: [{ ...d, id: crypto.randomUUID(), status: "Pending", createdAt: Date.now() }, ...s.dedications],
      })),
    setDedicationStatus: (id, status) =>
      setState((s) => ({
        ...s,
        dedications: s.dedications.map((d) => (d.id === id ? { ...d, status } : d)),
      })),
    recordPayment: (trackId, amount, method, title) =>
      setState((s) => {
        const t = title ? { title } : s.tracks.find((x) => x.id === trackId);
        return {
          ...s,
          unlocked: s.unlocked.includes(trackId) ? s.unlocked : [...s.unlocked, trackId],
          payments: [
            { id: crypto.randomUUID(), trackId, trackTitle: t?.title ?? trackId, amount, method, createdAt: Date.now() },
            ...s.payments,
          ],
        };
      }),
  };

  return <FMContext.Provider value={value}>{children}</FMContext.Provider>;
}

export function useFM() {
  const c = useContext(FMContext);
  if (!c) throw new Error("useFM outside FMProvider");
  return c;
}

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
