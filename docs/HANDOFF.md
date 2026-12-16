# IAAA website: runbook and handoff checklist

This document is for the person who will own and run the IAAA website after handoff. It covers what each part does, how to do the routine tasks, what to watch for, and the steps to move every account to the organisation.

Read the root `README.md` for the architecture diagrams first. Each folder also has its own README.

## 1. What is where

| Part | Folder | What it does | Hosted on |
|---|---|---|---|
| Public website | `web/` | Next.js site that visitors see | Vercel project `iaaa-site` (root directory `web`) |
| Content editor | `studio/` | Sanity Studio where staff edit content | Sanity-hosted Studio (`sanity deploy`) |
| Content store | Sanity project `jh3pdn6m` | Pages, members, artworks, events, news | Sanity; datasets `production` (public) and `staging` (private) |
| Legacy import | `migration/` | Scripts that scraped the old Google Sites site into Sanity | Run from a laptop; not deployed |
| Artist invites and press form | `google-form-workflow/` | Google Form, sheet allowlist and Apps Script that create Sanity drafts and send invites | Google Drive and Apps Script |
| Code | GitHub `OUTATIME-FANBOYS/IAAA-Website` | Source, reviews and CI | GitHub |

**Data flow:** staff edit in the Studio → Sanity stores the content → the website reads it (cached for up to 60 seconds, with live updates in the browser) → Vercel serves the site.

**Branches:** `develop` is the working branch. Every change goes through a pull request into `develop`. Promote `develop` to `main` when a release is ready; Vercel deploys `main` to production (check that the production branch is `main` in the Vercel project settings).

## 2. Accounts and owners

Fill in the new owner before handoff, then tick each line when it is done.

| Service | What we use it for | Current owner | Organisation owner | Done |
|---|---|---|---|---|
| GitHub | Repo, reviews, CI, branch rulesets | personal account | | [ ] |
| Vercel | Website hosting, environment variables, domain | personal account | | [ ] |
| Sanity | Content store and Studio, project `jh3pdn6m` | personal account | | [ ] |
| Google (Drive, Sheets, Apps Script) | Members allowlist sheet, Google Form, invite and press scripts | personal account | | [ ] |
| Domain registrar and DNS | The website domain | | | [ ] |
| Meta (Instagram) | Token for the Instagram feed, account `@artistsiaaa` | | | [ ] |
| Mailchimp | Newsletter sign-up | | | [ ] |
| Google Apps Script web app | Call for leads sheet | | | [ ] |

Rule: every account is owned by an organisation address or group, with at least two people able to recover it. Use two-factor authentication on all of them.

## 3. Environment variables

Set these in Vercel for the `iaaa-site` project. Never commit values, and never put secrets in `NEXT_PUBLIC_` variables.

| Name | Where | Purpose | Secret |
|---|---|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Vercel, Studio | Sanity project id (`jh3pdn6m`) | No |
| `NEXT_PUBLIC_SANITY_DATASET` | Vercel | `production` for the live site | No |
| `SANITY_API_READ_TOKEN` | Vercel (optional) | Read token for private datasets such as `staging` previews | Yes |
| `SANITY_API_WRITE_TOKEN` | Vercel, Production only | Editor token. Creates unpublished member and artwork drafts from the profile form, and sends the report | Yes |
| `INSTAGRAM_ACCESS_TOKEN` | Vercel (optional) | Shows the latest Instagram posts on the home page | Yes |
| `MAILCHIMP_API_KEY`, `MAILCHIMP_LIST_ID` | Vercel | Newsletter sign-up | Yes (key) |
| `CALL_FOR_LEADS_SCRIPT_URL` | Vercel | Apps Script web app that writes call-for-leads sign-ups to the sheet | Treat as secret |
| `SANITY_STUDIO_SITE_URL` | Studio deploy | The public website address used in invite links | No |
| `SANITY_STUDIO_DATASET` | Local Studio only | Pick `staging` when working locally | No |

