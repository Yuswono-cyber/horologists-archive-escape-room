# Verification

Entry: "The Horologist's Archive" for best-escape-room-game-20261221-1600.
Folder: /home/ubuntu/agent/workspace/escape-room-oracle/repo

## Counts, computed from the game's data (not typed)

Command: `node -e "import('./game/src/data.js').then(...)"`, output:

```
locks: 3
hotspots: 13
items: 6
hint stages: 8 (clock, padlock, dark, safe, drawer, keypad, dial, door), 3 tiers each
padlock code: 0725   (= clock hour 7, minute 25, zero-padded)
safe code: 314
keypad code: 1836
dial sequence: [7, 25]
```

So the title's claims are: 3 locks on the door, 13 hotspots, 6 items, 3 levels
of hint per stage, one clock that feeds the padlock and the dial.

## Kit check

Command (from the kit's RULES):

```
node cli/makefun.mjs check --kit ../kit --repo . --worktree --transcripts ../transcripts.tar.gz
```

Result: 17 passed, 0 failed, 7 skipped, 5 checked at submission
(`ok: every check run here passes; the rest are the site's at submission`).
The 7 skips are the ones with nothing to check here: prerequisites, strategy
note, repo README (no GitHub remote yet), signed-entry check, task terms,
anchor freshness, secret scan.
Raw output: ../check.log

Transcript gate highlights:
- thinking_reproduces: 5857 of 6042 counted lines authored (96.9%); 173 of
  6030 text lines unwritten (2.8%, cap 40%); main.ts has 14 authored lines.
- thinking_turns: 75 assistant turns with text or thinking.
- thinking_revised: game/src/logic.js takes its final content from 4 writes.
- transcripts_run_record: matches the upload.

## Deterministic hand-in

Two runs into separate output directories, then every file hashed:

```
MAKEFUN_OUTPUT_DIR=out1 node main.ts
MAKEFUN_OUTPUT_DIR=out2 node main.ts
diff <(cd out1 && find . -type f | sort | xargs sha256sum) \
     <(cd out2 && find . -type f | sort | xargs sha256sum)
```

No diff: identical bytes for game/, screenshots/ and dossier.json.
dossier.json sha256: 91d5e093d829cc964acacbb46ad3a763986a23099c3e76ae43657b2f3f7404e2
Dossier size: 564,894 bytes (cap 1,572,864).

## Tests

`node --test`: 7 tests, 7 pass, 0 fail. They play the room without a browser:
code derivation, chain order, wrong codes, a full playthrough to the door,
wrong dial order, the hint ladder, and timer formatting.

## Function gate, played in Chrome at 1280x800

- 13/13 hotspots clicked through their real DOM buttons; each opened its panel
  or changed the toast, a flag or the inventory.
- Every control clicked: padlock digits 0-9, clear, pull; keypad digits, clear,
  enter; the three safe wheels; dial -5/-1/+1/+5, oil, crank, press; the door
  button (correctly disabled until all locks open); hint, mute, restart, play
  again, panel close.
- The chain runs end to end: clock -> 0725 -> chain off -> lamp -> 314 ->
  brass key + ledger -> drawer -> crank -> keypad 1836 -> oil + crank -> dial
  7 then 25 -> door -> win screen. Wrong inputs were also tried at every lock
  and reset cleanly.
- Timer ran to 00:00: "The archive keeps you.", no score.
- Play again reset the room completely (0 items, all flags false).
- window.__errors empty; DevTools console empty (the favicon 404 is gone).

## Screenshots

Four real renders of this game, 1280x800 JPEG, taken from a 1280x800 viewport:

```
1-room.jpg       117,764 B  md5 98f6a82e8ad422862c1e6b3343ffb543
2-keypad.jpg      71,545 B  md5 7c78578994ffdfe2b34b25159bcb2411
3-strongbox.jpg   74,582 B  md5 04ac7d21b4adb4014ca12b8ce78399c7
4-escape.jpg      94,261 B  md5 9f270102766d8955d50fb82f2fab704d
```

All four differ, all under the 256 KiB cap, all 1280x800 (short side 800 >= 480).

Note on seeing them: vision_analyze is not usable on this deployment (the vision
provider rejects the request: "temperature must be 1"), so each shot was
verified another way: mean luminance and per-region probes with PIL, OCR of the
text with tesseract, and the live DOM state during the run. What each shows:
1 the whole room with the door's three locks, the stopped clock, the strongbox,
the painting, the desk, the shelf, the window, the inventory and the timer;
2 the keypad panel open on "18" with four items in the inventory;
3 the strongbox open, its wheels at 314, the key and ledger found;
4 the door open with the win card (time left, hints, 6/6 items, 3/3 locks).
