// The page around the canvas: the lock chips, the inventory rail, the toasts,
// the zoomed panels for each lock, the hint card and the end screen. It owns the
// DOM; main.js owns the decisions and hands this module an actions object.

import { HOTSPOTS, ITEM_ORDER, ITEMS, LOCKS } from './data.js';
import { formatTime, hasItem, itemCount } from './state.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createUI(state, actions) {
  const $ = (sel) => document.querySelector(sel);
  const els = {
    canvas: $('#scene'),
    hotspots: $('#hotspots'),
    locks: $('#locks'),
    clock: $('#clock-text'),
    timer: $('#timer'),
    inv: $('#inv-items'),
    invCount: $('#inv-count'),
    toast: $('#toast'),
    panel: $('#panel'),
    panelTitle: $('#panel-title'),
    panelBody: $('#panel-body'),
    panelClose: $('#panel-close'),
    hintCard: $('#hintcard'),
    hintTier: $('#hint-tier'),
    hintText: $('#hint-text'),
    end: $('#end'),
    endEyebrow: $('#end-eyebrow'),
    endTitle: $('#end-title'),
    endStats: $('#end-stats'),
    endScore: $('#end-score'),
    mute: $('#mute-btn'),
  };

  let panelType = null;
  let toastTimer = null;

  // Hotspots are real buttons over the picture, so a click, Enter and a screen
  // reader all reach the same action.
  for (const spot of HOTSPOTS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hotspot';
    b.dataset.id = spot.id;
    b.style.left = `${spot.x}px`;
    b.style.top = `${spot.y}px`;
    b.style.width = `${spot.w}px`;
    b.style.height = `${spot.h}px`;
    b.setAttribute('aria-label', spot.label);
    b.innerHTML = `<span class="tag">${esc(spot.label)}</span>`;
    b.addEventListener('click', () => actions.onHotspot(spot.id));
    els.hotspots.append(b);
  }

  function toast(text) {
    els.toast.textContent = text;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3200);
  }

  function renderHud() {
    const f = state.flags;
    const open = { padlock: f.padlockOpen, keypad: f.keypadSolved, dial: f.doorOpen };
    els.locks.innerHTML = LOCKS.map((lock) => (
      `<span class="lock-chip ${open[lock.id] ? 'open' : ''}"><span class="dot"></span>${lock.short}</span>`
    )).join('');
    els.clock.textContent = formatTime(state.timeLeft);
    els.timer.classList.toggle('low', state.timeLeft <= 120);
    els.mute.textContent = actions.isMuted() ? 'Sound off' : 'Sound on';
    els.mute.setAttribute('aria-pressed', String(actions.isMuted()));
  }

  function renderInventory() {
    els.inv.innerHTML = ITEM_ORDER.map((id) => {
      const item = ITEMS[id];
      const owned = hasItem(state, id);
      const glyphClass = item.kind === 'paper' ? 'paper' : item.kind === 'iron' ? 'iron' : '';
      return `<button type="button" class="inv-slot ${owned ? 'filled' : 'empty'}" data-item="${id}" ${owned ? '' : 'disabled'} title="${esc(item.name)}">
        <span class="glyph ${glyphClass}">${owned ? item.glyph : '·'}</span>
        <span>${owned ? esc(item.name) : 'empty'}</span>
      </button>`;
    }).join('');
    els.invCount.textContent = `${itemCount(state)} items`;
    for (const b of els.inv.querySelectorAll('.inv-slot.filled')) {
      b.addEventListener('click', () => actions.onItem(b.dataset.item));
    }
  }

  function renderHotspots() {
    for (const b of els.hotspots.querySelectorAll('.hotspot')) {
      const id = b.dataset.id;
      b.classList.toggle('done', Boolean(state.seen[id]));
    }
  }

  function refresh() {
    renderHud();
    renderInventory();
    renderHotspots();
    if (panelType) renderPanel();
  }

  // ---- panels ----------------------------------------------------------

  function openPanel(type) {
    panelType = type;
    els.panel.hidden = false;
    renderPanel();
    const first = els.panelBody.querySelector('button, input');
    if (first) first.focus({ preventScroll: true });
  }

  function closePanel() {
    panelType = null;
    els.panel.hidden = true;
    els.panelBody.innerHTML = '';
  }

  function panelFrame(title, body) {
    els.panelTitle.textContent = title;
    els.panelBody.innerHTML = body;
    wirePanel();
  }

  function wirePanel() {
    els.panelBody.querySelectorAll('[data-key]').forEach((b) => {
      b.addEventListener('click', () => actions.onKeypad(b.dataset.key));
    });
    els.panelBody.querySelectorAll('[data-pad]').forEach((b) => {
      b.addEventListener('click', () => actions.onPadlockDigit(b.dataset.pad));
    });
    els.panelBody.querySelector('[data-act="pad-clear"]')?.addEventListener('click', actions.onPadlockClear);
    els.panelBody.querySelector('[data-act="pad-enter"]')?.addEventListener('click', actions.onPadlockEnter);
    els.panelBody.querySelector('[data-act="safe-enter"]')?.addEventListener('click', actions.onSafeEnter);
    els.panelBody.querySelectorAll('[data-wheel]').forEach((input) => {
      input.addEventListener('input', () => {
        const v = input.value.replace(/\D/g, '').slice(-1);
        input.value = v;
        if (v) actions.onSafeWheel(Number(input.dataset.wheel), v);
        if (v) {
          const next = els.panelBody.querySelector(`[data-wheel="${Number(input.dataset.wheel) + 1}"]`);
          if (next) next.focus();
        }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') actions.onSafeEnter();
      });
    });
    els.panelBody.querySelectorAll('[data-dial]').forEach((b) => {
      b.addEventListener('click', () => actions.onDialTurn(Number(b.dataset.dial)));
    });
    els.panelBody.querySelector('[data-act="dial-press"]')?.addEventListener('click', actions.onDialPress);
    els.panelBody.querySelector('[data-act="dial-oil"]')?.addEventListener('click', actions.onOil);
    els.panelBody.querySelector('[data-act="dial-crank"]')?.addEventListener('click', actions.onCrank);
    els.panelBody.querySelector('[data-act="door-open"]')?.addEventListener('click', actions.onDoorOpen);
    els.panelBody.querySelector('[data-act="door-check"]')?.addEventListener('click', actions.onDoorOpen);
  }

  function renderPanel() {
    if (panelType === 'padlock') return panelPadlock();
    if (panelType === 'keypad') return panelKeypad();
    if (panelType === 'safe') return panelSafe();
    if (panelType === 'dial') return panelDial();
    if (panelType === 'door') return panelDoor();
    if (panelType.startsWith('item:')) return panelItem(panelType.slice(5));
    return undefined;
  }

  function panelPadlock() {
    const entry = state.padlockEntry.padEnd(4, '·').split('').join(' ');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
    panelFrame('The chained padlock', `
      <div class="keypad">
        <div>
          <div class="keypad-display">${esc(entry)}</div>
          <div class="keypad-keys">
            ${keys.map((k) => `<button type="button" data-pad="${k}">${k}</button>`).join('')}
            <button type="button" data-act="pad-clear">Clear</button>
          </div>
          <button type="button" style="margin-top:10px;width:236px" data-act="pad-enter">Pull the shackle</button>
        </div>
        <div class="keypad-note">
          Four brass wheels, worn smooth. Something in the room stopped at a number.
          ${state.flags.padlockOpen ? '<br><b>The shackle hangs open.</b>' : ''}
        </div>
      </div>`);
  }

  function panelKeypad() {
    const display = state.flags.keypadSolved ? 'OPEN' : state.keypadEntry.padEnd(4, '·');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'enter'];
    panelFrame('Electronic keypad', `
      <div class="keypad">
        <div>
          <div class="keypad-display">${esc(display)}</div>
          <div class="keypad-keys">
            ${keys.map((k) => `<button type="button" data-key="${k}">${k === 'clear' ? 'CLR' : k === 'enter' ? 'ENTER' : k}</button>`).join('')}
          </div>
        </div>
        <div class="keypad-note">
          ${state.flags.chainDown
            ? 'The chain is off. The keys are live; a green light waits above them.'
            : 'The chain still covers half the keys. The padlock comes first.'}
          <br>Four digits. ${state.flags.keypadSolved ? '<b>The relay behind the steel has closed.</b>' : ''}
        </div>
      </div>`);
  }

  function panelSafe() {
    const lit = state.flags.lampOn;
    panelFrame('The strongbox', `
      <div class="prose">
        <p class="meta">Three brass wheels</p>
        <p>${lit ? 'The lamp lights the wheels: each carries a digit.' : 'The corner is dark; the wheels are only shadows.'}</p>
        <div class="safe-grid">
          ${[0, 1, 2].map((i) => `<input data-wheel="${i}" inputmode="numeric" maxlength="1" value="${esc(state.safeEntry[i] ?? '')}" aria-label="Wheel ${i + 1}" ${lit ? '' : 'disabled'}>`).join('')}
        </div>
        <button type="button" data-act="safe-enter" ${lit ? '' : 'disabled'}>Pull the handle</button>
        ${state.flags.safeOpen ? '<p><b>The strongbox stands open.</b></p>' : ''}
      </div>`);
  }

  function panelDial() {
    const num = state.dialValue ?? 0;
    const f = state.flags;
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `<span style="position:absolute;left:${130 + Math.cos(a) * 104 - 1}px;top:${130 + Math.sin(a) * 104 - 1}px;width:3px;height:9px;background:rgba(201,151,63,.7);transform:rotate(${a}rad)"></span>`;
    }).join('');
    panelFrame('The brass dial', `
      <div class="dial-wrap">
        <div>
          <div class="dial">
            <div class="dial-face"></div>
            <div class="dial-marker"></div>
            ${ticks}
            <div class="dial-readout">${String(num).padStart(2, '0')}</div>
          </div>
          <div class="dial-btns">
            <button type="button" data-dial="-1">−1</button>
            <button type="button" data-dial="1">+1</button>
            <button type="button" data-dial="-5">−5</button>
            <button type="button" data-dial="5">+5</button>
          </div>
        </div>
        <div class="dial-note">
          <p>${f.dialPowered ? 'The dial hums: powered.' : 'The dial is dead. Something must power it.'}</p>
          <p>${f.dialOiled ? 'Its bearing is oiled.' : 'It grinds when it moves.'}</p>
          <p>${f.dialCranked ? 'The crank is fitted.' : 'There is no handle on the spindle.'}</p>
          <div class="digit-row">
            <div class="digit-cell">${f.dialH1 ?? '·'}</div>
            <div class="digit-cell">${f.dialH2 ?? '·'}</div>
          </div>
          <p>
            <button type="button" data-act="dial-oil">Use oil</button>
            <button type="button" data-act="dial-crank">Fit crank</button>
            <button type="button" data-act="dial-press">Press the dial</button>
          </p>
          <p class="meta">Two numbers, in order: the face engraving says which.</p>
        </div>
      </div>`);
  }

  function panelDoor() {
    const f = state.flags;
    const row = (ok, label, detail) => `<div>${ok ? '<span class="yes">✔</span>' : '<span class="no">✘</span>'} ${esc(label)} <span class="meta">${esc(detail)}</span></div>`;
    const ready = f.padlockOpen && f.keypadSolved && f.dialH2 !== null;
    panelFrame('The steel door', `
      <div class="door-final">
        <p class="prose" style="text-align:left">Steel, older than the room, with three locks set into it like teeth.</p>
        <div class="checklist">
          ${row(f.padlockOpen, 'Chain lock', f.padlockOpen ? 'off' : 'a padlock holds it')}
          ${row(f.keypadSolved, 'Keypad', f.keypadSolved ? 'green' : 'dark')}
          ${row(f.doorReady ?? false, 'Brass dial', f.doorReady ? 'turned' : 'set')}
        </div>
        <div>
          <button type="button" data-act="door-open" ${ready ? '' : 'disabled'}>${ready ? 'Open the door' : 'It will not move yet'}</button>
        </div>
      </div>`);
  }

  function panelItem(id) {
    const item = ITEMS[id];
    if (id === 'note') {
      panelFrame('Archivist\'s note', `
        <div class="note-paper">
          <p class="small">For whoever the archive keeps</p>
          <p class="quote">"The strongbox remembers my first watch. Its number was three hundred and fourteen."</p>
          <p class="small">Set the wheels, and mind the dark.</p>
        </div>`);
      return;
    }
    if (id === 'ledger') {
      panelFrame('Sealed ledger', `
        <div class="note-paper">
          <p class="small">The last page, sealed in wax</p>
          <p class="quote">"This archive was bricked shut in the year eighteen hundred and thirty-six. The keypad keeps that year; I keep the key."</p>
          <p class="small">The wax is broken.</p>
        </div>`);
      return;
    }
    if (id === 'loupe') {
      panelFrame('Watchmaker\'s loupe', `
        <div class="prose"><p>A lens in a brass rim. Small engravings come clear through it: look at the clock.</p></div>`);
      return;
    }
    if (id === 'key') {
      panelFrame('Brass key', `
        <div class="prose"><p>A small key, warm from the strongbox. The desk drawer's keyhole is worn oval.</p></div>`);
      return;
    }
    if (id === 'crank') {
      panelFrame('Dial crank', `
        <div class="prose"><p>An iron handle with a square socket. It fits the brass dial's spindle.</p></div>`);
      return;
    }
    panelFrame(item.name, `<div class="prose"><p>${esc(item.hint)}.</p></div>`);
  }

  // ---- hints and end ---------------------------------------------------

  function showHint(hint) {
    els.hintCard.hidden = false;
    els.hintTier.textContent = `${hint.tier + 1}/3 · ${hint.stage}`;
    els.hintText.textContent = hint.text;
  }

  function hideHint() {
    els.hintCard.hidden = true;
  }

  function showEnd(won, score, stats) {
    els.end.hidden = false;
    els.endEyebrow.textContent = won ? 'The door opens' : 'The clock runs out';
    els.endTitle.textContent = won ? 'You escaped.' : 'The archive keeps you.';
    els.endStats.innerHTML = stats.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    els.endScore.textContent = won ? `Score ${score}` : 'No score: the room was not finished.';
    els.panel.hidden = true;
  }

  function hideEnd() {
    els.end.hidden = true;
  }

  els.panelClose.addEventListener('click', closePanel);
  els.panel.addEventListener('click', (e) => {
    if (e.target === els.panel) closePanel();
  });

  return {
    els, refresh, toast, openPanel, closePanel, showHint, hideHint, showEnd, hideEnd,
    get panelType() { return panelType; },
    renderPanel,
  };
}
