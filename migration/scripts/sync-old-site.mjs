/**
 * Adds content from the old Google Sites site that the original migration did not bring over:
 *   - the story (statement, price, process photos) on each Great Elephant Migration artwork
 *   - the Indigo Kinship artwork (15-community), which had no document
 *   - news items from the old home page, as unpublished drafts
 *   - the /news page, and the 8-item cap with "View all news" on the home page
 *
 * Additive only: createIfNotExists and setIfMissing, no deletes, no overwriting of existing values.
 * Safe to re-run. Prints the plan by default; pass --apply to write.
 *
 *   OUT_DIR=extracted/audit node scripts/extract.mjs         # crawl first
 *   DATASET=production node scripts/sync-old-site.mjs [--apply]
 */
import { readFileSync, createReadStream } from "node:fs";
import { basename } from "node:path";
import { client, DATASET } from "./target.mjs";

const APPLY = process.argv.includes("--apply");
const DIR = "extracted/audit";
const GEM = "/events/great-elephant-migration";
const page = (path) => JSON.parse(readFileSync(`${DIR}/pages/${path.slice(1).replaceAll("/", "__")}.json`, "utf8"));
const pages = JSON.parse(readFileSync(`${DIR}/extract.json`, "utf8")).pages.map((p) => p.path);
const norm = (s) => (s ?? "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "");
let n = 0;
const key = () => `sync${(n++).toString(36)}`;

async function image(file, alt) {
  const id = APPLY
    ? (await client.assets.upload("image", createReadStream(`${DIR}/${file}`), { filename: basename(file) }))._id
    : "dry-run";
  return { _type: "imageWithAlt", alt, asset: { _type: "reference", _ref: id } };
}

function textBlock(b) {
  const markDefs = [];
  const children = (b.segments?.length ? b.segments : [{ text: b.text }]).map((s) => {
    const marks = [];
    if (s.href && /^(https?:|mailto:)/.test(s.href)) {
      const k = key();
      markDefs.push({ _type: "link", _key: k, href: s.href });
      marks.push(k);
    }
    return { _type: "span", _key: key(), text: s.text, marks };
  });
  return { _type: "block", _key: key(), style: /^h\d$/.test(b.type) ? "h3" : "normal", markDefs, children };
}

async function story(p, known, alt) {
  const out = [];
  let mainImageSkipped = false;
  const already = norm(known.join(" "));
  for (const b of p.blocks) {
    if (b.type === "embed") continue;
    if (b.type === "image") {
      if (!b.file) continue;
      if (!mainImageSkipped) { mainImageSkipped = true; continue; }
      out.push({ _key: key(), ...(await image(b.file, alt)) });
      continue;
    }
    const t = norm(b.text.replace(/^(Medium|Dimensions|Description of Artwork)\s*[-:]*/i, ""));
    if (!t || t === "descriptionofartwork" || already.includes(t)) continue;
    out.push(textBlock(b));
  }
  return out;
}

const log = [];
const tx = client.transaction();

// 1. Elephant artwork pages
const artworks = await client.fetch(
  `*[_type == "artwork" && legacyUrl match "great-elephant-migration" && !(_id in path("drafts.**"))]{
     _id, title, medium, dimensions, description, legacyUrl, "has": defined(story),
     "artist": coalesce(artist.member->name, artist.name)}`,
);
for (const path of pages.filter((p) => p.startsWith(GEM + "/"))) {
  const p = page(path);
  const a = artworks.find((x) => x.legacyUrl.toLowerCase() === path.toLowerCase());
  if (a) {
    if (a.has) { log.push(`skip  ${path}  (already has a story)`); continue; }
    const s = await story(p, [a.title, a.artist, a.medium, a.dimensions, a.description].filter(Boolean), `${a.title} by ${a.artist}`);
    log.push(`story ${path}  -> ${a._id}  (${s.filter((x) => x._type === "block").length} paragraphs, ${s.filter((x) => x._type !== "block").length} photos)`);
    if (s.length) tx.patch(a._id, (x) => x.setIfMissing({ story: s }));
  } else if (path === `${GEM}/15-community`) {
    const id = "artwork-gem-15-community-indigo-kinship";
    const find = (re) => p.blocks.find((b) => b.text && re.test(b.text))?.text.replace(re, "").trim();
    const title = p.blocks.find((b) => b.type === "h1").text;
    const fields = {
      title,
      medium: find(/^Medium\s*-\s*/),
      dimensions: find(/^Dimensions\s*-\s*/),
      description: find(/^Description of Artwork:\s*/),
    };
    const artist = "Fremont Art Association & IAAA";
    const first = p.blocks.find((b) => b.type === "image" && b.file);
    const s = await story(p, [...Object.values(fields)], title);
    log.push(`new   ${path}  -> ${id}  (${title}), and add it to the event's artwork list`);
    tx.createIfNotExists({
      _id: id, _type: "artwork", ...fields, legacyUrl: path, year: 2026, series: "Community",
      artist: { artistType: "name", name: artist },
      image: await image(first.file, `${title} by ${artist}`), story: s,
    });
    const ev = await client.getDocument("event-great-elephant-migration");
    if (!ev.artworks.some((r) => r._ref === id)) {
      const after = ev.artworks.find((r) => r._ref.startsWith("artwork-gem-15-"));
      tx.patch(ev._id, (x) =>
        x.ifRevisionId(ev._rev).insert("after", after ? `artworks[_key=="${after._key}"]` : "artworks[-1]", [
          { _type: "reference", _key: "gem15community", _ref: id },
        ]),
      );
    }
  } else log.push(`WARN  ${path}  no matching artwork`);
}

// 2. News from the old home page, as drafts, ahead of the existing items (which are ordered 1..8)
const old = (path) => `https://www.indianamericanartists.org${path}`;
const news = [
  ["majella-finding-beauty", "Majella Pinto at Finding Beauty in Nature", "b81e5ed7ee6f5a1e.png", old("/member-bios/members/majella-pinto")],
  ["gem-family-gathering", "The Great Elephant Migration: A Family Gathering", "e95657cebd38e4ce.jpg", old(GEM)],
  ["dipti-art-bias", "Dipti Irla: Group exhibition at Art Bias", "cc362cd86c04f0ae.png", old("/member-bios/members/dipti-irla")],
  ["manjushree-best-of-show", "Manjushree Roy: Best of Show Award", "843865c73e86c164.png", undefined],
  ["raji-sf-open-studios", "Raji Musinipally at SF Open Studios", "6deac2eaa7c0fbac.png", old("/member-bios/members/raji-musinipally")],
  ["more-the-merrier-2026", "Sujata Tibrewala, Charmaine Hussain and Ketaki Adi: More the Merrier 2026", "1a72c6e0633b8ff7.png", old("/member-bios/founding-members/sujata-tibrewala")],
  ["sujata-canvasrebel", "Sujata Tibrewala: CanvasRebel Spotlight", null /* the old site shows a different publication's graphic here */, "https://canvasrebel.com/meet-sujata-tibrewala/"],
];
for (const [i, [slug, title, file, url]] of news.entries()) {
  const id = `newsItem-home-2026-${slug}`;
  if (await client.getDocument(id)) { log.push(`skip  news  ${title}  (already published)`); continue; }
  log.push(`draft news  ${title}  ${url ?? "(no link)"}`);
  tx.createIfNotExists({
    _id: `drafts.${id}`, _type: "newsItem", title, order: (i + 1) / 10,
    ...(url ? { url } : {}), ...(file ? { image: await image(`images/${file}`, title) } : {}),
  });
}

// 3. /news page, and the cap on the home page
if (!(await client.fetch(`count(*[_type == "page" && slug.current == "news"])`))) {
  log.push("new   page /news");
  tx.createIfNotExists({
    _id: "page-news", _type: "page", title: "News", slug: { _type: "slug", current: "news" },
    seo: { _type: "seo", title: "Member news | Indian American Artists Association", description: "Exhibitions, awards, press and other news from IAAA members." },
    pageBuilder: [{ _key: "allNews", _type: "newsSection", eyebrow: "From our community", heading: "All member news", tone: "blossom" }],
  });
}
const home = await client.fetch(`*[_id == "page-home"][0]{_rev, "s": pageBuilder[_type == "newsSection"][0]{_key, limit, moreLink}}`);
if (home?.s && !home.s.limit && !home.s.moreLink) {
  log.push('set   home news section: show 8, "View all news" -> /news');
  const at = `pageBuilder[_key=="${home.s._key}"]`;
  tx.patch("page-home", (x) =>
    x.ifRevisionId(home._rev).setIfMissing({
      [`${at}.limit`]: 8,
      [`${at}.moreLink`]: { _type: "cta", label: "View all news", href: "/news", style: "secondary" },
    }),
  );
}

console.log(log.join("\n"));
if (!APPLY) console.log(`\nDry run against "${DATASET}". Nothing written. Re-run with --apply.`);
else {
  const r = await tx.commit();
  console.log(`\nApplied to "${DATASET}": ${r.results.length} operations, transaction ${r.transactionId}`);
}
