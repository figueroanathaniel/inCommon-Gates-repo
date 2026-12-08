# 八字書院 The Eight Characters Academy

The BaZi branch of inCommon. It is a static site served by inCommon itself at
`incommonspace.com/bazi/`, with no server of its own (the owner's decision of
9 November 2026).

## Build

```sh
npm ci
npm run build
```

The site is written to `dist/`, built for the base path `/bazi/`. Copy the
contents of `dist/` to `bazi/` in the inCommon bundle. The host needs one
rewrite above inCommon's catch all, so every Academy address loads the
Academy's own page:

```
/bazi/*  /bazi/index.html  200
```

`npm test` runs the casting checks; `npx tsc -b` the type check.

## Where things live

- Casting is in the browser (`src/lib/cast.ts`, lunar-javascript). The year
  and month are cast from the instant on the Beijing clock (UTC+8); the day
  and hour from the birth's own wall clock in its zone. The luck pillars need
  the sex at birth and are left out without it.
- The Desk accepts a confirmed local time, an inclusive range, or the whole
  birth date. A range ending earlier than it starts crosses midnight. Repeated
  exact times require an offset choice. Only pillars common to the possible
  instants can support a single reading. New charts keep their clock precision
  when shared. Earlier noon entries carry no confirmation and are shown across
  the day until the reader casts again with a confirmed hour.
- Apply `0032-bazi-birth-precision.sql` before publishing this bundle.
  The casting tests check both sides of twelve independently timed 2024 solar
  terms, daylight-saving changes, local midnight and the double-hour boundary.
- The Destiny Chart (命盤), the house's own chart, is a constant
  (`src/lib/stone.ts`). Its birth is not in this repository.
- A reader signed in to inCommon is signed in here too: same origin, same
  Supabase session (`src/lib/cloud.ts`), and the same rules for a session the
  browser closed or one still owing its two-step code. Signing in and out
  happens on inCommon's cover. Their charts and marked scrolls are kept in
  Supabase (`bazi_charts`, `bazi_progress`).
- A guest keeps charts and marks on the device only, in localStorage
  (`incommon.bazi.*`). They do not move to an account later.
- `migrations/` holds the Supabase migrations for those tables. They move
  into inCommon's `server/migrations/` and are applied there.
- Zi Wei Dou Shu (紫微斗數) is the neighbouring house at `/bazi/ziwei`: its
  own lintel, rooms and violet accent (`data-house="ziwei"`), reached from the
  Gate's two doors and the BaZi lintel, and reading the same Desk charts. The
  board is cast in the browser by iztro (MIT, `src/lib/ziwei.ts`), asked in
  traditional Chinese and named in English by our own tables. The page and
  iztro are a lazy chunk, so the BaZi rooms do not load them. A chart kept
  without a single double hour asks the reader to choose one; the ten year
  periods are left out without a recorded sex. `src/lib/ziwei.test.ts` holds
  a board worked by hand from the published placement rules.
- The arrival from inCommon (Deep Field turning to the lacquer) reads the one
  time key `incommon.bazi.handoff` that inCommon leaves in sessionStorage
  (`index.html`, `src/lib/arrival.ts`). `?arrive=1` replays it.
  The Gate keeps its title and both doors visible throughout the reveal.
- The look is Lacquer (the owner, 8 December 2026): black lacquer and gold
  leaf in inCommon's Deep Field faces, Cormorant Unicase titles, Newsreader
  reading and Josefin Sans controls. The tokens are the `:root` block in
  `src/index.css`. Gold words are `#d4af37` (9.4:1), never the dark brass
  `#8c6d1f`; the Zi Wei house turns them to `#b79bff`, because `#8b5cf6` is
  never text. Labels and buttons are sentence case, never spaced capitals.
