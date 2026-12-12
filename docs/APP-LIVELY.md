# SycaMore volunteer app, "lively" round (2026-12-11)

## Goal
Turn the volunteer side of SycaMore (`src/app/(vol)`, `/e/[slug]`, `/checkin`, `/v/[code]`) into a lively consumer app that teens and college students want to open. It should feel hand-made, not AI-generated or geometric: real illustrated art, a mascot with motion, and a social layer. It has to keep working end to end, with nothing faked.

## Done means
1. The core flows work on the local database and pass a Playwright end-to-end run on a production build. The flows: join, then discover an event, save it ("I'm going"), check in, see a pending shift, the org verifies, the celebration plays, kudos from the crew, the Year in Service recap, then the public record `/v/<code>`.
2. `npm run check`, `npm test` and `npx next build` pass.
3. `layout-lint` gives 0 FIX at 375, 768 and 1440 on Home, Discover, Crew, Recap, the event page and Check-in.
4. `design-critic` scores 8/10 or higher on phone and desktop screenshots.
5. Light and dark themes both read well, reduced motion is respected, and every tap target is at least 44px.

## Hard rules (from the research)
- Only org-verified (attested) hours count toward anything: tree growth, goals, recap, kudos. Pending shifts say "waiting on <org>" and are never shown as verified.
- Rewards are cosmetic. There are no leaderboards and no ranking of people.
- Nothing punishes. There are no dead trees, no broken-streak shame, and no guilt-trip copy. Rest weeks are fine.
- Privacy:
  - Crew sharing is opt-in. It defaults to off for 13–17-year-olds (`src/lib/minors.ts`) and off for everyone until they choose.
  - No background location, no contact upload, and invites are optional.
- The verified record stays sober: seal, org, hours in Fraunces, sentence case. Fun goes around it, never inside it.
- Copy is short, warm and specific. Social bits may be lowercase-casual; records stay plain. Follow docs/COPY-RULES.md.
- Laws of UX:
  - At most 5 tabs, with the primary action in the thumb zone (Fitts).
  - One primary action per screen (Hick).
  - Progress toward the term goal is always visible (goal gradient).
  - Verification is the peak moment and each session ends warm (peak-end).
  - Skeletons for anything slower than 400ms (Doherty).
  - Familiar mobile patterns: a bottom tab bar, sheets that slide up (Jakob).

## Art and motion
Art lives in `public/art/`. It is hand-drawn coloured pencil and gouache, generated once with the chatgpt-image skill and saved in the repo. Source sheets are in `~/Canopy/work/sycamore-verity/art/`.
- `public/art/sam/sam-{wave,cheer,sleepy,proud,highfive,float}.webp` hold Sam, the sycamore-seed mascot. The poses are transparent and about 480px tall.
- `public/art/tree-*.webp` hold the 4 tree growth stages. `scene-*.webp`, `empty-events.webp`, `seal.webp` and `crew-huddle.webp` are spot illustrations, added as they are generated.
- Motion uses the `motion` package (already installed) and the springs in `src/components/motion/tokens.ts`.
  - Sam idles with a gentle 3s bob and hops with a spring on cheer.
  - The celebration bursts leaves, calls `navigator.vibrate(12)` where it is supported, and counts numbers up.
  - Under reduced motion everything is static.
- Type:
  - Fraunces (already loaded) for display text and numbers.
  - Plus Jakarta Sans for UI.
  - **Caveat** (new, from next/font/google) only for short hand-written annotations, such as Sam's speech bubble ("you did this!"). Never body text.
