// The room's rules, as pure functions over the state object: what each hotspot
// and lock does, what it answers, and which stage the hint ladder is on. They
// return a small result record instead of touching the page, so the same rules
// run in the browser and under `node --test`.

import {
  CLOCK, DIAL_SEQUENCE, HINTS, ITEMS, KEYPAD_CODE, PADLOCK_CODE, SAFE_CODE,
} from './data.js';
import { addItem, hasItem, itemCount } from './state.js';

const answer = (text, extra = {}) => ({ ok: false, text, items: [], sound: 'click', ...extra });

export function padlockCode() {
  return PADLOCK_CODE;
}

export function clockTime() {
  return `${CLOCK.hour}:${String(CLOCK.minute).padStart(2, '0')}`;
}

// ---- room objects -------------------------------------------------------

export function inspectClock(state) {
  state.seen.clock = true;
  if (hasItem(state, 'loupe')) {
    state.flags.clockRead = true;
    return answer(
      `The hands have stopped at ${clockTime()}. Under the loupe, an engraving on the face: "hours, then minutes".`,
      { sound: 'tick' },
    );
  }
  return answer(`The hands have stopped at ${clockTime()}. Something is engraved very small on the face.`, { sound: 'tick' });
}

export function inspectPainting(state) {
  state.seen.painting = true;
  if (state.flags.paintingTilted) return answer('The painting hangs straight now. The wall behind it is bare.');
  state.flags.paintingTilted = true;
  addItem(state, 'note');
  return answer('You straighten the painting and a folded card slips from behind it: the archivist\'s note.', { sound: 'paper', items: ['note'] });
}

export function inspectPlant(state) {
  state.seen.plant = true;
  if (hasItem(state, 'loupe')) return answer('Only dry leaves left in the pot.');
  addItem(state, 'loupe');
  return answer('Half buried in the fern\'s soil: a watchmaker\'s loupe, its brass rim still bright.', { sound: 'pickup', items: ['loupe'] });
}

export function inspectRug(state) {
  state.seen.rug = true;
  if (hasItem(state, 'oil')) return answer('The rug is worn through where the oil can sat.');
  addItem(state, 'oil');
  return answer('Under the worn rug: a small oil can, still half full.', { sound: 'pickup', items: ['oil'] });
}

export function toggleLamp(state) {
  state.flags.lampOn = !state.flags.lampOn;
  state.seen.lamp = true;
  return answer(
    state.flags.lampOn ? 'The desk lamp hums on. The strongbox corner is lit now.' : 'The lamp clicks off. The corner goes dark.',
    { sound: 'switch', lamp: state.flags.lampOn },
  );
}

export function inspectWindow(state) {
  state.seen.window = true;
  return answer('Rain runs down the narrow window. Outside is only the grey of a courtyard.', { sound: 'rain' });
}

export function inspectShelf(state) {
  state.seen.shelf = true;
  return answer('Jars of watch springs, each labelled in a dead man\'s hand. Nothing in them opens.');
}

export function inspectDesk(state) {
  state.seen.desk = true;
  if (state.flags.drawerOpen) return answer('The drawer hangs open, empty now.');
  if (!hasItem(state, 'key')) return answer('The desk drawer is locked. A small brass keyhole, worn oval.');
  state.flags.drawerOpen = true;
  addItem(state, 'crank');
  return answer('The brass key turns. Inside the drawer: an iron crank handle.', { sound: 'unlock', items: ['crank'] });
}

export function readLedger(state) {
  return answer(`The ledger's sealed page gives way: "This archive was bricked shut in ${KEYPAD_CODE}."`, { sound: 'paper' });
}

export function readNote(state) {
  return answer(`The card reads: "The strongbox remembers my first watch. Its number was ${SAFE_CODE}."`, { sound: 'paper' });
}

// ---- the chain lock (4-digit padlock) ----------------------------------

