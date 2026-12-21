// The whole of the game's mutable life in one plain object, plus the few
// transitions every screen shares. Nothing here touches the DOM, so Node can
// import it and a test can play the room without a browser.

import { ITEM_ORDER } from './data.js';

export const START_SECONDS = 600;

export function createState() {
  return {
    items: [],          // item ids, in the order they were found
    flags: {
      lampOn: false,
      paintingTilted: false,
      padlockOpen: false,
      chainDown: false,
      safeOpen: false,
      drawerOpen: false,
      keypadSolved: false,
      dialPowered: false,
      dialOiled: false,
      dialCranked: false,
      dialH1: null,
      dialH2: null,
      doorReady: false,
      doorOpen: false,
      clockRead: false,
    },
    dialValue: 0,
    seen: {},           // hotspot id -> true once it answered
    padlockEntry: '',
    safeEntry: ['', '', ''],
    keypadEntry: '',
    timeLeft: START_SECONDS,
    hints: 0,
    hintTier: 0,
    hintStage: null,
    clicks: 0,
    startedAt: 0,
    ended: false,
    won: false,
  };
}

export function hasItem(state, id) {
  return state.items.includes(id);
}

export function addItem(state, id) {
  if (!ITEM_ORDER.includes(id) || hasItem(state, id)) return false;
  state.items.push(id);
  return true;
}

export function itemCount(state) {
  return state.items.length;
}

export function locksOpen(state) {
  const f = state.flags;
  return [f.padlockOpen, f.keypadSolved, f.doorOpen];
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function scoreOf(state) {
  if (!state.won) return 0;
  const timeBonus = Math.round(state.timeLeft * 2);
  const hintPenalty = state.hints * 40;
  const itemBonus = itemCount(state) * 25;
  const lockBonus = 3 * 50;
  return Math.max(0, 500 + timeBonus + itemBonus + lockBonus - hintPenalty);
}
