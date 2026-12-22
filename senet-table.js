import {getLayout} from './senet-layouts.mjs?v=uniform-5';
import {createSenetAudio} from './senet-audio.mjs?v=fx5';
import {pixelTitle, PHASE_TITLES} from './senet-pixel-title.mjs';
import {createTable, startTable, named, turnName, rollTable, selectPiece, clearSelection,
  beginMove, finishMove, continueTable, legalPieces, movePlan} from './senet-table-core.mjs?v=guides-1';
import {chooseMove, distinctMoves, keeperAction, moveFeature} from './senet-opponent.mjs?v=keeper-1';
import {createTableView} from './senet-table-view.js?v=keeper-1-restore-retry1';

const options = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const form = $('player-form'), setup = $('player-dialog'), rules = $('rules-dialog');
const levels = {
  friendly: 'A relaxed race. The keeper misses some chances to capture and defend.',
  standard: 'The keeper mixes attacks with safe moves and leaves openings.',
  expert: 'The keeper protects pairs, builds blockades and hunts exposed pieces.'
};
let mode = options.get('players') === '2' ? 'pair' : 'keeper';
let level = 'standard', table = createTable(), view = null, busy = false, timer;
let lastThrow = '', result = '';
const match = () => mode === 'keeper';
const quick = () => match() && $('quick-play').checked;
const action = () => match() ? keeperAction(table) : null;
const effects = createSenetAudio(document.querySelector('.table-header'));
const layout = getLayout(options.get('layout'));
$('layout-name').textContent = layout.id === 'tut-345' ? 'Tutankhamun · Carter 345' : layout.name;
$('layout-note').textContent = layout.id === 'tut-345' ? 'Original teaching surface after Carter’s drawing · reconstructed classroom rules' : 'Comparison layout · same reconstructed classroom rules';
let castSticks = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => v < 128);

function button(label, onclick, primary = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  if (primary) b.className = 'primary';
  b.onclick = onclick;
  return b;
}
const ownerName = n => table.names[n] + (n ? ' (Blue)' : ' (Green)');
const pieceName = p => 'Piece ' + (Number(p.id.split('-')[1]) + 1) + ' · ' + (p.pos || 'waiting');
function describe(plan) {
  const from = plan.from || 'Waiting';
  if (plan.home) return from + ' → home';
  if (plan.landing === 27) return from + ' → 27 → ' + (plan.to || 'waiting') + ' · Water';
  const feature = moveFeature(table.game, plan);
  return from + ' → ' + plan.to + (feature ? ' · ' + feature : '') +
    (plan.captures.length && feature !== 'Capture' ? ' · Capture' : '');
}

function showChoices(legal) {
  const {game, selected} = table;
  const choices = match() ? distinctMoves(game) : legal;
  if (!match() || choices.length > 1) {
    for (const piece of choices) {
      const plan = movePlan(game, piece.id);
      const label = (piece.pos || 'Enter') + ' → ' + (plan.home ? 'Home' : plan.landing);
      const b = button(match() ? label : pieceName(piece), () => choose(piece.id));
      const feature = moveFeature(game, plan);
      if (match() && feature && !plan.home) {
        const note = document.createElement('small');
        note.textContent = feature;
        b.append(note);
      }
      b.title = describe(plan);
      b.setAttribute('aria-pressed', String(match() ? table.plan?.from === piece.pos : piece.id === selected));
      $('piece-choices').append(b);
    }
  }
  if (selected) {
    $('step-actions').append(button('Move this piece', () => move(), true));
    if (!match() || choices.length > 1) {
      $('step-actions').append(button('Choose another', () => {
        clearSelection(table);
        effects.cue('select');
        draw();
      }));
    }
  }
}

function nameAndScore(id, name, count) {
  const tag = document.createElement('bdi'), score = document.createElement('strong');
  tag.title = tag.textContent = name;
  score.className = 'score';
  score.textContent = '· ' + count + '/5';
  const label = document.createElement('small');
  label.textContent = ' home';
  score.append(label);
  const node = $(id);
  node.setAttribute('aria-label', name + ' · ' + count + '/5 home');
  node.replaceChildren(tag, ' ', score);
}

