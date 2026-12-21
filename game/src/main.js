// The entry point: it wires the rules to the page, runs the clock, reads the
// keyboard, and stages the four screenshot scenes on ?shot=<scene>&hold=1.
// The debug handle at the bottom is what the QA playthrough uses to click every
// control the way a player would.

import { HOTSPOTS, ITEMS, ITEM_ORDER } from './data.js';
import {
  advanceHint, clickDoor, dialPress, dialTurn, hintFor, inspectClock, inspectDesk, inspectPainting,
  inspectPlant, inspectRug, inspectShelf, inspectWindow, openDoor, pressKeypad, pressPadlock,
  clearPadlock, readLedger, readNote, setSafeWheel, submitKeypad, submitPadlock, submitSafe,
  toggleLamp, useCrankOnDial, useOilOnDial,
} from './logic.js';
import { createState, formatTime, hasItem, itemCount, scoreOf, START_SECONDS } from './state.js';
import { createUI } from './ui.js';
import { drawScene } from './render.js';
import { isMuted, play, toggleMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');
const held = params.get('hold') === '1';
const state = createState();
window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message)));

let ui;
let timerId = null;
let lastTick = 0;
let hintCardShown = false;

const actions = {
  onHotspot,
  onItem,
  onPadlockDigit: (d) => handle(pressPadlock(state, d)),
  onPadlockClear: () => handle(clearPadlock(state)),
  onPadlockEnter: () => handle(submitPadlock(state)),
  onKeypad: (k) => handle(pressKeypad(state, k)),
  onSafeWheel: (i, d) => handle(setSafeWheel(state, i, d)),
  onSafeEnter: () => handle(submitSafe(state)),
  onDialTurn: (d) => handle(dialTurn(state, d)),
  onDialPress: () => handle(dialPress(state)),
  onOil: () => handle(useOilOnDial(state)),
  onCrank: () => handle(useCrankOnDial(state)),
  onDoorOpen: () => handle(clickDoor(state)),
  isMuted,
};

ui = createUI(state, actions);

function handle(result) {
  if (!result) return;
  if (result.sound) play(result.sound);
  if (result.win) {
    openDoor(state);
    finish(true);
  } else if (result.text) {
    ui.toast(result.text);
  }
  ui.refresh();
  draw();
}

function draw() {
  drawScene(ui.els.canvas, state);
}

function onHotspot(id) {
  state.clicks += 1;
  switch (id) {
    case 'clock': handle(inspectClock(state)); break;
    case 'painting': handle(inspectPainting(state)); break;
    case 'plant': handle(inspectPlant(state)); break;
    case 'rug': handle(inspectRug(state)); break;
    case 'lamp': handle(toggleLamp(state)); break;
    case 'window': handle(inspectWindow(state)); break;
    case 'shelf': handle(inspectShelf(state)); break;
    case 'desk': handle(inspectDesk(state)); break;
    case 'safe': ui.openPanel('safe'); break;
    case 'door': ui.openPanel('door'); break;
    case 'padlock': ui.openPanel('padlock'); break;
    case 'keypad': ui.openPanel('keypad'); break;
    case 'dial': ui.openPanel('dial'); break;
    default: break;
  }
}

function onItem(id) {
  if (!hasItem(state, id)) return;
  if (id === 'note') ui.toast(readNote(state).text);
  if (id === 'ledger') ui.toast(readLedger(state).text);
  ui.openPanel(`item:${id}`);
}

function showHint() {
  const hint = advanceHint(state);
  hintCardShown = true;
  ui.showHint(hint);
  play('click');
}

// ---- clock -------------------------------------------------------------

function startClock() {
  lastTick = performance.now();
  timerId = setInterval(() => {
    if (state.ended) return;
    const now = performance.now();
    state.timeLeft = Math.max(0, state.timeLeft - (now - lastTick) / 1000);
    lastTick = now;
    ui.refresh();
    if (state.timeLeft <= 0) finish(false);
  }, 250);
}

function finish(won) {
  if (state.ended && !won) return;
  state.won = won;
  state.ended = true;
  clearInterval(timerId);
  play(won ? 'win' : 'lose');
  const used = START_SECONDS - Math.max(0, Math.round(state.timeLeft));
  const stats = [
    ['Time left', formatTime(state.timeLeft)],
    ['Time used', formatTime(used)],
    ['Hints used', String(state.hints)],
    ['Items found', `${itemCount(state)} of ${ITEM_ORDER.length}`],
    ['Locks opened', won ? '3 of 3' : `${[state.flags.padlockOpen, state.flags.keypadSolved, state.flags.doorReady].filter(Boolean).length} of 3`],
  ];
  ui.showEnd(won, scoreOf(state), stats);
  ui.refresh();
  draw();
}

function restart() {
  clearInterval(timerId);
  Object.assign(state, createState());
  ui.closePanel();
  ui.hideEnd();
  ui.hideHint();
  hintCardShown = false;
  ui.refresh();
  draw();
  if (!shotScene) startClock();
}

