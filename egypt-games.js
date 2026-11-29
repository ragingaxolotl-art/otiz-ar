import {createSenetAudio} from './senet-audio.mjs';
import {createGame, throwSticks, legalPieces, movePiece, player, square} from './egypt-games-engine.mjs';
import {createSenetView} from './egypt-games-3d.js';
const root = document.getElementById('egypt-games');
if (root) {
  const returnButton=document.querySelector('[data-return-tomb]');
  if(returnButton&&window.parent!==window){document.body.classList.add('embedded-game');returnButton.hidden=false;returnButton.onclick=()=>window.parent.postMessage({type:'field-lab-senet-close'},location.origin);}
  const effects=createSenetAudio(root.querySelector('.game-controls'));
  let game = createGame();
  let threeView, throwing=false;
  const board = root.querySelector('[data-board]');
  const status = root.querySelector('[data-game-status]');
  const tray = root.querySelector('[data-tray]');
  const rollButton = root.querySelector('[data-throw]');
  const select = root.querySelector('select');
  const names = {15:'Rebirth', 26:'Beauty', 27:'Water', 28:'Three', 29:'Two', 30:'One'};
  // Equal distances along the spiral keep the inner segments from overlapping.
  const samples=[];let length=0;
  for(let i=0;i<=1000;i++) {
    const t=i/1000,a=t*Math.PI*4.5,r=43*(1-t)+4,x=50+Math.cos(a)*r,y=50+Math.sin(a)*r;
    if(i)length+=Math.hypot(x-samples[i-1].x,y-samples[i-1].y);
    samples.push({x,y,length});
  }
  const spiral=Array.from({length:36},(_,i)=>samples.find(p=>p.length>=length*i/35)||samples.at(-1));
  function pieceButton(piece, legal) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = `game-piece team-${piece.owner}${piece.lion ? ' lion' : ''}`;
    button.textContent = piece.lion ? 'L' : String(Number(piece.id.split('-')[1]) + 1);
    button.setAttribute('aria-label', `${player(piece.owner)} ${piece.lion ? 'lion' : 'piece ' + button.textContent}${game.kind === 'mehen' && piece.pos >= 36 ? ', returning' : ''}${legal ? ', move' : ''}`);
    button.disabled = !legal;
    button.onclick = () => { performMove(piece.id); render(); rollButton.focus({preventScroll:true}); };
    return button;
  }
  function render() {
    const legal = legalPieces(game);
    status.textContent = game.message;
    rollButton.disabled = throwing || game.roll !== null || game.winner !== null;
    root.querySelector('[data-new-game]').disabled=throwing; select.disabled=throwing;
    renderGuide(legal);
    board.replaceChildren(); tray.replaceChildren();
    board.className = `ancient-board ${game.kind}-board`;
    if(game.kind==='mehen') {
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');svg.classList.add('snake-path');
      const line=document.createElementNS(svg.namespaceURI,'polyline');
      line.setAttribute('points',samples.map(p=>`${p.x},${p.y}`).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#9c8c65');line.setAttribute('stroke-width','3');
      svg.append(line);board.append(svg);
    }
    const sequence = game.kind === 'senet' ? [...Array(10)].map((_,i)=>i+1).concat([...Array(10)].map((_,i)=>20-i), [...Array(10)].map((_,i)=>21+i)) : [...Array(36)].map((_,i)=>i+1);
    for (const n of sequence) {
      const cell = document.createElement('div'); cell.className = 'game-cell';
      if (game.kind === 'mehen') {
        cell.style.left=`${spiral[n-1].x}%`; cell.style.top=`${spiral[n-1].y}%`;
      }
      const label = document.createElement('span');
      label.className = 'cell-label';
      label.textContent = `${n}${game.kind === 'senet' && names[n] ? ' · '+names[n] : game.kind === 'mehen' && n===1 ? ' · Tail' : game.kind === 'mehen' && n===36 ? ' · Head' : ''}`;
      cell.append(label);
      for (const piece of game.pieces.filter(p=>!p.done&&!p.eaten&&p.pos>0&&(game.kind==='senet'?p.pos:square(p))===n)) cell.append(pieceButton(piece, legal.includes(piece)));
      board.append(cell);
    }
    for (const owner of [0,1]) {
      const area = document.createElement('div');
      const label = document.createElement('p');
      const own = game.pieces.filter(p=>p.owner===owner);
      label.textContent = `${player(owner)} · Home: ${own.filter(p=>p.done&&!p.lion).length}/${game.kind==='senet'?5:4}${game.kind==='mehen'?' · Eaten by lion: '+game.scores[owner]:''}`;
      area.append(label);
      for(const piece of own.filter(p=>p.pos===0&&!p.eaten)) area.append(pieceButton(piece,legal.includes(piece)));
      tray.append(area);
    }
    root.querySelector('[data-senet-rules]').hidden = game.kind !== 'senet';
    root.querySelector('[data-mehen-rules]').hidden = game.kind !== 'mehen';
    root.querySelector('[data-three-wrap]').hidden = game.kind !== 'senet';
    root.querySelector('[data-camera]').hidden = game.kind !== 'senet';
    threeView?.sync(game,legal);
  }
  function performMove(id){const piece=game.pieces.find(p=>p.id===id);if(!piece)return;const landing=piece.pos+game.roll,capture=game.kind==='senet'&&game.pieces.some(p=>p.owner!==piece.owner&&!p.done&&p.pos===landing&&landing>15);if(!movePiece(game,id))return;effects.cue('step');if(game.winner!==null)effects.cue('win');else if(game.kind==='senet'){if(landing===27){effects.cue('water');setTimeout(()=>effects.cue('rebirth'),650);}else if(landing===26)effects.cue('bonus');else if(piece.done)effects.cue('home');else if(capture)effects.cue('capture');}}
  function renderGuide(legal) {
    const heading=root.querySelector('[data-guide-title]'),hint=root.querySelector('[data-guide-hint]'),choices=root.querySelector('[data-move-choices]');
    if(!heading)return;
    choices.replaceChildren();
    const name=player(game.turn);
    if(throwing){heading.textContent='Watch the sticks tumble';hint.textContent='Count the red sides when the sticks land. Each red side is one step.';return;}
    if(game.winner!==null){heading.textContent='You finished the game!';hint.textContent=game.message+' Choose New game to play again.';return;}
    if(game.opening.length<2){const next=game.opening.length?'Blue':'Green';heading.textContent=`First, ${next} throws to see who starts`;hint.textContent='Two children can share this screen: one is Green and one is Blue. Press Throw six sticks. The higher opening throw goes first; these throws do not move a piece.';return;}
    if(game.roll===null){heading.textContent=`${name}, it is your turn`;hint.textContent=game.kind==='senet'?'Press Throw six sticks. Then choose one of your gold-ringed pieces. The game counts the squares for you. Get all five pieces home to win.':'Press Throw six sticks. You need a one to put each of your four counters at the tail. Once all four are on the board, travel to the head and back. A returning lion can eat opposing counters.';return;}
    heading.textContent=`${name}, choose one piece to move ${game.roll} ${game.roll===1?'step':'steps'}`;
    hint.textContent=game.kind==='senet'?'Tap a gold-ringed piece on the 3D box, or choose a move below. Only your pieces can move. After your move, read what happened before passing the screen.':'Choose a highlighted counter below. The lion is marked L. Counters turn around at the head; only lions on the return journey can eat.';
    for(const p of legal){
      const b=document.createElement('button');b.type='button';
      let target=game.kind==='senet'?p.pos+game.roll:p.pos===0?1:p.pos<36?Math.min(36,p.pos+game.roll):Math.min(71,p.pos+game.roll);
      let where=game.kind==='senet'?(target>30?'home':target===27?'15 (Water sends you back)':`square ${target}`):`segment ${target<=36?target:72-target}`;
      b.textContent=`${p.lion?'Lion':'Piece '+(Number(p.id.split('-')[1])+1)}: ${where}`;
      b.className=`move-choice team-${p.owner}`;b.onclick=()=>{performMove(p.id);render();rollButton.focus({preventScroll:true});};choices.append(b);
    }
  }
  rollButton.onclick = async () => {
    if(throwing||rollButton.disabled)return;
    const bits=Array.from({length:6},()=>crypto.getRandomValues(new Uint8Array(1))[0]<128);
    const openingThrow=game.opening.length<2;effects.cue('toss');throwing=true;render();
    if(threeView&&game.kind==='senet')await threeView.toss(bits);
    effects.cue('land');throwing=false;
    root.querySelector('[data-sticks]').textContent=bits.filter(Boolean).length+' red sides = '+bits.filter(Boolean).length+' steps';
    root.querySelectorAll('[data-stick-face]').forEach((el,i)=>{el.classList.toggle('red-face',bits[i]);el.setAttribute('aria-label',`Stick ${i+1}: ${bits[i]?'red':'plain'} side`);});
    throwSticks(game,bits);if(!openingThrow&&game.roll===null)effects.cue('pass');render();
    const movable=root.querySelector('.move-choice');
    if(movable) movable.focus({preventScroll:true});
  };
  root.querySelector('[data-new-game]').onclick=()=>{game=createGame(select.value);root.querySelector('[data-sticks]').textContent='Six throwing sticks · count the red sides';root.querySelectorAll('[data-stick-face]').forEach(el=>el.classList.remove('red-face'));render();};
  select.onchange=()=>{root.querySelector('[data-new-game]').click();const accessible=root.querySelector('[data-accessible-board]');if(accessible)accessible.open=game.kind==='mehen';};
  render();
  root.querySelector('[data-camera]').onclick=()=>threeView?.reset();
  createSenetView(root.querySelector('[data-three]'),id=>{performMove(id);render();},root.querySelector('[data-three-status]'),()=>rollButton.click())
    .then(view=>{threeView=view;render();}).catch(()=>{root.querySelector('[data-three-status]').textContent='The 3D view could not load. You can still play using the accessible board below.';root.querySelector('[data-camera]').disabled=true;});
}
