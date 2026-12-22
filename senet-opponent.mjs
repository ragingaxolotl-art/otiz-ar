import {legalPieces} from './egypt-games-engine.mjs';

// The keeper sees only the current position and the throw already on the table.
// Every piece in the waiting area represents the same move.
export function distinctMoves(game) {
  const seen = new Set();
  return legalPieces(game).filter(piece => {
    if (seen.has(piece.pos)) return false;
    seen.add(piece.pos);
    return true;
  });
}

const levels = {
  friendly: {noise: 8, capture: .30, defence: .2},
  standard: {noise: 4, capture: .62, defence: .5},
  expert:   {noise: 1, capture: 1, defence: 1}
};

function support(board, square, owner) {
  const friendly = n => board[n] === owner;
  const left = friendly(square - 1), right = friendly(square + 1);
  if ((left && right) || (left && friendly(square - 2)) || (right && friendly(square + 2))) return 2;
  return left || right ? 1 : 0;
}

// Value protection, including what the move leaves behind. A lone piece
// within one throw of an enemy is costlier to expose near the finish.
function safety(board, owner, enemyWaiting) {
  let value = 0;
  for (let pos = 1; pos <= 30; pos++) {
    if (board[pos] !== owner) continue;
    const guard = support(board, pos, owner);
    if (guard) {
      value += guard === 2 ? 2 : 1.2;
      continue;
    }
    for (let n = Math.max(0, pos - 6); n < pos; n++) {
      if (n === 0 ? enemyWaiting : board[n] === 1 - owner && n < 28) {
        value -= (1 + pos * .19) * (Math.abs(pos - n - 3) <= 1 ? 1 : .6);
      }
    }
  }
  return value;
}

export function chooseMove(game, level = 'standard', random = Math.random) {
  const moves = distinctMoves(game);
  if (moves.length < 2) return moves[0]?.id ?? null;
  const {noise, capture, defence} = levels[level];
  const board = Array(31);
  let waiting = false;
  for (const piece of game.pieces) {
    if (piece.done) continue;
    if (piece.pos) board[piece.pos] = piece.owner;
    else if (piece.owner !== game.turn) waiting = true;
  }
  const scores = moves.map(({pos, owner}) => {
    const to = pos + game.roll;
    const hit = board[to] === 1 - owner;
    const after = board.slice();
    after[pos] = undefined;
    if (to <= 30 && to !== 27) after[to] = owner;
    let score = pos * .09;
    if (hit) score += capture * (3 + to * .65);
    if (to > 30) score += pos === 28 || pos === 29 ? 9 : 5;
    if (to === 26) score += 7;
    if (to === 27) score -= 14;
    if (to === 28 || to === 29) score -= 1.5;
    return score + defence * safety(after, owner, waiting || hit);
  });
  // A weighted draw favours strong moves without replaying a fixed script.
  const best = Math.max(...scores);
  const weights = scores.map(s => Math.exp((s - best) / noise));
  let ticket = random() * weights.reduce((a,b) => a + b);
  for (const [i, weight] of weights.entries()) {
    ticket -= weight;
    if (ticket < 0) return moves[i].id;
  }
  return moves.at(-1).id;
}

// Review is automatic on both sides of a keeper match, including ties,
// passes and bonus turns. Never schedule another move after a win.
export function keeperAction({phase, game}) {
  if (game.winner !== null) return null;
  if (phase === 'review') return 'continue';
  if (phase === 'opening') return game.opening.length === 1 ? 'throw' : null;
  if (game.turn !== 1) return null;
  return {throw:'throw', choose:'choose', confirm:'move'}[phase] ?? null;
}

export function moveFeature(game, plan) {
  if (plan.home) return 'Home';
  if (plan.landing === 27) return 'Water';
  if (plan.landing === 26) return 'Extra turn';
  if (plan.captures.length) return 'Capture';
  if (plan.to === 28) return 'Needs 3';
  if (plan.to === 29) return 'Needs 2';
  const board = Array(31);
  for (const p of game.pieces) {
    if (!p.done && p.pos && p.id !== plan.id) board[p.pos] = p.owner;
  }
  return ['', 'Protected', 'Blockade'][support(board, plan.to, game.turn)];
}