export function pressPadlock(state, digit) {
  if (state.flags.padlockOpen) return answer('The padlock hangs open.');
  if (!/^\d$/.test(digit)) return answer('Only digits turn the wheels.');
  if (state.padlockEntry.length >= 4) return answer('Four wheels, four digits. Clear one to change it.');
  state.padlockEntry += digit;
  return answer(`Wheel ${state.padlockEntry.length}: ${digit}`, { sound: 'dial', entry: state.padlockEntry });
}

export function clearPadlock(state) {
  state.padlockEntry = '';
  return answer('The wheels reset to 0 0 0 0.', { sound: 'dial', entry: '' });
}

export function submitPadlock(state) {
  if (state.flags.padlockOpen) return answer('The padlock already hangs open.');
  const entry = state.padlockEntry;
  if (entry.length < 4) return answer('Four digits first. The wheels are still turning.', { entry });
  if (entry !== PADLOCK_CODE) {
    state.padlockEntry = '';
    return answer('The shackle does not give. The wheels snap back to zero.', { sound: 'wrong', entry: '', wrong: true });
  }
  state.flags.padlockOpen = true;
  state.flags.chainDown = true;
  state.padlockEntry = '';
  return answer('The padlock opens and the chain slides off the door.', { sound: 'chain', opened: 'padlock', entry: '' });
}

// ---- the strongbox (3 brass wheels) ------------------------------------

export function setSafeWheel(state, index, digit) {
  if (state.flags.safeOpen) return answer('The strongbox is open.');
  if (!state.flags.lampOn) return answer('Too dark to read the wheels. Something in the room makes light.');
  if (!/^\d$/.test(digit)) return answer('The wheels carry digits only.');
  state.safeEntry[index] = digit;
  return answer(`Wheel ${index + 1}: ${digit}`, { sound: 'dial', entry: state.safeEntry.join('') });
}

export function submitSafe(state) {
  if (state.flags.safeOpen) return answer('The strongbox stands open.');
  if (!state.flags.lampOn) return answer('Too dark to read the wheels. Light the lamp.');
  const entry = state.safeEntry.join('');
  if (state.safeEntry.some((wheel) => wheel === '') || entry.length < 3) return answer('Set all three wheels first.', { entry });
  if (entry !== SAFE_CODE) {
    state.safeEntry = ['', '', ''];
    return answer('The wheels spin loose. Wrong number.', { sound: 'wrong', entry: '', wrong: true });
  }
  state.flags.safeOpen = true;
  addItem(state, 'key');
  addItem(state, 'ledger');
  return answer('The strongbox swings open: a brass key and a sealed ledger inside.', { sound: 'unlock', items: ['key', 'ledger'], opened: 'safe' });
}

// ---- the electronic keypad --------------------------------------------

export function pressKeypad(state, key) {
  if (!state.flags.chainDown) return answer('The chain still lies across the keypad.');
  if (state.flags.keypadSolved) return answer('The keypad glows green. It has done its work.');
  if (state.flags.doorOpen) return answer('The door is open.');
  if (key === 'clear') {
    state.keypadEntry = '';
    return answer('Cleared.', { sound: 'click', entry: '' });
  }
  if (key === 'enter') return submitKeypad(state);
  if (!/^\d$/.test(key)) return answer('Only digits.');
  if (state.keypadEntry.length >= 4) return answer('Four digits at most. Clear to retry.');
  state.keypadEntry += key;
  return answer(`Keypad: ${state.keypadEntry}`, { sound: 'beep', entry: state.keypadEntry });
}

export function submitKeypad(state) {
  const entry = state.keypadEntry;
  if (entry.length < 4) return answer('The keypad wants four digits.', { entry });
  if (entry !== KEYPAD_CODE) {
    state.keypadEntry = '';
    return answer('The keypad flashes red and clears.', { sound: 'wrong', entry: '', wrong: true });
  }
  state.flags.keypadSolved = true;
  state.flags.dialPowered = true;
  state.keypadEntry = '';
  return answer('Green. Somewhere behind the steel, a relay closes and the dial hums.', { sound: 'unlock', opened: 'keypad', entry: '' });
}

// ---- the brass dial ----------------------------------------------------

