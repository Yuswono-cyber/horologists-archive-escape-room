// Everything the room is: one canvas, drawn from the state. No images are
// loaded; wood, brass, glass and shadow are all strokes, gradients and a seeded
// noise, so a frame drawn twice from the same state is the same frame.

const W = 1280;
const H = 800;

// A tiny deterministic generator, so grain and dust never jump between frames.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = {
  wallTop: '#4d3c29',
  wallBottom: '#6a5236',
  wainscot: '#33261a',
  wainscotLine: '#4a3520',
  floorNear: '#2a1c12',
  floorFar: '#463322',
  steel: '#4a5054',
  steelHi: '#8b9296',
  brass: '#c9973f',
  brassHi: '#f0cf82',
  brassDark: '#6e4c1c',
  ink: '#f2e6cd',
  glow: 'rgba(255, 196, 92, 0.16)',
};

function wall(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, 560);
  g.addColorStop(0, PALETTE.wallTop);
  g.addColorStop(0.7, PALETTE.wallBottom);
  g.addColorStop(1, '#38291b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 560);

  // Faint damask stripes.
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#c9a76a';
  for (let x = 18; x < W; x += 48) {
    ctx.beginPath();
    for (let y = 40; y < 540; y += 40) {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 10, y + 20, x, y + 40);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Picture rail and wainscot.
  ctx.fillStyle = '#4b3822';
  ctx.fillRect(0, 548, W, 7);
  ctx.fillStyle = PALETTE.wainscot;
  ctx.fillRect(0, 555, W, 45);
  ctx.strokeStyle = PALETTE.wainscotLine;
  ctx.lineWidth = 2;
  for (let x = 30; x < W; x += 118) {
    ctx.strokeRect(x, 562, 94, 30);
  }
}

function floor(ctx) {
  const g = ctx.createLinearGradient(0, 560, 0, H);
  g.addColorStop(0, PALETTE.floorFar);
  g.addColorStop(0.5, '#36251a');
  g.addColorStop(1, PALETTE.floorNear);
  ctx.fillStyle = g;
  ctx.fillRect(0, 560, W, H - 560);

  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  for (let i = -9; i <= 9; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 42, 560);
    ctx.lineTo(640 + i * 132, H);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.35;
  for (let y = 580; y < H; y += 42) {
    const t = (y - 560) / (H - 560);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.strokeStyle = `rgba(70, 50, 30, ${0.25 + t * 0.2})`;
    ctx.stroke();
  }
  ctx.restore();
}

function ambient(ctx) {
  // Cold rain light from the window, and its faint pool on the boards.
  const g = ctx.createRadialGradient(419, 220, 20, 419, 280, 470);
  g.addColorStop(0, 'rgba(165, 195, 220, 0.11)');
  g.addColorStop(1, 'rgba(165, 195, 220, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 760, 700);
  ctx.save();
  ctx.translate(419, 612);
  ctx.scale(1, 0.32);
  const pool = ctx.createRadialGradient(0, 0, 8, 0, 0, 250);
  pool.addColorStop(0, 'rgba(190, 210, 232, 0.1)');
  pool.addColorStop(1, 'rgba(190, 210, 232, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, 0, 250, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function vignette(ctx) {
  const g = ctx.createRadialGradient(640, 380, 260, 640, 400, 820);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.72, 'rgba(0,0,0,0.16)');
  g.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function dust(ctx) {
  const r = rng(7);
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const x = r() * W;
    const y = 90 + r() * 560;
    const rad = r() * 1.4 + 0.3;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(230, 205, 150, ${0.04 + r() * 0.08})`;
    ctx.fill();
  }
  ctx.restore();
}

// ---- the clock ---------------------------------------------------------

function clock(ctx) {
  const cx = 257;
  const cy = 226;
  const r = 74;
  ctx.save();
  ctx.translate(cx, cy);

  // Case and face.
  ctx.beginPath();
  ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
  ctx.fillStyle = '#3a2a18';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  const face = ctx.createRadialGradient(-16, -20, 10, 0, 0, r);
  face.addColorStop(0, '#efe3c6');
  face.addColorStop(1, '#c8b48c');
  ctx.fillStyle = face;
  ctx.fill();

  // Minute ticks.
  ctx.strokeStyle = '#4a3620';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    ctx.lineWidth = long ? 2.2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - (long ? 13 : 7)), Math.sin(a) * (r - (long ? 13 : 7)));
    ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
    ctx.stroke();
  }

  // Roman-ish hour marks.
  ctx.fillStyle = '#3a2a18';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hours = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  hours.forEach((h, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(h, Math.cos(a) * (r - 24), Math.sin(a) * (r - 24));
  });

  // Stopped at 7:25: the hour hand past 7, the minute hand on 5.
  const hourAngle = ((7 + 25 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minuteAngle = (25 / 60) * Math.PI * 2 - Math.PI / 2;
  const hand = (angle, len, width) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-width, 8);
    ctx.lineTo(0, -len);
    ctx.lineTo(width, 8);
    ctx.closePath();
    ctx.fillStyle = '#2b1e10';
    ctx.fill();
    ctx.restore();
  };
  hand(hourAngle, 40, 5);
  hand(minuteAngle, 58, 3.4);
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();

  // The tiny engraving the loupe can read.
  ctx.fillStyle = 'rgba(60,44,24,0.55)';
  ctx.font = 'italic 7px Georgia, serif';
  ctx.fillText('hor. min.', 0, 46);
  ctx.restore();
}

// ---- the painting ------------------------------------------------------

function painting(ctx, tilted) {
  const cx = 992;
  const cy = 254;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilted ? 0 : -0.06);

  // Frame.
  ctx.fillStyle = '#4b3418';
  ctx.fillRect(-78, -64, 156, 128);
  ctx.fillStyle = '#8a6a35';
  ctx.fillRect(-72, -58, 144, 116);

  // The picture: a watchmaker at his bench, in flat shapes.
  const g = ctx.createLinearGradient(0, -52, 0, 52);
  g.addColorStop(0, '#26313a');
  g.addColorStop(1, '#12181c');
  ctx.fillStyle = g;
  ctx.fillRect(-66, -52, 132, 104);
  ctx.fillStyle = '#c9a76a';
  ctx.beginPath();
  ctx.arc(-6, -12, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d2c18';
  ctx.beginPath();
  ctx.moveTo(-40, 52);
  ctx.quadraticCurveTo(-20, 4, -6, 8);
  ctx.quadraticCurveTo(10, 2, 30, 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,190,130,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-6, -12, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Its nail and hanging wire.
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 60, cy - 64);
  ctx.lineTo(cx, cy - 86);
  ctx.lineTo(cx + 60, cy - 64);
  ctx.stroke();
}

// ---- window ------------------------------------------------------------

function windowPane(ctx) {
  const x = 368;
  const y = 136;
  const w = 102;
  const h = 154;
  ctx.save();
  ctx.fillStyle = '#1a232a';
  ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#3a4a56');
  g.addColorStop(1, '#11181d');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // Rain.
  const r = rng(21);
  ctx.strokeStyle = 'rgba(190, 215, 230, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const rx = x + r() * w;
    const ry = y + r() * h;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 2, ry + 9 + r() * 12);
    ctx.stroke();
  }
  // Mullions.
  ctx.fillStyle = '#2c2014';
  ctx.fillRect(x + w / 2 - 3, y, 6, h);
  ctx.fillRect(x, y + h / 2 - 3, w, 6);
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 5;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

// ---- shelf of jars -----------------------------------------------------

function shelf(ctx) {
  const x = 348;
  const y = 330;
  const w = 112;
  const h = 172;
  ctx.save();
  ctx.fillStyle = '#2a1d10';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#3c2a16';
  ctx.fillRect(x - 4, y - 6, w + 8, 8);
  const rows = [y + 46, y + 96, y + 146];
  rows.forEach((ry, i) => {
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(x, ry, w, 5);
    const r = rng(40 + i);
    for (let j = 0; j < 4; j++) {
      const jx = x + 10 + j * 24;
      const jh = 18 + r() * 10;
      ctx.fillStyle = `rgba(${120 + r() * 60}, ${150 + r() * 50}, ${120 + r() * 40}, 0.35)`;
      ctx.fillRect(jx, ry - jh, 16, jh);
      ctx.strokeStyle = 'rgba(220, 200, 160, 0.35)';
      ctx.strokeRect(jx, ry - jh, 16, jh);
      ctx.fillStyle = 'rgba(230, 210, 170, 0.5)';
      ctx.fillRect(jx, ry - jh - 3, 16, 3);
    }
  });
  ctx.restore();
}

// ---- strongbox ---------------------------------------------------------

function strongbox(ctx, open) {
  const x = 114;
  const y = 480;
  const w = 170;
  const h = 160;
  ctx.save();
  // Cabinet.
  ctx.fillStyle = '#241a10';
  ctx.fillRect(x - 6, y - 8, w + 12, h + 14);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#4d4438');
  g.addColorStop(1, '#241d15');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5a4a30';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);

  if (!open) {
    // Three brass wheels and a handle.
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + 44 + i * 40, y + 80, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#0b0907';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.stroke();
      ctx.fillStyle = PALETTE.brass;
      ctx.font = 'bold 14px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('0', x + 44 + i * 40, y + 81);
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 70, y + 112, 36, 8);
    ctx.beginPath();
    ctx.arc(x + 88, y + 132, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Open: a dark mouth and the door swung to the left.
    ctx.fillStyle = '#070605';
    ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
    ctx.save();
    ctx.translate(x + 8, y + 8);
    ctx.transform(0.5, 0, -0.3, 1, 0, 0);
    ctx.fillStyle = '#2c251c';
    ctx.fillRect(-96, 0, 96, h - 16);
    ctx.strokeStyle = '#4d3f2a';
    ctx.strokeRect(-96, 0, 96, h - 16);
    ctx.restore();
    // Ledger glow inside.
    ctx.fillStyle = 'rgba(201, 151, 63, 0.22)';
    ctx.fillRect(x + 24, y + 30, w - 48, 10);
  }
  // A little brass plaque.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(x + 44, y + 18, 82, 16);
  ctx.fillStyle = 'rgba(240, 207, 130, 0.5)';
  ctx.font = '9px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('STRONGBOX', x + 85, y + 30);
  ctx.restore();
}

// ---- desk --------------------------------------------------------------

function desk(ctx, drawerOpen) {
  const x = 986;
  const y = 500;
  const w = 196;
  ctx.save();
  // Top.
  ctx.fillStyle = '#3a2714';
  ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = '#4c341b';
  ctx.fillRect(x, y, w, 6);
  // Legs.
  ctx.fillStyle = '#2a1c0e';
  ctx.fillRect(x + 10, y + 16, 14, 140);
  ctx.fillRect(x + w - 24, y + 16, 14, 140);
  // Drawer block.
  ctx.fillStyle = '#31210f';
  ctx.fillRect(x + 26, y + 22, w - 52, 58);
  ctx.strokeStyle = '#57401f';
  ctx.strokeRect(x + 32, y + 28, w - 64, 46);
  if (drawerOpen) {
    ctx.fillStyle = '#120c06';
    ctx.fillRect(x + 26, y + 30, w - 52, 50);
    ctx.fillStyle = '#3c2a15';
    ctx.fillRect(x + 20, y + 84, w - 40, 14);
  }
  // Papers and inkwell.
  ctx.fillStyle = '#d9ccae';
  ctx.save();
  ctx.translate(x + 56, y - 4);
  ctx.rotate(-0.08);
  ctx.fillRect(0, 0, 52, 9);
  ctx.restore();
  ctx.fillStyle = '#0d0b08';
  ctx.beginPath();
  ctx.arc(x + 134, y - 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- lamp --------------------------------------------------------------

function lamp(ctx, on) {
  const x = 1148;
  const y = 188;
  ctx.save();
  // Bracket.
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, 140);
  ctx.lineTo(x, y);
  ctx.stroke();
  // Shade.
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.lineTo(x + 30, y);
  ctx.lineTo(x + 16, y - 30);
  ctx.lineTo(x - 16, y - 30);
  ctx.closePath();
  ctx.fillStyle = on ? '#d9a94e' : '#5a4630';
  ctx.fill();
  ctx.strokeStyle = '#3a2a18';
  ctx.stroke();
  // Bulb.
  ctx.beginPath();
  ctx.arc(x, y + 6, 7, 0, Math.PI * 2);
  ctx.fillStyle = on ? '#ffe9ad' : '#3a3227';
  ctx.fill();
  if (on) {
    const g = ctx.createRadialGradient(x, y + 8, 4, x, y + 8, 210);
    g.addColorStop(0, 'rgba(255, 220, 150, 0.55)');
    g.addColorStop(0.5, 'rgba(255, 195, 100, 0.2)');
    g.addColorStop(1, 'rgba(255, 180, 70, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 4);
    ctx.lineTo(x + 20, y + 4);
    ctx.lineTo(x + 200, 620);
    ctx.lineTo(x - 200, 620);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---- plant -------------------------------------------------------------

function plant(ctx) {
  const x = 92;
  const y = 640;
  ctx.save();
  // Pot.
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 44);
  ctx.lineTo(x + 30, y - 44);
  ctx.lineTo(x + 22, y);
  ctx.lineTo(x - 22, y);
  ctx.closePath();
  ctx.fillStyle = '#5a341c';
  ctx.fill();
  ctx.fillStyle = '#7a4a28';
  ctx.fillRect(x - 33, y - 50, 66, 10);
  // Fronds.
  const r = rng(11);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + (i - 5) * 0.22 + (r() - 0.5) * 0.12;
    const len = 60 + r() * 54;
    ctx.beginPath();
    ctx.moveTo(x, y - 48);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y - 48 + Math.sin(a) * len * 0.6, x + Math.cos(a) * len, y - 48 + Math.sin(a) * len);
    ctx.strokeStyle = i % 2 ? '#4d6b3a' : '#3d5a2e';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

// ---- rug ---------------------------------------------------------------

function rug(ctx) {
  const cx = 630;
  const cy = 676;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 160, 34, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4a2a22';
  ctx.fill();
  ctx.strokeStyle = '#7a4a34';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 118, 22, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(214, 176, 120, 0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ---- the steel door ----------------------------------------------------

function door(ctx, state) {
  const x = 536;
  const y = 196;
  const w = 220;
  const h = 456;
  ctx.save();

  // Stone frame.
  ctx.fillStyle = '#211a13';
  ctx.fillRect(x - 22, y - 26, w + 44, h + 40);
  ctx.strokeStyle = '#3d3022';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 22, y - 26, w + 44, h + 40);
  ctx.strokeStyle = '#4f3e2a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 14, y - 18, w + 28, h + 26);

  if (state.flags.doorOpen) {
    // Beyond: a pale stair, drawn flat and bright.
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#7c93a8');
    g.addColorStop(0.6, '#c8d8e4');
    g.addColorStop(1, '#5a6b78');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 24, y + 330 + i * 24, w - 48, 6);
    // The door itself, swung left, in perspective.
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(0.32, 0, -0.18, 1, 0, 0);
    ctx.fillStyle = '#2e3235';
    ctx.fillRect(-w, 0, w, h);
    ctx.strokeStyle = '#565c60';
    ctx.strokeRect(-w + 10, 10, w - 20, h - 20);
    ctx.restore();
    ctx.restore();
    return;
  }

  // The slab.
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#3a3f42');
  g.addColorStop(0.45, '#565d61');
  g.addColorStop(0.6, '#464c50');
  g.addColorStop(1, '#2f3437');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // Brushed steel streaks.
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#dfe6ea';
  const r = rng(5);
  for (let i = 0; i < 60; i++) {
    const sx = x + r() * w;
    ctx.beginPath();
    ctx.moveTo(sx, y + 8);
    ctx.lineTo(sx, y + h - 8);
    ctx.stroke();
  }
  ctx.restore();

  // Riveted border.
  ctx.strokeStyle = '#5d6367';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  for (let i = 0; i < 14; i++) {
    for (const rx of [x + 20, x + w - 20]) {
      ctx.beginPath();
      ctx.arc(rx, y + 30 + i * 30, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(190, 200, 205, 0.35)';
      ctx.fill();
    }
  }

  // Central seam and a heavy handle.
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 14);
  ctx.lineTo(x + w / 2, y + h - 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(x + w - 46, y + 336, 26, 10);
  ctx.beginPath();
  ctx.arc(x + w - 33, y + 352, 12, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();

  // Keypad housing.
  const kx = x + 140;
  const ky = y + 96;
  ctx.fillStyle = '#17191a';
  ctx.fillRect(kx, ky, 60, 90);
  ctx.strokeStyle = '#5d6367';
  ctx.strokeRect(kx, ky, 60, 90);
  ctx.fillStyle = state.flags.keypadSolved ? '#7fe08a' : state.flags.chainDown ? '#2f6b3a' : '#3a1d1d';
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.flags.keypadSolved ? 'OPEN' : (state.keypadEntry || '----'), kx + 30, ky + 22);
  for (let r2 = 0; r2 < 3; r2++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#3a3f42';
      ctx.fillRect(kx + 8 + c * 15, ky + 34 + r2 * 15, 11, 11);
    }
  }

  // Dial plate.
  const dx = x + 68;
  const dy = y + 324;
  ctx.beginPath();
  ctx.arc(dx, dy, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#1b1712';
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 5;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(dx + Math.cos(a) * 32, dy + Math.sin(a) * 32);
    ctx.lineTo(dx + Math.cos(a) * 36, dy + Math.sin(a) * 36);
    ctx.strokeStyle = 'rgba(201, 151, 63, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const needle = ((state.dialValue ?? 0) / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(dx, dy);
  ctx.lineTo(dx + Math.cos(needle) * 28, dy + Math.sin(needle) * 28);
  ctx.strokeStyle = PALETTE.brassHi;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dx, dy, 5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
  if (state.flags.dialCranked) {
    ctx.strokeStyle = '#8d9498';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(dx + 6, dy + 6);
    ctx.lineTo(dx + 34, dy + 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dx + 36, dy + 28, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#6d7478';
    ctx.fill();
  }

  // The chain across the door, until the padlock opens.
  if (state.flags.chainDown) {
    ctx.strokeStyle = 'rgba(125, 128, 131, 0.8)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(x + 60 + i * 16, y + h + 8 + (i % 2) * 5, 10, 5, i % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (!state.flags.chainDown) {
    ctx.strokeStyle = '#7d8083';
    ctx.lineWidth = 7;
    for (let i = 0; i < 12; i++) {
      const lx = x + 12 + i * 17.5;
      ctx.beginPath();
      ctx.ellipse(lx, y + 200 + Math.sin(i * 0.9) * 3, 9, 6, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const lx = x + 12 + i * 17.5;
      ctx.beginPath();
      ctx.ellipse(lx, y + 197 + Math.sin(i * 0.9) * 3, 8, 4, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Padlock, hanging on the chain.
  const px = x + 102;
  const py = y + 210;
  ctx.save();
  ctx.translate(px, py);
  ctx.strokeStyle = state.flags.padlockOpen ? '#9aa0a3' : '#b7bdc0';
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (state.flags.padlockOpen) ctx.arc(0, -14, 12, Math.PI, Math.PI * 2.1);
  else ctx.arc(0, -12, 12, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#6b5a2e';
  roundRect(ctx, -18, -4, 36, 34, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  roundRect(ctx, -15, -2, 30, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#2a1d0c';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.padlockEntry || '----', 0, 16);
  ctx.restore();

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- the frame ---------------------------------------------------------

export function drawScene(canvas, state) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  wall(ctx);
  floor(ctx);
  ambient(ctx);
  rug(ctx);
  windowPane(ctx);
  shelf(ctx);
  clock(ctx);
  painting(ctx, state.flags.paintingTilted);
  strongbox(ctx, state.flags.safeOpen);
  desk(ctx, state.flags.drawerOpen);
  plant(ctx);
  lamp(ctx, state.flags.lampOn);
  door(ctx, state);
  dust(ctx);
  vignette(ctx);
}

export const CANVAS = { width: W, height: H };
