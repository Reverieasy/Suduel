# V3 Arcade Redesign: audit and frame map

Source: Figma file `NKTF0YPvaohA9AhBmF46fe`, page **08 · SUDUEL V3 — Arcade Redesign** (`155:2`).
Rules source of truth: `src/features/battle/rules.ts`.

## Phase status

| Phase | Status | Verified |
|---|---|---|
| 0 · Audit and tokens | Done | |
| 1 · Kit components | Done | |
| 2 · Pages | Done | |
| 3 · Room and match flow | **Verified 2026-11-29** | `scripts/test-live.ps1` passed. Manual two-browser runs: ranked Battle went 1–1 to round 3, all 4 attacks, chat hotkey guard, forfeit; Classic Race had hidden rival numbers, results and forfeit. |
| 4 · Ranked, seasons, history, shop | **Verified 2026-11-29** | Migrations `20261129064755_name_moderation` and `20261129064951_phase4_ranked_seasons` applied to `curftgyefvgakxnmrqye`. Manual run: rating before → after, series stats, rank screens, rematch expiry, RIVAL LEFT. |
| 5 · Mobile and QA | In progress | |

## Tokens

`src/styles/tokens.css` mirrors the Figma collection "SUDUEL V2 / Arcade". The legacy names
(`--color-primary`, `--color-border`, …) now point at the V3 tokens, so existing CSS picks them up.
The only value that changed is the border color: `#29425e` became `--color-edge` `#263c57`.

The Figma collection has **no `grid` variable**. The board draws its lines with `edge` (3px box gaps) and `bg` (1px cell gaps) on `panel` cells.

Fonts: Russo One (display), Oxanium (numbers/UI), JetBrains Mono (small uppercase labels, new), Inter (body).
Hard shadows: `--shadow-hard*` tokens and the `.hard-shadow*` utilities (0 blur, tint via `--hs-color`).

## Frame → code map

| Frame | Node | Code |
|---|---|---|
| Kit | 155:3 | new `src/components/ui/*` (Phase 1) |
| 01 Landing | 161:469 | `marketing/Landing.tsx` |
| 02 Battle live | 164:469 | `battle/BattleArena.tsx`, `BattleHud`, `NumberPad`, `OpponentBoard` |
| 03 Ranked searching | 166:940 | `ranked/RankedPage.tsx` (queued) |
| 04 / 05 Result victory / defeat | 166:1034 / 166:1195 | `multiplayer/Results.tsx` |
| 06 Play: modes + room setup | 177:6479 | `marketing/Modes.tsx` + `multiplayer/CreateRoom.tsx` |
| 07 Private room lobby | 167:1177 | `multiplayer/Lobby.tsx` |
| 08 Profile | 167:1274 | `profiles/ProfilePage.tsx` |
| 09 Leaderboard: hall of fame | 202:19344 | `phase4/LeaderboardPage.tsx` |
| 10 Locker: board skins | 200:18637 | `phase4/LockerPage.tsx` |
| 11 Shop (coming soon) | 199:17458 | **none**: new page (Phase 4) |
| 11B Shop priced | 199:18278 | reference only |
| 12 Community | 169:1886 | `phase4/CommunityPage.tsx` |
| 13 Sign in | 169:2646 | `auth/AuthPage.tsx` (login) |
| 14 Sound & Accessibility modal | 177:6597 | `audio/AudioSettings.tsx` |
| 15–19, 22–24 Battle states | 170:2578 … 176:6606 | `BattleArena`, `ScreenEffects`, `FreezeAtmosphere`, `MatchMenu`, `Race` connection banner |
| 20 How to Play | 177:6691 | `marketing/InfoPages.tsx` `HowToPlay` |
| 21 Match history | 172:5083 | Profile "Recent matches" (no separate route) |
| 30–33 Practice solo / paused / loading / error | 178:6494 … 178:7370 | `sudoku/Practice.tsx` |
| 34 Features | 179:7416 | `InfoPages.tsx` `Features` |
| 35 404 | 179:7567 | `InfoPages.tsx` `NotFound` |
| 36 Error | 179:7610 | `components/ErrorBoundary.tsx` |
| 37 Loading states | 179:7662 | `App.tsx` Suspense fallbacks |
| 38–40 Register / forgot / reset | 180:7514 … 180:7614 | `AuthPage.tsx` modes |
| 41–43 Verify | 180:7662 … 180:7726 | `auth/AuthCallback.tsx` |
| 44 Public profile | 181:7617 | `phase4/PublicProfilePage.tsx` |
| 45 Profile edit | 181:8047 | `ProfilePage.tsx` edit form |
| 50 Classic Race | 182:8111 | `multiplayer/Race.tsx` |
| 51–53 Ranked ready / found / error | 182:8912 … 182:9123 | `RankedPage.tsx` |
| 54–56 Room connecting / can't enter / closed | 183:8699 … 183:8816 | `multiplayer/RoomPage.tsx` |
| 57–61 Intermissions | 183:8865 … 183:11980 | `battle/Intermission.tsx` |
| 62 / 63 Result draw / classic | 184:11143 / 184:11304 | `Results.tsx` |
| 64 / 65 Rematch | 184:11475 / 184:11647 | `Results.tsx` rematch panel |
| 70 Attack Arsenal | 185:11297 | `BattleHud.tsx` `SkillGuide` |
| 71 Forfeit | 185:11664 | `RoomPage.tsx` confirm |
| 72 / 73 Leave room host / guest | 185:11961 / 185:12028 | `RoomPage.tsx` confirm |
| 74 / 75 New puzzle / start over | 185:12095 / 185:12181 | `Practice.tsx` confirm |
| 76 Grid complete | 185:12264 | `Practice.tsx` result modal |
| 77 / 81 Chat + new message | 186:13118 / 192:16051 | `multiplayer/RoomChat.tsx` |
| 78 You left your game | 186:13917 | `multiplayer/ReturnToGame.tsx` |
| 79 Row celebrations | 186:14044 | `battle/RowCelebration.tsx` |
| 80 Messages & badges | 186:14824 | alerts, `MistakePressure`, effect badges, `OnlinePlayers`, Shell sign-out error |
| 90–92 Ranked tiers / rank up / placements | 196:17041 … 197:17419 | **none**: Phase 4 |
| M/01–M/13 | 187:14186 … 192:16836 | responsive CSS for the same components |

