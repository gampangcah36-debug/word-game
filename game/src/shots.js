// Word Forge — screenshot scenes. Each shot builds a real game state with a
// fixed seed (never a posed picture): the title, a round in progress with a
// word half-forged, and the end of a game. The same seed always gives the
// same frame.

import { addLetter, createGame, formableWords, mulligan, submitWord } from './world.js';

/** Forge the first formable word on the rack (prefer one meeting the demand). */
function forgeOne(game) {
  const options = formableWords(game.rack);
  if (options.length === 0) return false;
  const demand = game.demand;
  const met = options.filter((w) => {
    if (demand.type === 'contains') return w.includes(demand.letter);
    if (demand.type === 'starts') return w.startsWith(demand.letter);
    if (demand.type === 'ends') return w.endsWith(demand.letter);
    if (demand.type === 'length') return w.length >= demand.min;
    return /(.)\1/.test(w);
  });
  const word = (met[0] || options[0]).toUpperCase();
  game.word = [];
  game.used = new Array(game.rack.length).fill(false);
  for (const letter of word) addLetter(game, letter);
  const result = submitWord(game);
  return result.ok;
}

/** Build the state for `shot` ('start' | 'play' | 'end'). */
export function setupShot(shot, seed) {
  const game = createGame(seed);
  if (shot === 'start') {
    return { game, scene: 'title', best: 480 };
  }
  if (shot === 'play') {
    // Forge one real word, then build the next round's word part-way so the
    // frame shows a live round: demand banner, half-built word, score.
    forgeOne(game);
    const options = formableWords(game.rack);
    const word = (options[0] || 'CAT').toUpperCase();
    addLetter(game, word[0]);
    if (word.length > 1) addLetter(game, word[1]);
    // Set the message last: typing a letter clears it.
    game.message = 'Demand met! The forge is pleased.';
    game.messageKind = 'good';
    return { game, scene: 'play', best: 480 };
  }
  // end: play the game out with real submissions until it is over.
  let guard = 0;
  while (!game.over && guard++ < 60) {
    if (!forgeOne(game)) mulligan(game);
  }
  game.message = '';
  return { game, scene: 'over', best: Math.max(480, game.score) };
}
