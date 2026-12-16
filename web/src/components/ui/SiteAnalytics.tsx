"use client";

import { Analytics } from "@vercel/analytics/next";

/** Vercel Web Analytics. Query strings and hashes are dropped: invite links carry a private token in `?invite=`. */
export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        url.search = "";
        url.hash = "";
        return { ...event, url: url.toString() };
      }}
    />
  );
}
