import test from 'node:test';
import assert from 'node:assert/strict';
import {castSticks} from '../chrome/senet-throws.mjs';
import {createTable, startTable, rollTable, continueTable, selectPiece, beginMove,
  finishMove, legalPieces, movePlan} from '../senet-table-core.mjs';
import {chooseMove, distinctMoves, keeperAction, moveFeature} from '../senet-opponent.mjs';

const faces = count => Array.from({length:6}, (_,i) => i < count);
function gameTable() {
  const t = createTable();
  assert(startTable(t, ['Green player','Keeper']));
  return t;
}
function position(blue, green, roll) {
  const t = gameTable();
  Object.assign(t.game, {turn:1, opening:[1,6]});
  for (const piece of t.game.pieces) {
    const pos = (piece.owner ? blue : green)[+piece.id.at(-1)];
    piece.pos = pos ?? 31;
    piece.done = pos === undefined;
  }
  t.phase = 'throw';
  rollTable(t, faces(roll));
  return t;
}
function commit(t, id) {
  assert(selectPiece(t, id));
  assert(beginMove(t));
  assert(finishMove(t));
}
test('the keeper handles the second opening throw, ties, zero, impossible exits and a bonus', () => {
  const t = gameTable();
  for (const n of [3,3,2,5,0]) {
    const human = !t.game.opening.length;
    assert.equal(keeperAction(t), human ? null : 'throw');
    rollTable(t, faces(n));
    assert.equal(keeperAction(t), 'continue');
    continueTable(t);
  }
  assert.equal(keeperAction(t), null);
  const stuck = position([28,29], [0], 4);
  assert.equal(chooseMove(stuck.game), null);
  assert.equal(keeperAction(stuck), 'continue');
  continueTable(stuck);
  assert.equal(keeperAction(stuck), null);
  const extra = position([22], [0], 4);
  assert.equal(keeperAction(extra), 'choose');
  assert(selectPiece(extra, chooseMove(extra.game)));
  assert.equal(keeperAction(extra), 'move');
  assert(beginMove(extra));
  assert.equal(keeperAction(extra), null);
  finishMove(extra);
  continueTable(extra);
  assert.equal(keeperAction(extra), 'throw');
  rollTable(extra, faces(5));
  commit(extra, chooseMove(extra.game));
  assert.equal(extra.game.winner, 1);
  assert.equal(keeperAction(extra), null);
  assert(startTable(extra, extra.names));
  assert.equal(extra.throws, 0);
  assert.equal(keeperAction(extra), null);
});
test('the keeper respects pairs, blockades and occupied Rebirth, and only counts entry once', () => {
  for (const [green, roll] of [[[8,9],3], [[8,9,10],6]]) {
    const t = position([5,0,0,0], green, roll);
    assert.equal(distinctMoves(t.game).length, 1);
    assert.equal(chooseMove(t.game), '1-1');
  }
  const water = position([24], [15,14], 3);
  commit(water, chooseMove(water.game));
  assert.equal(water.game.pieces[5].pos, 13);
  const capture = position([15,0], [19], 4);
  const id = chooseMove(capture.game, 'expert', () => .5);
  assert.equal(id,'1-0');
  commit(capture,id);
  assert.equal(capture.game.pieces[0].pos,0);
  for (const pos of [28,29]) {
    const t = position([pos], [0], 31 - pos);
    commit(t, chooseMove(t.game));
    assert.equal(t.game.winner,1);
  }
});
test('different legal plans are possible without changing any pieces or the throw', () => {
  const {game} = position([5,9,13,0,0], [20], 3);
  const before = structuredClone(game);
  const choices = new Set(Array.from({length:100}, (_,i) => chooseMove(game, 'standard', () => i / 100)));
  assert.equal(choices.size,4);
  assert.deepEqual(game,before);
  assert.equal(moveFeature(game, movePlan(game, '1-0')), 'Protected');
  const wall = position([5,9,10], [20], 3);
  assert.equal(moveFeature(wall.game, movePlan(wall.game, '1-0')), 'Blockade');
  const danger = position([24,23], [4], 3);
  assert.equal(chooseMove(danger.game,'expert', () => .5), '1-1');
});
function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2**32);
}
// Green takes an available capture, bonus or exit, avoids Water and varies
// the rest. Independent random streams keep strategy separate from throwing.
function simulate(level, weighted, seed) {
  const t = gameTable(), dice = random(seed*99391), keeper = random(seed*98753), green = random(seed*28739);
  const g = t.game;
  while (g.winner === null && t.throws < 1000) {
    const actor = g.opening.length < 2 ? g.opening.length : g.turn;
    assert.equal(keeperAction(t), actor ? 'throw' : null);
    const bits = weighted ? castSticks(limit => Math.floor(dice()*limit)) : Array.from({length:6}, () => dice()<.5);
    assert(rollTable(t,bits));
    if (t.phase === 'choose') {
      let id;
      if (actor) id = chooseMove(g,level,keeper);
      else {
        let best = -Infinity;
        for (const piece of distinctMoves(g)) {
          const n = piece.pos + g.roll;
          const score = (n === 27 ? -40 : n === 26 ? 14 : n > 30 ? 15 : 0) +
            (g.pieces.some(p => p.owner && !p.done && p.pos === n) ? 18 : 0) + green()*8;
          if (score > best) { best = score; id = piece.id; }
        }
      }
      assert(legalPieces(g).some(p => p.id === id));
      commit(t,id);
    }
    if (t.phase === 'review') assert(continueTable(t));
  }
  assert.equal(t.phase,'finished');
  assert.equal(keeperAction(t),null);
  assert.equal(g.pieces.filter(p => p.owner === g.winner && p.done).length,5);
  return g.winner;
}
for (const weighted of [true,false]) {
  test('both sides win complete matches at each level with ' + (weighted ? 'weighted' : 'independent') + ' throws', () => {
    const games = Number(process.env.SENET_MATCHES || 60);
    const wins = ['friendly','standard','expert'].map(level => {
      let count = 0;
      for (let i=1; i<=games; i++) if (simulate(level,weighted,i) === 0) count++;
      assert(count > 0 && count < games);
      return count;
    });
    console.log({gamesPerLevel:games, weighted, greenWins:wins});
    assert(wins[0] > wins[1] && wins[1] > wins[2]);
  });
}
