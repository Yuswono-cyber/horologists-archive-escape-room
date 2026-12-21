// The room, played by a machine: the same functions the browser runs, called in
// the same order a player would. Run with `node --test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CLOCK, DIAL_SEQUENCE, HINTS, ITEM_ORDER, KEYPAD_CODE, PADLOCK_CODE, SAFE_CODE,
} from '../game/src/data.js';
import {
  advanceHint, clickDoor, dialPress, dialTurn, hintFor, inspectClock, inspectDesk, inspectPainting,
  inspectPlant, inspectRug, pressKeypad, pressPadlock, setSafeWheel, submitKeypad, submitPadlock,
  submitSafe, toggleLamp, useCrankOnDial, useOilOnDial,
} from '../game/src/logic.js';
import { createState, formatTime, hasItem, scoreOf } from '../game/src/state.js';

test('every code is derived from the one clock', () => {
  assert.equal(PADLOCK_CODE, `${String(CLOCK.hour).padStart(2, '0')}${String(CLOCK.minute).padStart(2, '0')}`);
  assert.deepEqual(DIAL_SEQUENCE, [CLOCK.hour, CLOCK.minute]);
  assert.equal(PADLOCK_CODE, '0725');
  assert.equal(SAFE_CODE.length, 3);
  assert.equal(KEYPAD_CODE.length, 4);
});

test('the chain cannot be skipped', () => {
  const s = createState();
  // The keypad is chained over.
  for (const k of KEYPAD_CODE) pressKeypad(s, k);
  submitKeypad(s);
  assert.equal(s.flags.keypadSolved, false);
  // The strongbox is unreadable in the dark.
  setSafeWheel(s, 0, '3');
  assert.equal(s.safeEntry[0], '');
  // The dial is dead.
  dialTurn(s, 1);
  assert.equal(s.dialValue, 0);
});

test('a wrong padlock resets, the right one drops the chain', () => {
  const s = createState();
  for (const d of '1111') pressPadlock(s, d);
  submitPadlock(s);
  assert.equal(s.padlockEntry, '');
  assert.equal(s.flags.padlockOpen, false);
  for (const d of PADLOCK_CODE) pressPadlock(s, d);
  submitPadlock(s);
  assert.equal(s.flags.padlockOpen, true);
  assert.equal(s.flags.chainDown, true);
});

test('a full playthrough opens the door', () => {
  const s = createState();
  inspectClock(s);
  inspectPainting(s);
  inspectPlant(s);
  inspectRug(s);
  assert.deepEqual(s.items, ['note', 'loupe', 'oil']);

  for (const d of PADLOCK_CODE) pressPadlock(s, d);
  submitPadlock(s);
  toggleLamp(s);
  setSafeWheel(s, 0, SAFE_CODE[0]);
  setSafeWheel(s, 1, SAFE_CODE[1]);
  setSafeWheel(s, 2, SAFE_CODE[2]);
  submitSafe(s);
  assert.equal(s.flags.safeOpen, true);
  assert.ok(hasItem(s, 'key'));
  assert.ok(hasItem(s, 'ledger'));

  inspectDesk(s);
  assert.equal(s.flags.drawerOpen, true);
  assert.ok(hasItem(s, 'crank'));

  for (const k of KEYPAD_CODE) pressKeypad(s, k);
  submitKeypad(s);
  assert.equal(s.flags.keypadSolved, true);
  assert.equal(s.flags.dialPowered, true);

  // The dial wants oil and a handle before it will take a number.
  dialTurn(s, 7);
  dialPress(s);
  assert.equal(s.flags.dialH1, null);
  useOilOnDial(s);
  useCrankOnDial(s);
  dialTurn(s, 7);
  dialPress(s);
  assert.equal(s.flags.dialH1, CLOCK.hour);
  dialTurn(s, CLOCK.minute - CLOCK.hour);
  dialPress(s);
  assert.equal(s.flags.doorReady, true);

  const result = clickDoor(s);
  assert.equal(result.win, true);
  s.won = true;
  assert.equal(s.items.length, ITEM_ORDER.length);
  assert.ok(scoreOf(s) > 0);
});

test('the dial rejects the wrong order and resets', () => {
  const s = createState();
  Object.assign(s.flags, { dialPowered: true, dialOiled: true, dialCranked: true });
  dialTurn(s, CLOCK.minute);
  dialPress(s);
  dialTurn(s, CLOCK.hour - CLOCK.minute);
  dialPress(s);
  assert.equal(s.flags.dialH1, null);
  assert.equal(s.flags.doorReady, false);
});

test('hints climb three tiers and restart at a new stage', () => {
  const s = createState();
  const first = advanceHint(s);
  assert.equal(first.stage, 'clock');
  assert.equal(first.tier, 0);
  const second = advanceHint(s);
  assert.equal(second.tier, 1);
  const third = advanceHint(s);
  assert.equal(third.tier, 2);
  const capped = advanceHint(s);
  assert.equal(capped.tier, 2);
  assert.equal(HINTS.clock.length, 3);

  for (const d of PADLOCK_CODE) pressPadlock(s, d);
  submitPadlock(s);
  const next = hintFor(s);
  assert.equal(next.stage, 'dark');
  assert.equal(next.tier, 0);
});

test('the clock reads as a time and the timer formats', () => {
  const s = createState();
  const r = inspectClock(s);
  assert.match(r.text, /7:25/);
  assert.equal(formatTime(600), '10:00');
  assert.equal(formatTime(61), '01:01');
  assert.equal(formatTime(0), '00:00');
});
