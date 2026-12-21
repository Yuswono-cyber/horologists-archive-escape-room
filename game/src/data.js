// The archive's fixed facts: what stands in the room, what can be found, and the
// numbers the locks were built from. Every code in the game is derived from this
// one object, so the clock on the wall and the padlock can never disagree.

export const CLOCK = { hour: 7, minute: 25 };

const two = (n) => String(n).padStart(2, '0');

// The padlock combination is the time the archive clock stopped: HHMM.
export const PADLOCK_CODE = `${two(CLOCK.hour)}${two(CLOCK.minute)}`;
// The strongbox's three brass wheels: the number on the archivist's first watch.
export const SAFE_CODE = '314';
// The ledger's sealed page: the year the archive was bricked shut.
export const KEYPAD_CODE = '1836';
// The final dial asks for the hour, then the minute, as the engraving says.
export const DIAL_SEQUENCE = [CLOCK.hour, CLOCK.minute];

export const ITEMS = {
  note: { name: "Archivist's note", glyph: 'N', kind: 'paper', hint: 'a folded card' },
  loupe: { name: "Watchmaker's loupe", glyph: 'O', kind: 'iron', hint: 'a small lens' },
  key: { name: 'Brass key', glyph: 'K', kind: 'brass', hint: 'a warm brass key' },
  ledger: { name: 'Sealed ledger', glyph: 'L', kind: 'paper', hint: 'a leather book' },
  crank: { name: 'Dial crank', glyph: 'C', kind: 'iron', hint: 'an iron handle' },
  oil: { name: 'Oil can', glyph: 'D', kind: 'brass', hint: 'a drip of oil' },
};

export const ITEM_ORDER = ['note', 'loupe', 'key', 'ledger', 'crank', 'oil'];

// Every rectangle is in the 1280x800 frame, over what render.js draws there.
export const HOTSPOTS = [
  { id: 'clock', label: 'The stopped clock', x: 176, y: 138, w: 162, h: 176 },
  { id: 'painting', label: 'A crooked painting', x: 894, y: 172, w: 196, h: 164 },
  { id: 'safe', label: 'The strongbox', x: 104, y: 468, w: 190, h: 186 },
  { id: 'desk', label: 'The archivist desk', x: 972, y: 452, w: 224, h: 206 },
  { id: 'plant', label: 'A dusty fern', x: 40, y: 528, w: 104, h: 152 },
  { id: 'lamp', label: 'The desk lamp', x: 1104, y: 128, w: 88, h: 132 },
  { id: 'window', label: 'The narrow window', x: 368, y: 136, w: 102, h: 154 },
  { id: 'shelf', label: 'A shelf of jars', x: 348, y: 330, w: 112, h: 172 },
  { id: 'rug', label: 'The worn rug', x: 496, y: 636, w: 300, h: 62 },
  { id: 'door', label: 'The steel door', x: 536, y: 196, w: 220, h: 456 },
  { id: 'padlock', label: 'A chained padlock', x: 596, y: 372, w: 84, h: 74 },
  { id: 'keypad', label: 'Electronic keypad', x: 676, y: 292, w: 74, h: 104 },
  { id: 'dial', label: 'The brass dial', x: 556, y: 520, w: 96, h: 96 },
];

// The three locks on the door, in the order the room lets you open them.
export const LOCKS = [
  { id: 'padlock', name: 'Chain lock', short: 'Chain' },
  { id: 'keypad', name: 'Keypad', short: 'Keypad' },
  { id: 'dial', name: 'Brass dial', short: 'Dial' },
];

// One hint per tier for each stage of the chain; hints.js picks the stage.
export const HINTS = {
  clock: [
    'The clock has stopped, but it stopped somewhere. Look at where its hands lie.',
    'The small hand sits just past the seven; the big hand is on the five of five minutes.',
    'Read the hands as a time, hours first: 7 and 25, written 0725.',
  ],
  padlock: [
    'The padlock wants four digits, and the room already told you four.',
    'The stopped clock is the only thing in the room that holds a number.',
    'Enter the clock time on the padlock: 0725.',
  ],
  dark: [
    'The strongbox corner is too dark to read. Something in the room makes light.',
    'The desk lamp is unlit. Click it.',
    'Turn on the lamp, then the safe wheels can be read.',
  ],
  safe: [
    'The painting hangs crooked. Straighten your view of it.',
    'Behind the painting is a note: the strongbox number is on it.',
    'Set the three wheels to 314 and pull the handle.',
  ],
  drawer: [
    'The desk drawer is locked, and the strongbox gave you a key.',
    'Find the brass key in the strongbox, then open the desk drawer.',
    'Click the desk with the brass key in hand.',
  ],
  keypad: [
    'The ledger names a year. The keypad wants four digits.',
    'Read the ledger in your inventory: the archive was sealed in 1836.',
    'Type 1836 on the keypad and press ENTER.',
  ],
  dial: [
    'The dial is dead until the keypad accepts, and bare until it has a handle.',
    'The crank is in the drawer. Oil it first: the rug hides an oil can.',
    'Oil the dial, fit the crank, then turn 7 and press, 25 and press.',
  ],
  door: [
    'All three locks answer now. Open the door.',
    'Click the steel door and pull it.',
    'The door is yours: click it once more.',
  ],
};
