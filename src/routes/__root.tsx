import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useNavigate,
  HeadContent,
  Scripts,
  retainSearchParams,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useMemo, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { FMProvider } from "../lib/fm-store";
import { Header } from "../components/fm/Header";
import { Player } from "../components/fm/Player";
import { Toaster } from "../components/ui/sonner";
import {
  channelSearchValidator,
  channelSearchKeys,
  channelLinksSearch,
  parseChannelSearch,
  replaceChannelLinksInAddress,
  replaceLiveMessageInAddress,
} from "@/lib/channel-links";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-sm text-muted-foreground">Tap below to open ArshreeFM Live</p>
      <a
        href="/"
        className="mt-4 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-gold"
      >
        Open Live Radio
      </a>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
          <a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  validateSearch: channelSearchValidator,
  search: { middlewares: [retainSearchParams([...channelSearchKeys])] },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ArshreeFM" },
      { name: "description", content: "ARSHREEFM — Live Web Radio. Listen to live devotional, musical and inspirational streams." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "ArshreeFM" },
      { property: "og:url", content: "https://YOUR-DOMAIN.COM" },
      { property: "og:title", content: "ARSHREEFM — Live Web Radio" },
      { property: "og:description", content: "Listen to live devotional, musical and inspirational streams on ARSHREEFM." },
      { property: "og:image", content: "https://your-domain.com" },
      { property: "og:image:secure_url", content: "https://your-domain.com" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "512" },
      { property: "og:image:height", content: "512" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "ARSHREEFM — Live Web Radio" },
      { name: "twitter:description", content: "Listen to live devotional, musical and inspirational streams on ARSHREEFM." },
      { name: "twitter:image", content: "https://your-domain.com" },
      { name: "theme-color", content: "#1e1b4b" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const channelSearch = useMemo(
    () => (typeof window === "undefined" ? search : parseChannelSearch(window.location.search)),
    [search],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <FMProvider
        channelSearch={channelSearch}
        onChannelLinksChange={(channels) => {
          replaceChannelLinksInAddress(channels);
          void navigate({
            to: ".",
            search: (prev) => {
              const next = { ...prev };
              delete next.devotional;
              delete next.bollywood;
              delete next.musical;
              delete next.inspirational;
              return { ...next, ...channelLinksSearch(channels) };
            },
            replace: true,
          });
        }}
        onLiveMessageChange={(message) => {
          replaceLiveMessageInAddress(message);
          void navigate({
            to: ".",
            search: (prev) => {
              const next = { ...prev };
              if (message) next.msg = message;
              else delete next.msg;
              return next;
            },
            replace: true,
          });
        }}
      >
        <Header />
        <Outlet />
        <Player />
        <Toaster />
      </FMProvider>
    </QueryClientProvider>
  );
}
