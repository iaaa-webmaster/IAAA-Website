import Image from "next/image";
import { PortableText } from "next-sanity";
import { EditorialLink, Section, SectionHeading, SmartLink } from "@/components/ui";
import { imageProps } from "@/sanity/lib/image";
import type { ArtworkStoryData } from "./data";

/** A single artwork: photo and details, then the artist's statement and process photos. */
export function ArtworkStory({
  artwork: a,
  backLabel,
  eventHref,
}: {
  artwork: ArtworkStoryData;
  backLabel?: string;
  eventHref: string;
}) {
  return (
    <Section innerClassName="mx-auto flex max-w-[760px] flex-col gap-8">
      <header className="flex flex-col gap-3">
        {a.event ? <EditorialLink href={eventHref}>{a.event}</EditorialLink> : null}
        {a.title ? <SectionHeading>{a.title}</SectionHeading> : null}
        {a.artist ? (
          <p className="text-body text-secondary">
            {a.artistSlug ? (
              <SmartLink href={`/members/${a.artistSlug}`} className="font-semibold text-burgundy underline underline-offset-4">
                {a.artist}
              </SmartLink>
            ) : (
              a.artist
            )}
          </p>
        ) : null}
      </header>
      {a.image ? (
        // The intrinsic size is unknown here; Sanity returns the photo uncropped at this width.
        <Image src={a.image.src} alt={a.image.alt} width={1200} height={1500} sizes="(min-width: 810px) 760px, 100vw" className="h-auto w-full rounded-ds" priority />
      ) : null}
      {a.medium || a.dimensions ? (
        <p className="border-b border-subtle pb-6 text-meta text-caption">
          {[a.medium, a.dimensions].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {a.description ? <p className="whitespace-pre-line break-words text-body text-secondary">{a.description}</p> : null}
      {a.story.length > 0 ? (
        <div className="flex flex-col gap-4 break-words text-body text-secondary">
          <PortableText
            value={a.story}
            components={{
              block: {
                h3: ({ children }) => <h2 className="pt-6 font-serif text-card font-medium text-primary">{children}</h2>,
              },
              marks: {
                link: ({ value, children }) => (
                  <SmartLink href={value?.href ?? "#"} className="font-semibold text-burgundy underline underline-offset-4">
                    {children}
                  </SmartLink>
                ),
              },
              types: {
                imageWithAlt: ({ value }) => {
                  const img = imageProps(value, { width: 1400 });
                  return img ? (
                    <Image src={img.src} alt={img.alt} width={1400} height={1400} sizes="(min-width: 810px) 760px, 100vw" className="h-auto w-full rounded-ds" />
                  ) : null;
                },
              },
            }}
          />
        </div>
      ) : null}
      {backLabel ? (
        <div>
          <EditorialLink href="/events">{backLabel}</EditorialLink>
        </div>
      ) : null}
    </Section>
  );
}
