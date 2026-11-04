import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Users, Radio, IndianRupee, Receipt } from "lucide-react";
import { useFM, inr, type Channel } from "@/lib/fm-store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin-fm")({
  head: () => ({
    meta: [
      { title: "ArshreeFM Admin — Media, Dedications & Revenue" },
      { name: "description", content: "Manage ArshreeFM channel links, dedication logs and payment analytics." },
      { property: "og:title", content: "ArshreeFM Admin Dashboard" },
      { property: "og:description", content: "Operational dashboard for ArshreeFM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

const tabs = ["Media Link Manager", "Dedication Logs", "Payment & Usage Tracker"] as const;

export function Admin() {
  const [tab, setTab] = useState<(typeof tabs)[number]>(tabs[0]);
  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-32">
      <h1 className="text-2xl font-bold text-royal">ArshreeFM Admin Dashboard</h1>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{t}</button>
        ))}
      </div>
      <div className="mt-6">
        {tab === tabs[0] && <MediaManager />}
        {tab === tabs[1] && <DedicationLogs />}
        {tab === tabs[2] && <Tracker />}
      </div>
    </main>
  );
}

const field = "w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

function MediaManager() {
  const { channels } = useFM();
  return <div className="grid gap-4 md:grid-cols-3">{channels.map((c) => <ChannelEditor key={c.id} c={c} />)}</div>;
}

function ChannelEditor({ c }: { c: Channel }) {
  const { updateChannel } = useFM();
  const [yt, setYt] = useState(c.youtubeId);
  const [mp3, setMp3] = useState(c.mp3Url);
  const [saved, setSaved] = useState("");
  useEffect(() => setYt(c.youtubeId), [c.youtubeId]);
  useEffect(() => setMp3(c.mp3Url), [c.mp3Url]);
  const flash = (s: string) => { setSaved(s); setTimeout(() => setSaved(""), 1500); };
  return (
    <div className="rounded-2xl border bg-card p-4">
      <h3 className="font-bold">{c.name}</h3>
      <p className="mb-3 text-xs text-muted-foreground">YouTube takes priority when set.</p>
      <label htmlFor={`${c.id}-youtube`} className="text-xs text-muted-foreground">YouTube playlist link / video ID</label>
      <div className="mt-1 mb-3 flex gap-2">
        <Input id={`${c.id}-youtube`} name={`${c.id}-youtube`} type="text" aria-label={`${c.name} YouTube playlist link`} value={yt} onChange={(e) => setYt(e.currentTarget.value)} placeholder="YouTube link, PLxxxx or video ID" className={`${field} min-w-0`} />
        <Button type="button" aria-label={`Update ${c.name} YouTube link`} onClick={() => { updateChannel(c.id, { youtubeId: yt }); flash("YouTube updated"); }}>Update</Button>
      </div>
      <label htmlFor={`${c.id}-mp3`} className="text-xs text-muted-foreground">MP3 stream URL</label>
      <div className="mt-1 flex gap-2">
        <Input id={`${c.id}-mp3`} name={`${c.id}-mp3`} type="text" aria-label={`${c.name} MP3 stream URL`} value={mp3} onChange={(e) => setMp3(e.currentTarget.value)} className={`${field} min-w-0`} />
        <Button type="button" aria-label={`Update ${c.name} MP3 URL`} onClick={() => { updateChannel(c.id, { mp3Url: mp3 }); flash("MP3 updated"); }}>Update</Button>
      </div>
      {saved && <p className="mt-2 text-xs text-success">✓ {saved}</p>}
    </div>
  );
}

function DedicationLogs() {
  const { dedications, setDedicationStatus } = useFM();
  if (!dedications.length) return <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No dedications yet.</p>;
  const badge = { Pending: "bg-secondary text-muted-foreground", Approved: "bg-primary/15 text-primary", Played: "bg-success/15 text-success" };
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="text-left text-xs uppercase text-muted-foreground">
          <tr className="border-b">{["From", "Event", "To", "Song", "Message", "Status", "Actions"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
        </thead>
        <tbody>
          {dedications.map((d) => (
            <tr key={d.id} className="border-b last:border-0 align-top">
              <td className="p-3 font-semibold">{d.name}</td>
              <td className="p-3">{d.eventType}</td>
              <td className="p-3">{d.dedicatedTo}</td>
              <td className="p-3">{d.song}</td>
              <td className="max-w-[220px] p-3 text-muted-foreground">{d.message}</td>
              <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${badge[d.status]}`}>{d.status}</span></td>
              <td className="p-3">
                <div className="flex gap-1.5">
                  <button onClick={() => setDedicationStatus(d.id, "Approved")} className="rounded-md border px-2 py-1 text-xs text-primary">Approve</button>
                  <button onClick={() => setDedicationStatus(d.id, "Played")} className="rounded-md border px-2 py-1 text-xs text-success">Played</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tracker() {
  const { visitors, payments, nowPlaying } = useFM();
  const revenue = payments.reduce((s, p) => s + p.amount, 0);
  const stats = [
    { label: "Total Visitors", value: visitors.toLocaleString("en-IN"), Icon: Users },
    { label: "Active Streams", value: nowPlaying ? "1" : "0", Icon: Radio },
    { label: "Total Revenue", value: inr(revenue), Icon: IndianRupee },
    { label: "Payments", value: String(payments.length), Icon: Receipt },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border bg-card p-4">
            <Icon className="h-5 w-5 text-accent" />
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border bg-card">
        <h3 className="border-b p-4 font-bold">Revenue Ledger</h3>
        {payments.length ? (
          <ul>{payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between border-b p-4 text-sm last:border-0">
              <div><p className="font-semibold">{p.trackTitle}</p><p className="text-xs text-muted-foreground">{p.method} · {new Date(p.createdAt).toLocaleString("en-IN")}</p></div>
              <span className="font-bold text-primary">{inr(p.amount)}</span>
            </li>
          ))}</ul>
        ) : <p className="p-8 text-center text-muted-foreground">No payments yet.</p>}
      </div>
    </div>
  );
}
