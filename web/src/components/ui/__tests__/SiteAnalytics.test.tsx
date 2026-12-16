import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

type Props = { beforeSend: (event: { url: string }) => { url: string } };
const seen = vi.hoisted(() => ({}) as Record<string, Props>);

vi.mock("@vercel/analytics/next", () => ({
  Analytics: (props: Props) => {
    seen.analytics = props;
    return null;
  },
}));
vi.mock("@vercel/speed-insights/next", () => ({
  SpeedInsights: (props: Props) => {
    seen.speedInsights = props;
    return null;
  },
}));

import { SiteAnalytics } from "../SiteAnalytics";

describe("SiteAnalytics", () => {
  it.each(["analytics", "speedInsights"])("%s does not report invite tokens", (name) => {
    render(<SiteAnalytics />);
    const sent = seen[name].beforeSend({ url: "https://example.org/join/profile?invite=secret#top" });
    expect(sent.url).toBe("https://example.org/join/profile");
  });
});