## Code with no design

- Lobby **host settings form** (mode, difficulty, time limit editable in the lobby). Check 07 during Phase 3.
- **Mobile battle view switch** (`.battle-view-switch`, "your board / rival" toggle). M/05 replaces it with a thumbnail strip.
- **Rival mistake pressure meter**: the design only shows yours.
- **Classic Race in-progress results inside a Battle series** (`ROUND RESULTS` heading in `RoomPage`). This is covered by the intermissions.
- **Community "Discover" and "Weekly event"** panels. The design has Daily Grid and challenge posts instead (concepts).
- **Locker skin set**: the DB seeds `classic, carbon, mint, solar`. The design shows `Classic Blue, Gold Rush, Void, Arctic, Mint, Inferno`.

## Design with no code

- **Shop** (11): new route.
- **Rank system** (90–92, Rank Emblem): see the backend findings below.
- **Q/W/E/R attack hotkeys**: the design shows them on the attack cards and the Read Me mentions them, but **the code has no keyboard shortcuts for attacks**. Only the grid has keys (1–9, arrows, N, Backspace, Ctrl+Z).
- **Top Bar** shows rating + tier, a friends icon, and nav links **Ranked** and **Shop**. Friends tables exist in the DB, but there's no friends UI.
- **Match history** as its own screen (21). The code only has the profile panel.
- **Battle HUD extras**: cells-filled bars, "N LEFT" digit counts on keys, the Tetris energy meter. These are presentation only, derived from the board state.

## Backend findings for Phase 4 (no changes yet)

- `player_ratings` exists: `rating` (default **1000**), `rank_tier`, `ranked_matches`, streaks. Elo K=32 updates per ranked series (`ranked_series_result_fix.sql`).
- The tier function `private.rank_tier` uses **Bronze <900, Silver 900, Gold 1050, Platinum 1200, Diamond 1400, Master 1600, Legend 1800**. The brief wants Bronze 0–799 … Diamond 1700–1999, plus a top-100 Grandmaster, divisions, placements, a demotion shield and a season reset. The schema has no divisions, placements or shield.
- Cosmetics: `cosmetic_items`, `player_inventory`, `player_equipped_cosmetics.board_skin_id`, and the RPC `equip_cosmetic` already exist, so equipping skins needs no new tables. Only the skin catalog differs.

## Decisions (confirmed 2026-11-27)