- New tokens, defined for both themes in globals.css (UI-KIT rule):
  - `--sprout` (#8fdc5a in light): the lively action accent. Text on it is `--ink`.
  - `--sun` (#ffc93d): growth and celebration.
  - `--berry` (#ff6f91): kudos and hearts.
  - `--sky` (#8fd0ff): playful secondary.
  - `--seed` (#d39a5b): mascot tan.
  - Dark-theme values should keep the same hue at a usable contrast.

## Features in this round (which files each one owns)
| Area | Owns | What |
|---|---|---|
| Foundation | `src/components/sam/*`, `src/components/celebrate/*`, `public/art/*`, tokens in `globals.css`, the font in `src/app/layout.tsx` | The Sam component (pose, size, mood, idle and cheer motion, speech bubble), the Celebrate burst, the Illustration component, tokens, Caveat |
| Home | `src/app/(vol)/me/page.tsx`, `src/app/(vol)/me/*Card.tsx`, `src/components/vol/home/*` | A growing tree from verified hours, a term-goal ring or bar, weeks active this term, a next-up event, a pending-shift card, a celebration when a new record appears (seen ids kept in localStorage), illustrated empty states |
| Crew and kudos | `db/migrations-lively.sql`, the `schema.sql` additions, `src/lib/crew.ts`, `src/app/(vol)/crew/*`, `src/app/api/kudos/*` or server actions, `src/components/vol/VolNav.tsx` | Your crew is the people you've volunteered with at the same events, if they opted in. A feed of their verified shifts, kudos (one per person per record), the opt-in toggle, a crew header illustration. Tabs: Home, Discover, Crew, Me (Messages moves to the top bar with its unread dot) |
| Recap and profile | `src/app/(vol)/me/recap/*`, `src/app/(vol)/me/account` profile section, the `v/[code]` styling | Year in Service as swipeable story cards (scroll-snap), always free, with a share image route. The public record keeps its sober look, with the seal art added |
| Discover, event and check-in | `src/app/(vol)/discover/*`, `src/app/e/[slug]/*`, `src/app/(vol)/checkin/*` | Scene illustrations by activity, a "who's going" count with friends' first names (opted-in crew only), "I'm going" (saved_event) with spring feedback, and the check-in peak moment with Sam cheering |

## How to test locally
- The database is `postgres://localhost:5432/sycamore_live_app`, set in `.env.local`. Never touch Neon or production. `npm run db:reset` reseeds it.
- Run the dev server through the Canopy launch config `sycamore-live-app` on :3415.
- Volunteer sign-in uses an email code. In dev the code prints to the server console (`[mail] to …`). The seeded volunteer `ana@example.test` has 6 records.
- To sign in as the org, use `sam@riverside.test` with PIN 246810.

## UX playbook (research 2026-12-11, sources in the session report)
- **Peak moment:** verification is the peak. It gets a full-screen moment: the seal stamps in, Sam cheers, leaves burst and hours count up, and it ends on a shareable card. Use bounce ONLY at peaks (verification, milestones at 10/25/50/100 hrs, each with its own variation). Everyday UI stays tight.
- **Springs:** use `motion` with `visualDuration` + `bounce`, never stiffness/damping mixed in. Everyday: `{ type: 'spring', visualDuration: 0.3, bounce: 0 }`. Peaks: `{ visualDuration: 0.45, bounce: 0.35 }`. Press state is `scale(.97)` within 100–150 ms. Panels and sheets take 250–350 ms. Under reduce motion, swap zooms for fades and drop bounce.
- **Haptics:** `navigator.vibrate` works on Android Chrome only; iOS Safari ignores it. Use one consistent pattern per event type, never decorative.
- **Doherty threshold:** press feedback is instant and saving is optimistic (show "Cheered" before the server answers, and roll back on error). Show a skeleton only for waits over 400 ms.
- **Zeigarnik effect:** Home shows open loops, such as "1 shift waiting on Riverside" or "3 hrs to your term goal".
- **Goal gradient:** count already-earned progress so the bar never starts at zero, for example with a signup credit (a visual only, never added to hours).
- **Von Restorff effect:** one accent for "verified". Sprout green is the action colour, and the existing --verified green with the seal art marks verified things.
- **Empty states:** say what is happening, then give one direct action. A clear queue gets celebrated, not nagged.
- **Hand-made feel:**
  - paper-grain overlay at low opacity;
  - the hand-drawn webp art;
  - Caveat annotations used sparingly;
  - specific copy ("Ana, 3 hrs at Riverside, Sat");
  - asymmetric composition;
  - no identical card grids with a single radius, no caps eyebrows, no purple, no emoji icons.
- **Tesler's and Postel's laws:** the app does the work. Pre-fill what it knows, and accept loose input such as "2h", "2:00" or "120 min".
- **Library pieces worth porting (technique, not import):**
  - `rb:counter` / `rb:count-up` for the hours odometer;
  - `skiper:skiper89` for the goal ring;
  - `rb:spring-check`;
  - `rb:status-mark` for the "verifying…" state;
  - `rb:sticker-peel` for milestone stickers;
  - `threeui:engraved-certificate` for the public record;
  - `paper:paper-texture` for grain.
  - React Bits pieces are MIT + Commons Clause, so port the technique by hand and don't copy files verbatim.
- **Lottie/Rive:** not needed this round; the hand-drawn art plus `motion` covers it. If one is added later, use lottie_light (about 46 KB gzipped) through dynamic import, only on the celebration route.
