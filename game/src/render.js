// Word Forge — everything the player sees: title, play and end screens on one
// canvas, plus drifting embers. draw() returns the hit areas input needs.

import { EMBERS, FIELD, FONT, PALETTE } from './config.js';
import { TOTAL_ROUNDS as ROUNDS } from './world.js';
import { createRandom } from './random.js';

const TILE = 76;
const GAP = 10;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(ctx, x, y, w, h, label, enabled, accent) {
  ctx.fillStyle = enabled ? (accent ? PALETTE.accent : PALETTE.button) : PALETTE.tileUsed;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.buttonEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = enabled ? PALETTE.text : PALETTE.muted;
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return { x, y, w, h };
}

function drawEmbers(ctx, embers, dt, width, height) {
  for (const e of embers) {
    e.y -= e.speed * dt;
    e.x += Math.sin((e.y + e.phase) / 60) * 12 * dt;
    if (e.y < -8) {
      e.y = height + 8;
      e.x = Math.random() * width;
    }
    ctx.globalAlpha = e.alpha;
    ctx.fillStyle = e.golden ? PALETTE.ember : PALETTE.emberDim;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function createEmbers(seed) {
  const rng = createRandom(seed ^ 0x5eed);
  const embers = [];
  for (let i = 0; i < EMBERS.count; i++) {
    embers.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      speed: EMBERS.minSpeed + rng() * (EMBERS.maxSpeed - EMBERS.minSpeed),
      size: EMBERS.minSize + rng() * (EMBERS.maxSize - EMBERS.minSize),
      alpha: 0.35 + rng() * 0.6,
      golden: rng() > 0.5,
      phase: rng() * 360,
    });
  }
  return embers;
}

function drawTitle(ctx, game, embers, dt, best) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawEmbers(ctx, embers, dt, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.demand;
  ctx.font = `800 92px ${FONT}`;
  ctx.fillText('WORD FORGE', FIELD.width / 2, 128);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 26px ${FONT}`;
  ctx.fillText('Feed the forge. Mind its demands.', FIELD.width / 2, 172);

  // How-to-play panel: rules, controls and the twist, all on screen.
  const px = 240, py = 195, pw = 800, ph = 330;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, px, py, pw, ph, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('HOW TO PLAY', px + 28, py + 40);
  ctx.font = `400 21px ${FONT}`;
  const lines = [
    '• You get a rack of 8 letters. Click tiles or type to build a word,',
    '  then FORGE it (Enter). Words must be 3+ letters, from the rack,',
    '  and in the forge\u2019s lexicon.',
    '• THE TWIST — every round the forge makes a DEMAND: a word',
    '  containing a letter, starting or ending with one, of 5+ letters,',
    '  or with a double letter. Meet it for full points +25 bonus.',
    '• A word that misses the demand still scores half — but costs a life.',
    '  You have 3 lives for 10 rounds. Golden tiles double a word.',
    '• MULLIGAN redraws the rack for −20 points. Backspace undoes a letter.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, px + 28, py + 70 + i * 25));
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 19px ${FONT}`;
  ctx.fillText('Controls: mouse + keyboard  •  A–Z type  •  Enter forge  •  Backspace undo  •  M mulligan', px + 28, py + 302);

  const hits = {};
  hits.start = button(ctx, FIELD.width / 2 - 130, 545, 260, 62, 'START FORGING', true, true);
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 648);
  }
  return hits;
}