// ---- keyboard ----------------------------------------------------------

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (ui.panelType) ui.closePanel();
    ui.hideHint();
    return;
  }
  if (e.key === 'r' || e.key === 'R') { restart(); return; }
  if (e.key === 'h' || e.key === 'H') { showHint(); return; }
  if (e.key === 'm' || e.key === 'M') { toggleMuted(); ui.refresh(); return; }
  if (state.ended) return;
  if (/^\d$/.test(e.key)) {
    if (ui.panelType === 'padlock') actions.onPadlockDigit(e.key);
    else if (ui.panelType === 'keypad') actions.onKeypad(e.key);
    else if (ui.panelType === 'safe') {
      const input = ui.els.panelBody.querySelector('input:not([disabled])');
      if (input) { input.focus(); input.value = e.key; input.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    return;
  }
  if (e.key === 'Backspace') {
    if (ui.panelType === 'padlock') actions.onPadlockClear();
    else if (ui.panelType === 'keypad') actions.onKeypad('clear');
    return;
  }
  if (e.key === 'Enter') {
    if (ui.panelType === 'padlock') actions.onPadlockEnter();
    else if (ui.panelType === 'keypad') actions.onKeypad('enter');
    else if (ui.panelType === 'safe') actions.onSafeEnter();
    else if (ui.panelType === 'dial') actions.onDialPress();
  }
});

// ---- buttons -----------------------------------------------------------

document.querySelector('#hint-btn').addEventListener('click', showHint);
document.querySelector('#mute-btn').addEventListener('click', () => { toggleMuted(); ui.refresh(); });
document.querySelector('#restart-btn').addEventListener('click', restart);
document.querySelector('#again-btn').addEventListener('click', restart);

// ---- screenshot staging ------------------------------------------------

function give(...ids) {
  for (const id of ids) if (!hasItem(state, id)) state.items.push(id);
}

function applyShot(scene) {
  state.startedAt = 0;
  if (scene === 'room') {
    state.timeLeft = 600;
  } else if (scene === 'keypad') {
    give('note', 'loupe', 'key', 'ledger');
    Object.assign(state.flags, { padlockOpen: true, chainDown: true, paintingTilted: true, lampOn: true });
    state.padlockEntry = '';
    state.keypadEntry = '18';
    state.timeLeft = 483;
    state.seen = { clock: true, painting: true, padlock: true };
  } else if (scene === 'safe') {
    give('note', 'loupe', 'oil', 'key', 'ledger');
    Object.assign(state.flags, { padlockOpen: true, chainDown: true, lampOn: true, safeOpen: true, paintingTilted: true });
    state.safeEntry = ['3', '1', '4'];
    state.timeLeft = 402;
    state.seen = { clock: true, painting: true, padlock: true, safe: true, lamp: true };
  } else if (scene === 'win') {
    give(...ITEM_ORDER);
    Object.assign(state.flags, {
      padlockOpen: true, chainDown: true, lampOn: true, safeOpen: true, drawerOpen: true,
      keypadSolved: true, dialPowered: true, dialOiled: true, dialCranked: true,
      dialH1: 7, dialH2: 25, doorReady: true, doorOpen: true,
    });
    state.dialValue = 25;
    state.timeLeft = 512;
    state.hints = 1;
    state.won = true;
    state.ended = true;
  }
  ui.refresh();
  draw();
  if (scene === 'keypad') ui.openPanel('keypad');
  if (scene === 'safe') ui.openPanel('safe');
  if (scene === 'win') {
    const stats = [
      ['Time left', formatTime(state.timeLeft)],
      ['Time used', formatTime(START_SECONDS - state.timeLeft)],
      ['Hints used', String(state.hints)],
      ['Items found', `${itemCount(state)} of ${ITEM_ORDER.length}`],
      ['Locks opened', '3 of 3'],
    ];
    ui.showEnd(true, scoreOf(state), stats);
  }
}

if (shotScene) {
  applyShot(shotScene);
} else {
  ui.refresh();
  draw();
  startClock();
}

// ---- the QA handle -----------------------------------------------------

window.__archive = {
  state,
  ui,
  items: ITEMS,
  hotspots: HOTSPOTS.map((h) => h.id),
  click: (id) => { onHotspot(id); return state.seen[id] === true; },
  padlock: (code) => {
    ui.openPanel('padlock');
    for (const d of String(code)) actions.onPadlockDigit(d);
    actions.onPadlockEnter();
    return state.flags.padlockOpen;
  },
  keypad: (code) => {
    ui.openPanel('keypad');
    for (const d of String(code)) actions.onKeypad(d);
    actions.onKeypad('enter');
    return state.flags.keypadSolved;
  },
  safe: (code) => {
    ui.openPanel('safe');
    String(code).split('').forEach((d, i) => actions.onSafeWheel(i, d));
    actions.onSafeEnter();
    return state.flags.safeOpen;
  },
  dial: (value) => {
    ui.openPanel('dial');
    actions.onOil();
    actions.onCrank();
    const current = state.dialValue ?? 0;
    actions.onDialTurn(((value - current) % 60 + 60) % 60);
    actions.onDialPress();
    return state.flags.dialH1;
  },
  door: () => {
    ui.openPanel('door');
    actions.onDoorOpen();
    return state.flags.doorOpen;
  },
  hint: showHint,
  restart,
  win: () => {
    applyShot('win');
    return state.won;
  },
  setTime: (s) => { state.timeLeft = s; ui.refresh(); },
};