// Scroll only the instructions. A change of turn must never move the board.
function revealTurnAction(focus = true) {
  const guide = $('table-guide');
  const button = $('step-actions').querySelector('.primary') ||
    $('table-top').querySelector('#table-top-actions button, #piece-choices button');
  if (!button) return;
  if (focus && document.activeElement === document.body) button.focus({preventScroll:true});
  const pane = guide.getBoundingClientRect(), target = button.getBoundingClientRect();
  const bottom = target.bottom - pane.top + guide.scrollTop;
  guide.scrollTop = Math.max(0, bottom + 7 - guide.clientHeight);
}

function draw() {
  const {game, phase, plan, solo, names, throws} = table;
  const auto = action(), keeper = auto && auto !== 'continue';
  const canThrow = ['opening','throw'].includes(phase);
  const legal = !keeper && ['choose','confirm'].includes(phase) ? legalPieces(game) : [];
  const home = n => game.pieces.filter(p => p.owner === n && p.done).length;
  const owner = game.winner ?? (game.opening.length < 2 ? game.opening.length : game.turn);
  $('quick-option').hidden = !match() || phase === 'names' || phase === 'finished';
  $('quick-play').disabled = busy || phase === 'confirm';
  nameAndScore('green-name', names[0] || 'Green', home(0));
  if (solo) {
    $('blue-name').removeAttribute('aria-label');
    $('blue-name').textContent = throws + (throws === 1 ? ' throw' : ' throws');
  } else nameAndScore('blue-name', names[1] || (match() ? 'Keeper' : 'Blue'), home(1));
  $('blue-name').className = solo ? '' : 'blue';
  $('table-current-player').className = owner ? 'blue' : 'green';
  $('table-current-player').textContent = phase === 'names' ? 'Five pieces each' :
    phase === 'finished' ? (solo ? 'Practice complete' : match() && !owner ? 'You win!' : ownerName(owner) + ' wins!') :
    solo ? names[0] : match() ? (owner ? 'Keeper · Blue' : 'Your turn · Green') :
    (phase === 'review' ? 'Up next · ' : 'Playing · ') + turnName(table);
  $('step-count').textContent = 'STEP ' + table.step;
  $('throw-result').textContent = lastThrow;
  if (match() && phase === 'throw' && game.turn === 0 && table.throws > 2) {
    const left = game.pieces.filter(p => p.owner === 0 && !p.done);
    if (left.every(p => p.pos === 28 || p.pos === 29)) {
      $('throw-result').textContent = left.map(p => 'Square ' + p.pos + ' needs a ' + (31 - p.pos) + '.').join(' ');
    }
  }
  for (const id of ['table-top-actions','piece-choices','step-actions']) $(id).replaceChildren();
  let banner = PHASE_TITLES[phase], hint = '';
  if (phase === 'names') {
    hint = 'Choose who will play.';
    $('step-actions').append(button('Set up game', showNames, true));
  } else if (keeper) {
    banner = "KEEPER'S TURN";
    hint = plan ? 'Blue moves ' + describe(plan) : phase === 'choose' ? 'The keeper is choosing a piece.' : result || 'The keeper will throw automatically.';
  } else if (canThrow) {
    hint = match() ? result || 'Throw to see who starts. The higher score goes first.' :
      turnName(table) + ', tap the sticks or use the button. Each red face is one step.';
    $('table-top-actions').append(button('Throw six sticks', () => roll(), true));
  } else if (legal.length) {
    hint = quick() && !plan ? 'Tap a gold ring or a move below to play it immediately.' :
      plan ? describe(plan) + '. Tap the glowing destination or confirm below.' :
      (match() ? 'Choose a move below or tap a gold ring.' : turnName(table) + ', choose a gold-ringed piece.');
    showChoices(legal);
  } else if (phase === 'review') {
    if (game.message.startsWith('Opening tie')) banner = "IT'S A TIE!";
    else if (match()) banner = 'NEXT TURN';
    hint = match() ? result : named(table, game.message);
    if (!match()) $('step-actions').append(button('Continue · ' + turnName(table), advance, true));
  } else if (phase === 'finished') {
    if (match() && owner) banner = 'KEEPER WINS';
    hint = solo ? 'Five home in ' + throws + ' throws! Can you use fewer?' :
      match() ? (owner ? 'The keeper got all five home first. Try keeping two pieces side by side for protection.' :
        'You brought all five home first!') + ' Final score ' + home(0) + '–' + home(1) + ' · ' + level + '.' :
        'All five pieces are home. Play again or change players.';
    $('step-actions').append(button('Play again', () => restart(mode, level, names), true),
      button(match() ? 'Change difficulty' : 'Change players', showNames));
  }
  pixelTitle($('table-banner'), banner);
  $('step-title').textContent = banner;
  $('step-hint').textContent = hint;
  for (const el of $('table-top').querySelectorAll('button')) el.disabled = busy || !view;
  $('table-new').disabled = busy || !view;
  view?.sync(game, legal, !busy && !auto && canThrow);
  if (plan) view?.preview(plan);
  if (!busy && view && !auto && !setup.open && !rules.open) revealTurnAction();
  schedule();
}

