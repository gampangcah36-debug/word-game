// Word Forge — the game itself: rack, demand, forging, scoring, lives.
// One job: the rules and the state. No drawing, no input, no sound here.

import { BAG, DEMAND_BONUS, GOLDEN_MULTIPLIER, LIVES, MIN_WORD, MULLIGAN_COST, POINTS_PER_LETTER, RACK_SIZE } from './config.js';
import { createRandom } from './random.js';
import { WORDS, WORD_SET } from './words.js';

export const TOTAL_ROUNDS = 10;

/** Pick a letter from the weighted bag. */
function drawLetter(rng) {
  const entries = Object.entries(BAG);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  let roll = rng() * total;
  for (const [letter, count] of entries) {
    roll -= count;
    if (roll < 0) return letter;
  }
  return 'E';
}

/** All lexicon words buildable from this rack (each rack letter used once).
 *  Returned UPPER-CASE, matching the rack. */
export function formableWords(rack) {
  const counts = {};
  for (const letter of rack) counts[letter] = (counts[letter] || 0) + 1;
  const out = [];
  for (const raw of WORDS) {
    const word = raw.toUpperCase();
    const need = {};
    let ok = true;
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (counts[letter] || 0)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(word);
  }
  return out;
}

function hasDouble(word) {
  for (let i = 1; i < word.length; i++) if (word[i] === word[i - 1]) return true;
  return false;
}

/** Every demand this rack could satisfy, as { type, letter?, min?, text }. */
function demandOptions(rack, formable) {
  const options = [];
  const letters = [...new Set(rack)];
  for (const letter of letters) {
    if (formable.some((w) => w.includes(letter))) {
      options.push({ type: 'contains', letter, text: `Forge a word containing ${letter}` });
    }
  }
  for (const letter of letters) {
    if (formable.some((w) => w.startsWith(letter))) {
      options.push({ type: 'starts', letter, text: `Forge a word starting with ${letter}` });
    }
  }
  for (const letter of letters) {
    if (formable.some((w) => w.endsWith(letter))) {
      options.push({ type: 'ends', letter, text: `Forge a word ending with ${letter}` });
    }
  }
  if (formable.some((w) => w.length >= 6)) options.push({ type: 'length', min: 6, text: 'Forge a word of 6+ letters' });
  else if (formable.some((w) => w.length >= 5)) options.push({ type: 'length', min: 5, text: 'Forge a word of 5+ letters' });
  else if (formable.some((w) => w.length >= 4)) options.push({ type: 'length', min: 4, text: 'Forge a word of 4+ letters' });
  if (formable.some(hasDouble)) options.push({ type: 'double', text: 'Forge a word with a double letter' });
  return options;
}

function demandMet(demand, word) {
  switch (demand.type) {
    case 'contains': return word.includes(demand.letter);
    case 'starts': return word.startsWith(demand.letter);
    case 'ends': return word.endsWith(demand.letter);
    case 'length': return word.length >= demand.min;
    case 'double': return hasDouble(word);
    default: return false;
  }
}

/** Build a rack that always hides at least one forgeable word: start from a
 *  random lexicon word, then top up with bag letters. */
function makeRack(rng) {
  const seedWord = WORDS[Math.floor(rng() * WORDS.length)];
  const rack = [...seedWord.toUpperCase()];
  while (rack.length < RACK_SIZE) rack.push(drawLetter(rng));
  // Shuffle so the seed word is not sitting in plain sight.
  for (let i = rack.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rack[i], rack[j]] = [rack[j], rack[i]];
  }
  return rack;
}

function newRound(state) {
  const rng = state.rng;
  let rack = makeRack(rng);
  let options = demandOptions(rack, formableWords(rack));
  let guard = 0;
  while (options.length === 0 && guard++ < 20) {
    rack = makeRack(rng);
    options = demandOptions(rack, formableWords(rack));
  }
  state.rack = rack;
  state.goldenIndex = Math.floor(rng() * rack.length);
  state.demand = options[Math.floor(rng() * options.length)] ?? { type: 'contains', letter: rack[0], text: `Forge a word containing ${rack[0]}` };
  state.word = [];
  state.used = new Array(rack.length).fill(false);
  state.strikes = 0;
}

export function createGame(seed) {
  const state = {
    rng: createRandom(seed),
    seed,
    round: 1,
    score: 0,
    lives: LIVES,
    rack: [],
    goldenIndex: 0,
    demand: null,
    word: [],
    used: [],
    strikes: 0,
    message: '',
    messageKind: '',
    forged: [],
    over: false,
    best: 0,
  };
  newRound(state);
  return state;
}

/** How many of `letter` are still free on the rack. */
function freeCount(state, letter) {
  let n = 0;
  for (let i = 0; i < state.rack.length; i++) {
    if (state.rack[i] === letter && !state.used[i]) n++;
  }
  return n;
}

export function addLetter(state, letter) {
  if (state.over) return false;
  if (state.word.length >= RACK_SIZE) return false;
  if (freeCount(state, letter) <= 0) return false;
  for (let i = 0; i < state.rack.length; i++) {
    if (state.rack[i] === letter && !state.used[i]) {
      state.used[i] = true;
      state.word.push(letter);
      state.message = '';
      return true;
    }
  }
  return false;
}

export function removeLast(state) {
  const letter = state.word.pop();
  if (letter === undefined) return false;
  for (let i = state.rack.length - 1; i >= 0; i--) {
    if (state.rack[i] === letter && state.used[i]) {
      state.used[i] = false;
      break;
    }
  }
  return true;
}

export function clearWord(state) {
  state.word = [];
  state.used = new Array(state.rack.length).fill(false);
}

/** Forge the built word. Returns { ok, points, met, gameOver, reason? }. */
export function submitWord(state) {
  const word = state.word.join('');
  if (word.length < MIN_WORD) {
    state.message = `Too short — ${MIN_WORD} letters at least.`;
    state.messageKind = 'bad';
    return { ok: false, reason: 'short' };
  }
  if (!WORD_SET.has(word.toLowerCase())) {
    state.message = `"${word}" is not in the forge's lexicon.`;
    state.messageKind = 'bad';
    return { ok: false, reason: 'unknown' };
  }
  const goldenUsed = state.used[state.goldenIndex];
  const met = demandMet(state.demand, word);
  let points = word.length * POINTS_PER_LETTER;
  if (met) points += DEMAND_BONUS;
  else points = Math.floor(points / 2);
  if (goldenUsed) points *= GOLDEN_MULTIPLIER;
  state.score += points;
  state.forged.push({ word, points, met, golden: goldenUsed });
  if (met) {
    state.message = `Demand met! +${points} — the forge is pleased.`;
    state.messageKind = 'good';
  } else {
    state.lives -= 1;
    state.message = `The forge wanted: ${state.demand.text.toLowerCase()}. +${points}, but a life is lost.`;
    state.messageKind = 'bad';
  }
  if (state.lives <= 0 || state.round >= TOTAL_ROUNDS) {
    state.over = true;
    return { ok: true, points, met, gameOver: true };
  }
  state.round += 1;
  newRound(state);
  return { ok: true, points, met, gameOver: false };
}

/** Redraw the rack for a price; the demand is re-picked for the new rack. */
export function mulligan(state) {
  if (state.over) return false;
  state.score = Math.max(0, state.score - MULLIGAN_COST);
  newRound(state);
  state.message = `New letters from the bag (−${MULLIGAN_COST}).`;
  state.messageKind = '';
  return true;
}

export function currentWord(state) {
  return state.word.join('');
}
