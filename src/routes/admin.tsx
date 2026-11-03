import { createFileRoute } from "@tanstack/react-router";
import { Admin } from "./admin-fm";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "ArshreeFM Admin — Channel Management" },
      { name: "description", content: "Manage ArshreeFM channel links, dedications and payment activity." },
      { property: "og:title", content: "ArshreeFM Admin — Channel Management" },
      { property: "og:description", content: "Manage ArshreeFM streams and listener activity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});