new ResizeObserver(() => {
  if (!busy && view && !action() && !paused()) revealTurnAction(false);
}).observe($('table-guide'));

let graphicsPaused=false, leaving=false;
function onGraphicsPause(waiting) {
  graphicsPaused=waiting;
  const notice=$('table-loading');
  if (waiting) {
    notice.textContent='Restoring 3D graphics. Your turn is paused. You can still return outside.';
  } else if (!view) notice.textContent='Setting out the Senet box…';
  notice.hidden=!waiting&&!!view;
  $('table-top').inert=waiting;
  $('table-new').inert=waiting;
  schedule();
}
// A decision waits for the visible board, including after a graphics reset.
function paused() {
  return leaving || graphicsPaused || document.hidden || setup.open || rules.open || window.frameElement?.closest('dialog:not([open])');
}
function schedule() {
  clearTimeout(timer);
  view?.syncPause();
  const next = action();
  if (!next || !view || busy || paused()) return;
  const delays = quick() ? {continue:160, throw:150, choose:80, move:220} :
    {continue:450, throw:300, choose:160, move:420};
  const delay = delays[next];
  timer = setTimeout(() => {
    if (paused() || busy || action() !== next) return;
    if (next === 'continue') advance();
    if (next === 'throw') roll(true);
    if (next === 'choose') choose(chooseMove(table.game, level), true);
    if (next === 'move') move(true);
  }, delay);
}
function advance() {
  if (paused() || busy) return;
  if (!continueTable(table)) return;
  view.clearCount();
  if (!match()) effects.cue('select');
  draw();
}
function choose(id, computer = false) {
  if (busy || paused() || action() !== (computer ? 'choose' : null) || !selectPiece(table, id)) return;
  if (!computer && quick()) return move();
  if (!computer) effects.cue('select');
  draw();
}
async function roll(computer = false) {
  if (busy || !view || paused() || action() !== (computer ? 'throw' : null) || !['opening','throw'].includes(table.phase)) return;
  const opening = table.phase === 'opening', name = turnName(table), bits = castSticks();
  busy = true;
  draw();
  effects.cue('toss');
  $('step-hint').textContent = computer ? 'The keeper throws the sticks.' : 'Count the red faces.';
  await view.toss(bits, {opening, keeper:computer});
  effects.cue('land');
  rollTable(table, bits);
  const {game} = table, count = bits.filter(Boolean).length;
  lastThrow = name + ' threw ' + count + '.';
  if (opening) {
    result = game.opening.length === 0 ? 'A tie at ' + count + ' each. Throw again.' :
      game.opening.length === 1 ? 'Your opening throw was ' + count + '.' :
      'Green ' + game.opening[0] + ' · Blue ' + game.opening[1] + '. ' + (game.turn ? 'The keeper starts.' : 'You start!');
  } else if (game.roll === null) {
    effects.cue('pass');
    result = (computer ? 'Blue' : 'Green') + ' threw ' + count + ' and had no legal move.';
  } else if (match() && !computer) {
    const moves = distinctMoves(game);
    if (moves.length === 1) selectPiece(table, moves[0].id);
  }
  busy = false;
  if (quick() && !computer && table.phase === 'confirm' && !paused()) return move();
  draw();
}
async function move(computer = false) {
  if (busy || !view || paused() || action() !== (computer ? 'move' : null) || !table.plan) return;
  result = (computer ? 'Blue moved ' : 'Green moved ') + describe(table.plan) + '.';
  const plan = beginMove(table);
  if (!plan) return;
  busy = true;
  // The engine has committed the move. Keep the old meshes until travel ends.
  pixelTitle($('table-banner'), computer ? 'BLUE MOVES' : 'FOLLOW THE PIECE');
  $('step-hint').textContent = result;
  if (match()) {
    $('table-top-actions').replaceChildren();
    $('piece-choices').replaceChildren();
    $('step-actions').replaceChildren();
  }
  for (const el of $('table-top').querySelectorAll('button')) el.disabled = true;
  $('quick-play').disabled = true;
  $('table-new').disabled = true;
  await view.animate(plan);
  finishMove(table);
  if (match() && table.phase === 'finished') view.clearCount();
  if (table.game.winner !== null) effects.cue('win');
  else if (plan.landing === 26) effects.cue('bonus');
  busy = false;
  draw();
}

