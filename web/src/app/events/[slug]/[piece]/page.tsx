import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArtworkStory, getArtworkStory } from "@/features/events";
import { getSiteSettings } from "@/sanity/lib/settings";

/**
 * One artwork in an event, at the address it had on the old site, e.g. /events/great-elephant-migration/02-calf.
 * QR codes displayed next to the works point here.
 */
type Props = { params: Promise<{ slug: string; piece: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, piece } = await params;
  const [artwork, settings] = await Promise.all([getArtworkStory(slug, piece), getSiteSettings()]);
  if (!artwork) return {};
  return {
    title: [artwork.title, settings.siteTitle].filter(Boolean).join(" | "),
    description: [artwork.artist, artwork.medium].filter(Boolean).join(" · ") || undefined,
  };
}

export default async function ArtworkPage({ params }: Props) {
  const { slug, piece } = await params;
  const [artwork, settings] = await Promise.all([getArtworkStory(slug, piece), getSiteSettings()]);
  if (!artwork) redirect(`/events/${encodeURIComponent(slug)}`);
  return <ArtworkStory artwork={artwork} backLabel={settings.labels.eventAllEvents} eventHref={`/events/${slug}`} />;
}
