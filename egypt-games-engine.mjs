// Digital classroom adaptations of EES activities. Ambiguities are documented in the UI.
export const MEHEN_HEAD = 36;
export function createGame(kind = 'senet') {
  return {kind, turn: 0, roll: null, winner: null, opening: [], scores: [0, 0],
    pieces: [0, 1].flatMap(owner => Array.from({length: kind === 'senet' ? 5 : 4}, (_, i) =>
      ({owner, id: `${owner}-${i}`, pos: 0, done: false, eaten: false, lion: false}))),
    message: 'Throw for Green, then Blue, to choose who starts.'};
}
export function throwSticks(game, sticks) {
  if (game.winner !== null || game.roll !== null) return;
  const value = sticks.filter(Boolean).length;
  if (game.opening.length < 2) {
    game.opening.push(value);
    if (game.opening.length === 1) game.message = `Green threw ${value}. Throw for Blue.`;
    else if (game.opening[0] === value) {
      game.opening = []; game.message = 'Opening tie. Throw for Green again.';
    } else {
      game.turn = game.opening[0] > value ? 0 : 1;
      game.message = `Green threw ${game.opening[0]}, Blue threw ${value}. ${player(game.turn)} starts. Throw the sticks.`;
    }
    return;
  }
  game.roll = value;
  if (!legalPieces(game).length) {
    game.message = `${player(game.turn)} threw ${value}; ${value===0?'no red sides means no steps':game.kind==='mehen'?'you need a one to enter a counter':'none of your pieces can use that throw'}. `;
    nextTurn(game); return;
  }
  game.message = `${player(game.turn)} threw ${value}. Choose a highlighted piece.`;
}
export function player(owner) { return owner ? 'Blue' : 'Green'; }
export function square(piece) {
  return piece.pos <= MEHEN_HEAD ? piece.pos : 2 * MEHEN_HEAD - piece.pos;
}
export function legalPieces(game) {
  if (game.roll === null || game.roll === 0 || game.winner !== null) return [];
  const own = game.pieces.filter(p => p.owner === game.turn && !p.done && !p.eaten);
  if (game.kind === 'senet') return own.filter(p => {
    if ((p.pos === 28 && game.roll !== 3) || (p.pos === 29 && game.roll !== 2)) return false;
    const landing = p.pos + game.roll;
    const occupied = n => game.pieces.find(q => !q.done && q.pos === n && n > 0);
    const enemyAt = n => occupied(n)?.owner === 1 - p.owner;
    for (let n = p.pos + 1; n <= Math.min(30, landing); n++) {
      if (enemyAt(n) && enemyAt(n + 1) && enemyAt(n + 2)) return false;
    }
    if (landing > 30) return true;
    const target = occupied(landing);
    if (target?.owner === p.owner) return false;
    return !target || !(enemyAt(landing - 1) || enemyAt(landing + 1));
  });
  const waiting = own.filter(p => !p.lion && p.pos === 0);
  return waiting.length ? (game.roll === 1 ? waiting : []) : own;
}
function nextTurn(game, again = false) {
  if (!again) game.turn = 1 - game.turn;
  game.roll = null;
  game.message += `${player(game.turn)}${again ? ' has another turn' : ' to play'}. Throw the sticks.`;
}
export function movePiece(game, id) {
  const piece = legalPieces(game).find(p => p.id === id);
  if (!piece) return false;
  let again = false;
  if (game.kind === 'senet') {
    piece.pos += game.roll;
    if (piece.pos > 30) { piece.done = true; game.message = `${player(piece.owner)} brought a piece home. `; }
    else {
      let captures=0;
      for (const other of game.pieces) {
        if (other.owner !== piece.owner && !other.done && other.pos === piece.pos) {other.pos = 0;captures++;}
      }
      again = piece.pos === 26;
      if (piece.pos === 27) { piece.pos = senetRebirth(game, piece.id); game.message = `Waters of Chaos: return to ${piece.pos || 'the waiting area'}. `; }
      else game.message = `Moved to ${piece.pos}${again ? ', the House of Beauty' : ''}. `;
      if(captures)game.message+='The opposing piece returns off the board to the waiting area and must enter again. ';
      if(piece.pos===28)game.message+='This piece needs a three on a later turn to go home. ';
      if(piece.pos===29)game.message+='This piece needs a two on a later turn to go home. ';
    }
    if (game.pieces.filter(p => p.owner === piece.owner).every(p => p.done)) game.winner = piece.owner;
  } else {
    // Stop at the head before returning; a surplus throw does not skip the turn-around.
    piece.pos = piece.pos === 0 ? 1 : piece.pos < MEHEN_HEAD
      ? Math.min(MEHEN_HEAD, piece.pos + game.roll) : Math.min(2 * MEHEN_HEAD - 1, piece.pos + game.roll);
    game.message = `${player(piece.owner)} moved ${piece.lion ? 'the lion' : 'a counter'} to segment ${square(piece)}. `;
    if (piece.lion && piece.pos > MEHEN_HEAD) {
      for (const other of game.pieces) {
        if (other.owner !== piece.owner && !other.lion && !other.done && !other.eaten && other.pos > 0 && square(other) === square(piece)) {
          other.eaten = true; game.scores[piece.owner]++; game.message += 'The returning lion ate a counter. ';
        }
      }
    }
    if (piece.pos === 2 * MEHEN_HEAD - 1) {
      piece.done = true;
      if (!piece.lion && !game.pieces.some(p => p.owner === piece.owner && p.lion)) {
        game.pieces.push({owner: piece.owner, id: `${piece.owner}-lion`, lion: true, pos: 1, done: false, eaten: false});
        game.message += 'Your lion enters at the tail. ';
      }
    }
    if (game.pieces.every(p => p.done || p.eaten)) game.winner = game.scores[0] === game.scores[1] ? 'tie' : game.scores[0] > game.scores[1] ? 0 : 1;
  }
  if (game.winner !== null) {
    game.roll = null;
    game.message = game.winner === 'tie' ? 'A draw! Both lions ate the same number of counters.' : `${player(game.winner)} wins!`;
  } else nextTurn(game, again);
  return true;
}

// Keep Rebirth returns on a free square; zero denotes the off-board waiting area.
export function senetRebirth(game, id) {
  for (let n = 15; n > 0; n--) {
    if (!game.pieces.some(p => p.id !== id && !p.done && p.pos === n)) return n;
  }
  return 0;
}