function updateForm() {
  const choice = form.elements.mode.value;
  $('level-options').hidden = $('level-note').hidden = choice !== 'keeper';
  $('level-note').textContent = levels[form.elements.level.value];
  $('mode-note').textContent = {
    keeper:'You play Green. Beat the blue keeper by getting all five pieces past square 30 first.',
    pair:'Take turns on this screen. The first to bring all five pieces home wins.',
    practice:'Bring all five green pieces home in as few throws as you can.'
  }[choice];
  $('green-label').textContent = choice === 'pair' ? 'Green player’s name' : 'Your name (optional)';
  $('player-green').placeholder = choice === 'pair' ? 'First player' : 'You';
  $('player-green').required = choice === 'pair';
  $('player-blue').closest('label').hidden = $('player-blue').disabled = choice !== 'pair';
  $('names-error').textContent = '';
  form.querySelector('button.primary').textContent = choice === 'keeper' ? 'Play the keeper' : 'Set out the pieces';
}
function showNames() {
  if (busy) return;
  clearTimeout(timer);
  $('names-cancel').hidden = table.phase === 'names';
  form.elements.mode.value = mode;
  form.elements.level.value = level;
  $('player-green').value = mode !== 'pair' && table.names[0] === 'You' ? '' : table.names[0];
  $('player-blue').value = mode === 'pair' ? table.names[1] : '';
  updateForm();
  setup.showModal();
}
const ruleItems = [...rules.querySelectorAll('ol li')];
const original = ruleItems.map(li => li.textContent);
function restart(choice, difficulty, names) {
  const fresh = createTable(choice === 'practice');
  if (!startTable(fresh, names)) {
    $('names-error').textContent = 'Please enter a name for both colours.';
    return;
  }
  mode = choice;
  level = difficulty;
  table = fresh;
  result = lastThrow = '';
  ruleItems.forEach((li,i) => li.textContent = original[i]);
  if (match()) ruleItems[1].textContent = 'Throw, choose a gold-ringed piece, then confirm its move. With Quick play on, moves take one tap and the only legal move plays automatically.';
  $('mode-rules').textContent = match() ?
    'You play Green. The blue keeper takes its own turns. Both sides have the same throw odds. Difficulty changes how the keeper chooses among legal moves. Moves from the waiting area share one Enter button.' : '';
  if (table.solo) {
    ruleItems[0].textContent = 'Each red face gives you one step. Every throw counts, even if no pieces can move.';
    ruleItems[2].textContent = 'Take all five green pieces past square 30 in as few throws as possible. You cannot land on your own pieces.';
    ruleItems[3].textContent = 'Square 27 sends a piece back to Rebirth. From 28 you need a three. From 29 you need a two.';
  }
  view?.clearCount();
  effects.cue('select');
  setup.close();
  $('table-guide').scrollTop = 0;
  draw();
}
$('quick-play').onchange = draw;
form.onchange = updateForm;
form.onsubmit = e => {
  e.preventDefault();
  const choice = form.elements.mode.value;
  const names = [$('player-green').value.trim() || (choice === 'pair' ? '' : 'You')];
  if (choice !== 'practice') names.push(choice === 'keeper' ? 'Keeper' : $('player-blue').value);
  restart(choice, form.elements.level.value, names);
};
$('names-cancel').onclick = () => setup.close();
$('table-new').onclick = showNames;
$('table-rules').onclick = () => { rules.showModal(); schedule(); };
$('rules-close').onclick = () => rules.close();
setup.onclose = rules.onclose = schedule;
document.addEventListener('visibilitychange', schedule);
const parentDialog = window.frameElement?.closest('dialog');
// The tomb already provides a persistent exit, even while the table loads.
if (parentDialog?.querySelector('#senet-game-close')) {
  const exit = $('table-return');
  exit.hidden = true;
  $('table-rules').textContent = 'Rules & credits';
  exit.before($('table-rules'));
}
// The parent dialog survives a switch of seats. Release its reference to
// this board on navigation, but keep the same game when only closed.
const watchParent = new MutationObserver(schedule);
function observeTable() {
  if (parentDialog) watchParent.observe(parentDialog, {attributes:true, attributeFilter:['open']});
}
observeTable();
window.addEventListener('pagehide', () => {
  leaving = true;
  watchParent.disconnect();
  clearTimeout(timer);
  view?.syncPause();
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  leaving = false;
  observeTable();
  schedule();
});
$('table-return').onclick = () => {
  if (window.parent !== window) window.parent.postMessage({type:'field-lab-senet-close'}, location.origin);
  else location.href = 'tomb.html';
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) $('table-return').click();
});

