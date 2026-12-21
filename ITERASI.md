# Iterations

Every iteration was played and measured in this session, on the Oracle server,
with the game served from `game/` at http://localhost:8080 and captured at
1280x800 in Chrome through the DevTools MCP.

## v1: playable

- One canvas room, 13 hotspots, 3 locks on the steel door, 6 items, a timer,
  three-tier hints, score and end screens, procedural WebAudio sound.
- QA found one real bug: `submitSafe` tested `entry.includes('')` on the joined
  string, which is always true, so the strongbox refused a correct code.
  Fixed by testing each wheel (`state.safeEntry.some(...)`), and the full chain
  then ran to the open door.
- Evidence: `tests/logic.test.js` (7 tests) and the browser playthrough below.

## Iteration 1: the room was too dark to judge

- Measured mean luminance of the four shots: 37.2 / 15.7 / 15.8 / 14.9 (0-255).
  The judge sees a contact sheet, so a dark entry reads as an empty one.
- Changes: warmed and lifted the wall, floor, steel and cabinet palettes;
  weaker vignette; lighter modal scrim; brighter panel card, inventory rail,
  HUD and buttons.
- After: 56.1 / 37.7 / 38.3 / 33.1. The clock face stays the brightest thing
  (region mean 115), and every hotspot region keeps something above level 100.

## Iteration 2: light, weight and legibility

- Added the cold rain light from the window and its pool on the floor boards.
- The chain now coils at the foot of the door once the padlock is open.
- Panel text: notes and dial copy 13 -> 15 px, prose 15 -> 16 px, keypad display
  30 -> 34 px, brighter key faces and titles.
- Moved the rug and its hotspot clear of the door hotspot (they overlapped by
  16 px, so the door stole the rug's clicks there).
- Added a `data:` favicon: the page's only console message was the favicon 404;
  now the console is empty.
- After: 57.5 / 38.9 / 39.2 / 33.6, four different hashes, all 1280x800,
  all under 256 KiB.

## QA pass (after iteration 2)

- All 13 hotspots clicked through the real DOM buttons; each one opened its
  panel or changed a toast, a flag or the inventory (13/13).
- Every padlock digit, keypad key, safe wheel, dial button, oil, crank, press,
  door button, hint, mute, restart and play-again button clicked; the door
  button is correctly disabled until all three locks are open.
- Full chain played to the win screen; the end card lists time left, time used,
  hints, items and locks; Play again resets to a fresh room.
- The timer ran to 00:00 and showed "The archive keeps you." with no score.
- `window.__errors` stayed empty and the DevTools console had no messages.