export function dialTurn(state, delta) {
  if (!state.flags.dialPowered) return answer('The dial is dead. The keypad has not powered it.');
  if (!state.flags.dialCranked) return answer('The dial has no handle. Something is missing.');
  state.dialValue = (((state.dialValue ?? 0) + delta) % 60 + 60) % 60;
  return answer(`Dial reads ${state.dialValue}.`, { sound: 'dial', value: state.dialValue });
}

export function dialPress(state) {
  if (!state.flags.dialPowered) return answer('The dial is dead. The keypad has not powered it.');
  if (!state.flags.dialOiled) return answer('The wheel grinds and will not settle. It wants oil.');
  if (!state.flags.dialCranked) return answer('The dial has no handle. Something is missing.');
  const value = state.dialValue ?? 0;
  if (state.flags.dialH1 === null || state.flags.dialH1 === undefined) {
    state.flags.dialH1 = value;
    return answer(`The first wheel locks at ${value}. Now the second.`, { sound: 'click', stage: 1 });
  }
  state.flags.dialH2 = value;
  const [a, b] = DIAL_SEQUENCE;
  if (state.flags.dialH1 !== a || state.flags.dialH2 !== b) {
    const wrong = [state.flags.dialH1, state.flags.dialH2];
    state.flags.dialH1 = null;
    state.flags.dialH2 = null;
    return answer(`The dial rejects ${wrong[0]} and ${wrong[1]}. It resets with a heavy clunk.`, { sound: 'wrong', wrong: true });
  }
  state.flags.doorReady = true;
  return answer('The dial turns the last tumbler. Something heavy shifts inside the door.', { sound: 'door', doorReady: true });
}

export function useOilOnDial(state) {
  if (!hasItem(state, 'oil')) return answer('You have no oil.');
  if (state.flags.dialOiled) return answer('The dial is already oiled.');
  state.flags.dialOiled = true;
  return answer('A drop of oil sinks into the dial\'s bearing.', { sound: 'oil' });
}

export function useCrankOnDial(state) {
  if (!hasItem(state, 'crank')) return answer('You have no crank.');
  if (state.flags.dialCranked) return answer('The crank is already fitted.');
  state.flags.dialCranked = true;
  return answer('The iron crank slots over the dial\'s spindle.', { sound: 'metal' });
}

// ---- the door ----------------------------------------------------------

export function clickDoor(state) {
  if (state.flags.doorOpen) return answer('The door stands open.');
  const locks = [state.flags.padlockOpen, state.flags.keypadSolved, state.flags.doorReady];
  if (!locks.every(Boolean)) return answer('The steel door does not move. Three locks hold it.');
  return answer('You lean on the door and it swings.', { win: true, sound: 'door' });
}

export function openDoor(state) {
  state.flags.doorOpen = true;
  state.won = true;
  state.ended = true;
  return answer('You pull the door and the archive lets you go.', { sound: 'door', win: true });
}

// ---- hints -------------------------------------------------------------

export function hintStageOf(state) {
  const f = state.flags;
  if (!state.seen.clock && !f.padlockOpen) return 'clock';
  if (!f.padlockOpen) return 'padlock';
  if (!f.safeOpen) return f.lampOn ? 'safe' : 'dark';
  if (!f.drawerOpen) return 'drawer';
  if (!f.keypadSolved) return 'keypad';
  if (!f.doorOpen) return 'dial';
  return 'door';
}

export function hintFor(state) {
  const stage = hintStageOf(state);
  if (state.hintStage !== stage) {
    state.hintStage = stage;
    state.hintTier = 0;
  }
  const tier = Math.min(state.hintTier, HINTS[stage].length - 1);
  return { stage, tier, text: HINTS[stage][tier] };
}

export function advanceHint(state) {
  const hint = hintFor(state);
  state.hintTier = Math.min(hint.tier + 1, HINTS[hint.stage].length - 1);
  state.hints += 1;
  return hint;
}

export function inventorySummary(state) {
  return state.items.map((id) => ITEMS[id].name).join(', ') + (itemCount(state) === 0 ? 'nothing yet' : '');
}