function drawPlay(ctx, game, embers, dt) {
  ctx.fillStyle = PALETTE.field;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawEmbers(ctx, embers, dt, FIELD.width, FIELD.height);

  // Top bar: round, score, lives, best.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`Round ${game.round} / ${ROUNDS}`, 40, 48);
  ctx.textAlign = 'center';
  ctx.fillText(`Score ${game.score}`, FIELD.width / 2, 48);
  ctx.textAlign = 'right';
  const hearts = '♥'.repeat(Math.max(0, game.lives)) + '♡'.repeat(Math.max(0, 3 - game.lives));
  ctx.fillStyle = PALETTE.bad;
  ctx.fillText(hearts, FIELD.width - 40, 48);

  // Demand banner.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 72, 700, 56, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.demand;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.demand;
  ctx.font = `700 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`DEMAND: ${game.demand.text}`, FIELD.width / 2, 107);

  // Current word, big and centred.
  const word = game.word.join('');
  ctx.fillStyle = word ? PALETTE.text : PALETTE.muted;
  ctx.font = `800 56px ${FONT}`;
  ctx.fillText(word || '— build a word —', FIELD.width / 2, 210);

  // Message line.
  if (game.message) {
    ctx.fillStyle = game.messageKind === 'good' ? PALETTE.good : game.messageKind === 'bad' ? PALETTE.bad : PALETTE.muted;
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText(game.message, FIELD.width / 2, 258);
  }

  // Rack tiles.
  const hits = { tiles: [] };
  const rackW = 8 * TILE + 7 * GAP;
  const startX = (FIELD.width - rackW) / 2;
  const tileY = 300;
  game.rack.forEach((letter, i) => {
    const x = startX + i * (TILE + GAP);
    const used = game.used[i];
    const golden = i === game.goldenIndex;
    ctx.fillStyle = used ? PALETTE.tileUsed : golden ? PALETTE.golden : PALETTE.tile;
    roundRect(ctx, x, tileY, TILE, TILE, 10);
    ctx.fill();
    ctx.strokeStyle = golden ? PALETTE.goldenEdge : PALETTE.tileEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = used ? PALETTE.muted : PALETTE.ink;
    ctx.font = `800 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, x + TILE / 2, tileY + TILE / 2 + 2);
    if (golden && !used) {
      ctx.fillStyle = PALETTE.goldenEdge;
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText('×2', x + TILE / 2, tileY + TILE - 12);
    }
    hits.tiles.push({ x, y: tileY, w: TILE, h: TILE, index: i });
  });
  ctx.textBaseline = 'alphabetic';

  // Buttons.
  const by = 430;
  hits.forge = button(ctx, FIELD.width / 2 - 230, by, 140, 56, 'FORGE ⏎', word.length >= 3, true);
  hits.clear = button(ctx, FIELD.width / 2 - 70, by, 140, 56, 'CLEAR', word.length > 0, false);
  hits.mulligan = button(ctx, FIELD.width / 2 + 90, by, 140, 56, 'MULLIGAN', true, false);

  // Forged words so far.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 20px ${FONT}`;
  ctx.textAlign = 'center';
  const forged = game.forged.map((f) => `${f.word} (+${f.points}${f.met ? '' : ', missed'})`).join('   ');
  if (forged) ctx.fillText(forged, FIELD.width / 2, 540);
  ctx.fillText('Click a tile or type A–Z  •  Enter forges  •  Backspace undoes  •  M redraws the rack', FIELD.width / 2, 600);
  return hits;
}

function drawEnd(ctx, game, embers, dt, best) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawEmbers(ctx, embers, dt, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.demand;
  ctx.font = `800 72px ${FONT}`;
  ctx.fillText('THE FORGE COOLS', FIELD.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 26px ${FONT}`;
  const reason = game.lives <= 0 ? 'The forge took all three of your lives.' : 'Ten rounds at the anvil — done.';
  ctx.fillText(reason, FIELD.width / 2, 205);

  ctx.font = `800 84px ${FONT}`;
  ctx.fillStyle = PALETTE.golden;
  ctx.fillText(`${game.score}`, FIELD.width / 2, 305);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText('final score', FIELD.width / 2, 368);
  const met = game.forged.filter((f) => f.met).length;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${game.forged.length} words forged  •  ${met} demands met  •  best ${Math.max(best, game.score)}`, FIELD.width / 2, 420);

  const hits = {};
  hits.again = button(ctx, FIELD.width / 2 - 130, 480, 260, 62, 'FORGE AGAIN', true, true);
  return hits;
}

/** Draw one frame for `scene` ('title' | 'play' | 'over'); returns hit areas. */
export function draw(ctx, scene, game, embers, dt, best) {
  ctx.save();
  if (scene === 'title') return drawTitle(ctx, game, embers, dt, best);
  if (scene === 'over') return drawEnd(ctx, game, embers, dt, best);
  return drawPlay(ctx, game, embers, dt);
}