draw();
// The host checks this marker on load, including when a missing module
// prevents the table script from running at all.
const boardRoot = document.documentElement;
boardRoot.dataset.senetState = 'loading';
try {
  if (options.get('throws') === 'weighted') {
    const weighted = await import('./chrome/senet-throws.mjs?v=1');
    castSticks = weighted.castSticks;
    const odds = document.createElement('p');
    odds.id = 'throw-odds';
    odds.textContent = 'The game picks a score and randomly assigns the red faces on every throw. ' +
      weighted.chances.map((chance,score) => score + ' (' + chance + '%)').join(' · ');
    rules.querySelector('ol').after(odds);
  }
  view = await createTableView($('table-view'), {
    onPiece:id => choose(id), onDestination:() => move(), onThrow:() => roll(),
    onCue:effects.cue, layoutId:layout.id, quick:match, paused, onGraphicsPause,
    limited:window.frameElement?.dataset.graphics === 'low'
  });
  $('table-loading').hidden = !graphicsPaused;
  // Ask for names only when the board can use them.
  showNames();
  draw();
  boardRoot.dataset.senetState = 'ready';
} catch (error) {
  boardRoot.dataset.senetState = 'failed';
  const notice = $('table-loading');
  notice.hidden = false;
  notice.replaceChildren('The table couldn’t load. ', button('Try again', () => location.reload(), true));
  window.frameElement?.dispatchEvent(new Event('senet-failed'));
  console.error(error);
}
