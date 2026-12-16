import Image from "next/image";
import { Button, Section, SectionHeading, SectionLabel, SmartLink, type SectionTone } from "@/components/ui";

export interface NewsEntry {
  title: string;
  /** Without one the card is not a link. */
  href?: string;
  /** Cropped 4:5 by the caller. Without one the card shows an empty tinted area, so rows stay aligned. */
  imageUrl?: string;
}

export interface MemberNewsProps {
  eyebrow?: string;
  heading?: string;
  items: NewsEntry[];
  /** Show only the first `limit` items. */
  limit?: number;
  moreLink?: { label: string; href: string };
  tone?: SectionTone;
}

export function MemberNews({ eyebrow, heading, items, limit, moreLink, tone }: MemberNewsProps) {
  if (items.length === 0) return null;
  return (
    <Section divider tone={tone} innerClassName="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-4">
        {eyebrow ? <SectionLabel>{eyebrow}</SectionLabel> : null}
        {heading ? <SectionHeading>{heading}</SectionHeading> : null}
      </div>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-8 tablet:grid-cols-2 desktop:grid-cols-4">
        {items.slice(0, limit).map((item, i) => (
          <li key={i} className="flex">
            <NewsCard {...item} />
          </li>
        ))}
      </ul>
      {moreLink ? (
        <div className="flex justify-center">
          <Button href={moreLink.href} variant="secondary">
            {moreLink.label}
          </Button>
        </div>
      ) : null}
    </Section>
  );
}

function NewsCard({ title, href, imageUrl }: NewsEntry) {
  const card = "flex w-full flex-col overflow-hidden rounded-ds border border-subtle bg-white/60";
  const body = (
    <>
      <span className="relative block aspect-[4/5] w-full bg-subtle/40">
        {imageUrl ? (
          // Decorative: the title below is the link's name.
          <Image
            src={imageUrl}
            alt=""
            fill
            sizes="(min-width: 1200px) 262px, (min-width: 810px) 50vw, 100vw"
            className="object-cover"
          />
        ) : null}
      </span>
      <span className="flex flex-1 items-center justify-center p-4 text-center font-serif text-[1.125rem] font-medium leading-snug text-primary">
        {title}
      </span>
    </>
  );
  return href ? (
    <SmartLink
      href={href}
      className={`${card} transition-colors duration-400 ease-ds hover:border-pacific hover:bg-white active:border-burgundy active:bg-white`}
    >
      {body}
    </SmartLink>
  ) : (
    <div className={card}>{body}</div>
  );
}