1. `Color/grid` = `#0d1c2e` exists and is used for the board's cell lines.
2. **Attack hotkeys:** Q/W/E/R trigger the existing attack buttons (no rules change, no rebinding). Key hints show on desktop only; `AttackCard` has an optional `hotkey` slot. Wiring lands with the Battle screen (Phase 3).
3. **Top bar:** shows rating + tier from `player_ratings`, with Ranked and Shop links (Shop shows once its page ships). The friends icon stays hidden until a friends screen exists. Its slot holds the Sound & Accessibility button.
4. **Match history:** gets its own route, `/profile/history` (frame 21). The profile keeps a restyled "Recent matches" with a "View all" link.
5. **Skins:** use the 6 design skins, never remove owned items, keep the existing item IDs. Remap Classic → Classic Blue, Mint → Mint, Solar → Gold Rush. Carbon stays as a 7th skin (placeholder style until its design arrives). Add Void, Arctic and Inferno. This goes in the Phase 4 migration.
6. **Tiers:** Bronze 0–799, Silver 800–1099, Gold 1100–1399, Platinum 1400–1699, Diamond 1700–1999, 3 divisions of 100 each, Grandmaster = top 100. Master and Legend fold into Diamond I or Grandmaster. Add placements (5 series), the demotion shield (2 losses after a promotion) and the soft season reset. SQL to be proposed and approved before it's built.

## Known pre-existing test issues (not caused by the redesign)

- ~~`npm test` failed in every suite~~ **Fixed:** the cause was a lowercase Windows drive letter in the cwd (`c:` vs `C:`), which made Vitest load two copies of its runner. `scripts/vitest.mjs` now launches Vitest from a normalized cwd. 54/54 pass.
- `tests/battle.spec.ts` › "Timer urgency…" fails on `main` too: it expects `timer-normal` at 30.5s remaining.

## Decisions (2026-11-27, later)

- **Name moderation** (`supabase/migrations/20261129064755_name_moderation.sql`): display-name check is required (usernames are locked). `hidden_from_public` is excluded from the public top 10 and the leaderboard; public profile pages stay reachable by link. The leaderboard filter is added in code once the migration is applied.
- **Leaderboard tabs:** Season only, until all-time, friends or region data exists.
- **Phase 4 migration proposal must also include:**
  - `rating_history (user_id, rating, delta, series_id, created_at)`, written after each ranked series. It powers rank arrows, biggest climbers, "▲N this week" and Rating · 30D.
  - A public results summary (win/loss + date only, no puzzle or move data) so the leaderboard can show last-10 form.
- **Locker:** built with the 4 skins in the database now (Classic → Classic Blue, Mint, Solar → Gold Rush, Carbon). Void, Arctic and Inferno arrive with Phase 4.

## Phase 5 group C: no blur, no glow (done 2026-11-29)

Every blurred `box-shadow`, `text-shadow`, `blur()`, `drop-shadow()` and `backdrop-filter` in `src/` was removed. The scan (`box/text-shadow` layers with a blur radius > 0, `blur(`, `drop-shadow(`, `backdrop-filter`) now returns 0 hits.
Overlays use one V3 colour per attack everywhere: Fog cyan, Freeze purple, Scramble orange, Shield green, energy yellow.

| Was | Now |
|---|---|
| Energy chips: 8px glow; charge pulse glow | Yellow fill + 2px yellow border + 2px 0-blur offset; charge pulse is a fill flash (off under reduced motion) |
| Attack button hover glow | 4px 0-blur offset in the attack colour |
| Fog caption: blurred text-shadow, 30px pill | 2px cyan border, 4px radius, flat 53% panel tint, 0-blur offset |
| Fog mask (legacy region fog): radial shading | Flat muted tint, 2px cyan border |
| Frost overlay: inset 38px glow + radial vignette | 2px purple border, flat 14% purple tint, 0-blur offset |
| FROZEN label: 16px glow | 2px purple border, panel fill, 0-blur offset |
| Freeze screen: inset 50px/120px glow, radial mask, corner glints | 3px purple frame, flat 6% tint; mask and glints removed |
| Shield aura: inset 16px glow, 8px radius | 2px green border, 4px radius, 0-blur offset |
| Scramble accent: inset 12px glow | 2px orange border, 0-blur offset |
| Impact ring: 12px glow | Green ring, no shadow |
| Timer danger/final pulse: text glow | Colour change (already off under reduced motion) |
| Row praise (legacy): 13px/25px glows | Hard offsets (V3 celebration overrides already applied) |
| Return toast, modal: 35px/100px soft shadows, backdrop blur | 8px/12px 0-blur offsets, no backdrop blur |
| Legacy `--skill-color` hexes (Fog was blue) | V3 tokens |