Google Apps Script properties (set in Project Settings, not in code): `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_WRITE_TOKEN` (a separate token from Vercel's), `ADMIN_EMAIL`, `FORM_URL`, `DRY_RUN`.

## 4. Routine tasks

### 4.1 Edit content in the Studio
1. Open the Studio and sign in with the organisation account.
2. Make the change and check the preview, then **Publish**. Nothing is public until you publish.
3. The website picks up changes within about a minute.

### 4.2 Add or update a member, artwork or event
- Members and artworks are in the Studio under **Community** and **Artworks**. Use **Publish** when the content is approved.
- Events are under **Events & news**. Each event can have a project report group, see 4.6.
- Member photos and artwork images must have permission from the artist. Check with the artist before publishing (this is an open TODO).

### 4.3 Add a news item
Open **Events & news → News items**, create the item, add a link to the source (https only), and publish.

### 4.4 Review artist submissions from the Google Form
1. Artists sign in with Google and submit the form. Their address is checked against the **Allowlist** sheet tab.
2. Press and feature items become **drafts** in the Studio. Find them under News items, review them, then publish.
3. Unknown addresses are rejected and the admin gets an email. Check the **Log** tab for each action.
4. The **Status** column in the form responses shows what happened to each row. `Done: drafts…` means a draft was created. `Needs review` means the item type is not handled automatically yet (profile updates and artworks). `Error:` means something needs fixing in the sheet.
5. Processed rows can be moved to an archive tab. Delete archives after 90 days.

### 4.5 Invite a member to submit
1. Add the artist to the **Allowlist** tab with their address, Sanity member id (`member-…`), name and `active = TRUE`. Leave `inviteSentAt` empty.
2. The daily job at 9am emails the form link to each active row with no `inviteSentAt`, fills in `inviteSentAt`, and logs it.
3. To stop an invite, set `active` to `FALSE` before 9am. To stop all invites, set `DRY_RUN` to `true` in Apps Script.

### 4.6 Generate an event report (once PR #56 is merged)
- An Administrator opens the Event in the Studio and clicks **Create report**. The report is generated from the published version of the event.
- The PDF is attached to the event. Regenerating replaces the reference. Old PDFs and extra files stay in Sanity.
- If the event has unpublished changes, the dialog warns you. Publish first if you want those changes in the report.

### 4.7 Release a website change
1. Create a branch from `develop`, make the change, and open a pull request into `develop`.
2. Wait for the checks **web** and **studio** to pass (see the CI workflow). A code owner must review, and the rules require pull requests.
3. Merge into `develop`. Preview deployments show the change in Vercel.
4. When `develop` is ready, open a pull request from `develop` into `main` and merge it. This deploys to production.

### 4.8 Back up Sanity before a risky change
From the `studio/` folder, run:

```bash
npx sanity dataset export production ~/Documents/iaaa-backups/production-$(date +%Y%m%d-%H%M).tar.gz
```

Store backups somewhere the organisation can access. A full export with images is around 200 MB.

### 4.9 Re-import from the legacy site (only when needed)
The legacy site is the Google Sites copy at `indianamericanartists.org`. Only do this if the site content has changed there and you want those changes in Sanity.

1. Back up production first (4.8).
2. Run the steps in `migration/README.md`, starting with `DATASET=staging`.
3. Validate staging (`validate.mjs`) and check the counts.
4. Load production only after reviewing the list of changes. The loader replaces migrated documents, so Studio edits made since the last import would be lost. For a production run that only fills empty fields, use `PRESERVE=1`.

### 4.10 Rotate a secret
1. Create the new token in the owner's account (Sanity: **API → Tokens**).
2. Update the value in Vercel (or Apps Script properties), redeploy, and check the site and the form.
3. Revoke the old token.

## 5. Troubleshooting

| Symptom | Likely cause | What to do |
|---|---|---|
| Studio shows a different content set from the website | Studio and website use different datasets | Check `NEXT_PUBLIC_SANITY_DATASET` in Vercel and the Studio's dataset |
| Form row has no Status | Triggers not installed, or the row arrived before setup | Run `setupTriggers` in Apps Script, then wait up to 15 minutes |
| Form row says `Rejected: not on allowlist` | The sign-in address is not in the Allowlist | Add the address with `active = TRUE` |
| Form row says `Error: link must be a full https address` | The link does not start with `https://` | Correct the link in the sheet, then the retry job picks it up |
| Invite emails not arriving | `active` is `FALSE`, `inviteSentAt` already filled, or `DRY_RUN` is `true` | Check the Log tab |
| Instagram section empty | `INSTAGRAM_ACCESS_TOKEN` missing or expired | Create a new long-lived token and set it in Vercel |
| Live updates not appearing | Vercel domain not in Sanity CORS origins | Add the domain in Sanity (credentials off) |
| Build fails on Vercel after a dependency change | Lockfile out of sync | Regenerate `package-lock.json` on a fresh install and retry |

## 6. Known gaps

- Artwork uploads through the Google Form are not built. Profile updates are flagged for review, not written to Sanity.
- Press items are not linked to a member.
- Sanity dependencies have moderate advisories in the Sanity tooling; the upgrade is planned (see `SECURITY.md`).
- The report button and report preview are being finished (see the root `TODO.md`).
- Some artworks have no title (check in the Studio).

The full open list is in `TODO.md`.

## 7. Handoff checklist

**Phase 1: Preparation**
- [ ] Owner named and agreed.
- [ ] Vercel team plan decided (Hobby is for personal use).
- [ ] Sanity plan checked against expected use.
- [ ] Shared password manager set up for the organisation.
- [ ] Full Sanity export taken and stored (4.8).
- [ ] Current environment variables listed (section 3).

**Phase 2: Accounts**
- [ ] GitHub: owner added as organisation owner, two-factor authentication on for all members.
- [ ] Vercel: project transferred to the organisation team; owner has access.
- [ ] Sanity: owner added as admin on project `jh3pdn6m`; owner can sign in to the Studio.
- [ ] Google: sheet and Apps Script moved to an organisation account or group.
- [ ] Google: invite emails sent from the organisation address.
- [ ] Domain: registrar and DNS access given to the owner.
- [ ] Meta and Mailchimp accounts moved or recreated under the organisation.

**Phase 3: Secrets**
- [ ] New Sanity read and write tokens created under the owner's account.
- [ ] New tokens set in Vercel and Apps Script; site and form tested.
- [ ] Old tokens revoked.
- [ ] Instagram and Mailchimp keys rotated to organisation-owned credentials.

**Phase 4: Knowledge transfer**
- [ ] 60–90 minute session. Owner does these, while the outgoing maintainer watches: publish a page, add a member, approve a press draft, run an invite, generate a report, make a pull request and deploy a preview.
- [ ] Owner has read this document and asked questions.
- [ ] Owner has done one full release from `develop` to `main`.

**Phase 5: Step back**
- [ ] Owner has signed in to every account at least once.
- [ ] Outgoing maintainer's access removed from GitHub, Vercel, Sanity, Google and the domain.
- [ ] Access audit checked on each service.
- [ ] Handoff date and sign-off recorded below.

## 8. Decision log

| Date | Decision | Who |
|---|---|---|
| | | |