**Kept, and why:**
- Hard 0-blur text-shadows (titles, countdown, celebration): these are the V3 offset style, not glows.
- Skin art in `kit.css` (Gold Rush rivets, Void stars, Inferno embers): tiny crisp radial dots that make up the pattern, not halos.
- Fog plume and ice-rim/frost *images*: raster/SVG art inside the overlays. Fog plumes only use `filter: brightness()`. Their glows were removed; the art stays.

## Phase 4 additions from Phase 3 review (2026-11-28)

- Battle results: sum the stats (attacks sent, attacks blocked, energy earned, mistakes, time) across all rounds of the series. Today the server keeps `battle_players` per match, so the results card shows the final round only and says "BATTLE STATS · FINAL ROUND ONLY". Keep that label until the summed stats exist.
- Results: rating delta, XP/level, unlocks and personal-best callouts (frames 04/05/63) need rating_history and progression data in the snapshot.
- Rematch requests don't expire server-side. The client now withdraws a pending request (existing rematch_decline) when its sender leaves the room or closes the tab, and hides Accept once the sender's last_seen is more than 15s old. A server-side expiry would also cover crashes and network drops.

## Phase 5 group D: hex → tokens (done 2026-11-29)

All UI hex colours in `src/styles` were replaced (155 automatically, 6 by hand). Each one became a V3 token (`var(--blue)`…), a two-token `color-mix()` of V3 tokens (for in-between shades), or `color-mix(… N%, transparent)` for alpha. Accepted mixes are visually identical (RGB distance ≤ 12). The six that weren't close enough were mapped by hand: rank-step tones use `--rank-bronze`/`--rank-platinum`, and the deep shades use mixes with `--ink`.

**Kept as palettes, and why:**
- `tokens.css`: the palette itself.
- Board-skin definitions in `kit.css` (`.skin-*` blocks, `--skin-*`/`--board-*`): each skin's own art colours, defined once per skin.
- `RankEmblem.tsx`: SVG artwork colours for the tier emblems.

`src/styles/styleRules.test.ts` fails the unit tests if a blurred shadow, `blur()`/`drop-shadow()` or a hex colour appears outside those places.

## Phase 5 group E: accessibility (done 2026-11-30)

- **axe** (`tests/a11y.spec.ts`): 19 public/room/effect views plus 9 signed-in pages, each at 390 and 1440. The test fails on serious or critical issues. All pass. With sample data, the signed-in pages were also clean in a one-off run.
- **Contrast tokens:**
  - `--blue-fill` #0a72c2 (white 4.71:1) and `--red-fill` #d42235 (4.85:1) for fills that carry white text: buttons, avatars, chat bubbles, intermission CTAs.
  - `--red-text` #ff6b79 for red text on red tints (5.3:1).
  - `--edge-control` #5b7799 for control borders (≥3:1 on bg/panel/panel2).
  - `--text-dim` #7a8ea8 for DONE keys (≥4.6:1).
  - Muted text on panel/panel2 already passes (7.0/6.5:1).
- **Focus:** one ring everywhere, a hard 2px yellow outline with a 2px offset, `:focus-visible` only. Board cells use an inset ring.
- **Keyboard:** arrows, 1–9, N, Backspace/Delete, Q/W/E/R and Esc are listed in a new Keyboard section on How to Play. Game keys stay off while typing or while a dialog is open.
- **Dialogs:** native `<dialog>` modals and sheets trap focus, close on Esc and return focus. The chat panel traps Tab itself. Leave and Forfeit still confirm.
- **Screen readers:**
  - Cells read "Row 3, column 5, empty / 7". Pad keys read "5, 2 left" / "5, done", and the notes key "Notes, on".
  - Attacks landing on you and the match result are assertive. Everything else (your casts, mistakes, energy, round result, chat) is polite.
  - Value summaries use `role="img"`, pads `role="group"`, and the energy readouts are meters.
- **Tap targets:** every link and control is at least 44px at 390, including the sheet close buttons, chat send, title chips, auth links and footer links. The **one exception is board cells (39px at 390)**: nine cells plus borders can't reach 44px inside a 390px screen. They pass the 24px WCAG 2.5.8 minimum.
- **Reduced motion:** a global net makes every animation and transition instant: scramble glitch, freeze frame, entrances, toast slides.
- **Forms:** auth fields have real labels. Forms use our own checks (`noValidate`): the failing field gets `aria-invalid` and `aria-describedby="auth-error"`, and receives focus. Errors that aren't tied to a field focus the alert. The chat textarea is linked to its error.
