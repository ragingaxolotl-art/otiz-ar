import {getLayout} from './senet-layouts.mjs?v=uniform-5';
import {createSenetAudio} from './senet-audio.mjs';
import {pixelTitle,PHASE_TITLES} from './senet-pixel-title.mjs';
import {createTable,startTable,named,turnName,rollTable,selectPiece,clearSelection,beginMove,finishMove,continueTable,legalPieces,movePlan} from './senet-table-core.mjs?v=guides-1';
import {createTableView} from './senet-table-view.js?v=sidebar-below-2';
const options=new URLSearchParams(location.search);
const $=id=>document.getElementById(id),table=createTable(options.get('players')==='1');
let view=null,busy=false,lastThrow='';
if(table.solo){
 $('players-title').textContent='Solo practice';
 $('player-form').querySelector('p').textContent='Bring all five pieces home in as few throws as you can.';
 $('player-green').placeholder='Your name';
 $('player-blue').disabled=true;$('player-blue').required=false;
 $('player-blue').closest('label').style.display='none';
 $('blue-name').className='';
 document.querySelector('.table-header .eyebrow').textContent='SOLO PRACTICE';
 const rules=$('rules-dialog').querySelectorAll('li');
 rules[0].textContent='Throw all six sticks. Each red face gives you one step. Every throw counts, even if no pieces can move.';
 rules[2].textContent='Take all five green pieces past square 30 in as few throws as possible. You cannot land on one of your own pieces.';
 rules[3].textContent='Square 27 sends a piece back to Rebirth. From square 28 you need a three. From 29 you need a two.';
}
function independentSticks(){
 return Array.from({length:6},()=>{const v=new Uint8Array(1);crypto.getRandomValues(v);return v[0]<128;});
}
let castSticks=independentSticks;
const selectedLayout=getLayout(options.get('layout'));$('layout-name').textContent=selectedLayout.id==='tut-345'?'Tutankhamun · Carter 345':selectedLayout.name;$('layout-note').textContent=selectedLayout.id==='tut-345'?'Original teaching surface after Carter’s drawing · reconstructed classroom rules':'Comparison layout · same reconstructed classroom rules · not a claim of ancient rules';
const effects=createSenetAudio(document.querySelector('.table-header'));
function button(text,action,primary=false){const el=document.createElement('button');el.type='button';el.textContent=text;if(primary)el.className='primary';el.onclick=action;return el;}
function ownerName(owner){return table.names[owner]+' ('+(owner?'Blue':'Green')+')';}
function pieceName(piece){return 'Piece '+(Number(piece.id.split('-')[1])+1)+(piece.pos?' · '+piece.pos:' · waiting');}
function description(plan){const move=plan.home?'bring it home':'move it to square '+plan.to;return plan.landing===27?'land on 27, then return to '+(plan.to||'the waiting area'):move;}
function draw(){const bannerText=table.phase==='review'&&table.game.message.startsWith('Opening tie')?"IT'S A TIE!":PHASE_TITLES[table.phase]||'PLAY SENET';pixelTitle($('table-banner'),bannerText);const game=table.game,legal=['choose','confirm'].includes(table.phase)?legalPieces(game):[];
 $('green-name').textContent=(table.names[0]||'Green')+' · '+game.pieces.filter(p=>p.owner===0&&p.done).length+'/5 home';$('blue-name').textContent=table.solo?table.throws+(table.throws===1?' throw':' throws'):(table.names[1]||'Blue')+' · '+game.pieces.filter(p=>p.owner===1&&p.done).length+'/5 home';
 $('table-current-player').textContent=table.solo?(table.names[0]||'Solo practice'):table.phase==='names'?'Two players · five pieces each':table.phase==='finished'?ownerName(game.winner)+' wins!':(table.phase==='review'?'Up next: ':"Current player: " )+turnName(table);$('table-current-player').className=table.phase==='names'?'':(table.phase==='finished'?game.winner:(game.opening.length<2?game.opening.length:game.turn))?'blue':'green';
 $('table-top-actions').replaceChildren();$('piece-choices').replaceChildren();$('step-actions').replaceChildren();$('step-count').textContent='STEP '+table.step+' · '+(table.phase==='finished'?'GAME COMPLETE':turnName(table).toUpperCase());$('throw-result').textContent=lastThrow;let title='',hint='';
 if(table.phase==='names'){title=table.solo?'One player, five pieces':'Two players, five pieces each';hint=table.solo?'Enter your name to begin.':'Enter both names to set up the game.';$('step-actions').append(button(table.solo?'Enter your name':'Enter player names',showNames,true));}
 if(['opening','throw'].includes(table.phase)){title=table.phase==='opening'?'Who starts?':'Throw the sticks';hint=turnName(table)+': click the six casting sticks, or use the Throw button here. Each red face is one step.';$('table-top-actions').append(button('Throw six sticks',roll,true));}
 if(['choose','confirm'].includes(table.phase)){title=table.phase==='choose'?'Choose a gold-ringed piece':'Check your move';hint=table.phase==='choose'?ownerName(game.turn)+': you have '+game.roll+' steps. Click a highlighted 3D piece or choose one here.':pieceName(game.pieces.find(p=>p.id===table.selected))+': '+description(table.plan)+'. Click the glowing destination or choose Move this piece.';for(const piece of legal){const el=button(pieceName(piece),()=>choose(piece.id));el.setAttribute('aria-pressed',String(piece.id===table.selected));el.title=description(movePlan(game,piece.id));$('piece-choices').append(el);}if(table.phase==='confirm')$('step-actions').append(button('Move this piece',move,true),button('Choose another',()=>{clearSelection(table);effects.cue('select');draw();}));}
 if(table.phase==='moving'){title='Watch your piece move';hint='Follow its path along the numbered squares.';}
 if(table.phase==='review'){title=game.opening.length<2?'Opening throw':'What happens next';hint=named(table,game.message);$('step-actions').append(button('Continue · '+turnName(table),()=>{continueTable(table);view?.clearCount();effects.cue('select');draw();},true));}
 if(table.phase==='finished'){title=table.solo?'Five home in '+table.throws+' throws!':ownerName(game.winner)+' wins!';hint=table.solo?'Play again and try to use fewer throws.':'All five pieces are home. You can start a new game with the same names or choose new players.';$('step-actions').append(button('Play again',()=>{startTable(table,table.names);view?.clearCount();lastThrow='';effects.cue('select');draw();},true),button(table.solo?'Change name':'Change players',showNames));}
 $('step-title').textContent=title;$('step-hint').textContent=hint;for(const el of document.querySelectorAll('#table-top-actions button,#step-actions button,#piece-choices button'))el.disabled=busy||!view;
 $('table-new').disabled=busy;view?.sync(game,legal,!busy&&['opening','throw'].includes(table.phase));if(table.phase==='confirm')view?.preview(table.plan);
}
function choose(id){if(busy||!selectPiece(table,id))return;effects.cue('select');draw();}
async function roll(){if(busy||!view||!['opening','throw'].includes(table.phase))return;const openingThrow=table.phase==='opening';busy=true;const name=turnName(table),bits=castSticks();draw();pixelTitle($('table-banner'),'ROLL THE STICKS');effects.cue('toss');$('step-title').textContent='The sticks are falling…';$('step-hint').textContent=name+': watch for the red faces.';await view.toss(bits,{opening:openingThrow});effects.cue('land');rollTable(table,bits);if(!openingThrow&&table.game.roll===null)effects.cue('pass');lastThrow=name+' threw '+bits.filter(Boolean).length+' red '+(bits.filter(Boolean).length===1?'face':'faces')+'.';busy=false;draw();}
async function move(){if(busy||!view)return;const plan=beginMove(table);if(!plan)return;busy=true;/* Keep the existing 3D positions until the move animation finishes. */pixelTitle($('table-banner'),'FOLLOW THE PIECE');$('step-title').textContent='Watch your piece move';$('step-hint').textContent='Follow its path along the numbered squares.';for(const el of document.querySelectorAll('#table-top-actions button,#step-actions button,#piece-choices button'))el.disabled=true;$('table-new').disabled=true;await view.animate(plan);finishMove(table);if(table.game.winner!==null)effects.cue('win');else if(plan.landing===26)effects.cue('bonus');busy=false;draw();}
function showNames(){if(busy)return;$('player-green').value=table.names[0];$('player-blue').value=table.names[1]||'';$('names-error').textContent='';if(!$('player-dialog').open)$('player-dialog').showModal();}
$('player-form').onsubmit=e=>{e.preventDefault();if(!startTable(table,table.solo?[$('player-green').value]:[$('player-green').value,$('player-blue').value])){$('names-error').textContent=table.solo?'Please enter your name.':'Please enter a name for both colours.';return;}lastThrow='';view?.clearCount();effects.cue('select');$('player-dialog').close();draw();};$('names-cancel').onclick=()=>$('player-dialog').close();$('table-new').onclick=showNames;$('table-rules').onclick=()=>$('rules-dialog').showModal();$('rules-close').onclick=()=>$('rules-dialog').close();
$('table-return').onclick=()=>{if(window.parent!==window)window.parent.postMessage({type:'field-lab-senet-close'},location.origin);else location.href='tomb.html';};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))$('table-return').click();});
draw();showNames();
try{
 if(options.get('throws')==='weighted'){
  const weighted=await import('./chrome/senet-throws.mjs?v=1');
  castSticks=weighted.castSticks;
  const odds=document.createElement('p');
  odds.id='throw-odds';
  odds.textContent=(table.solo?'':'Both players have the same chances on every throw, including the opening throw. ')+'The game picks a score and randomly assigns the red faces. '+weighted.chances.map((chance,score)=>score+' ('+chance+'%)').join(' · ');
  $('rules-dialog').querySelector('ol').after(odds);
 }
 view=await createTableView($('table-view'),{onPiece:choose,onDestination:move,onThrow:roll,onCue:effects.cue,layoutId:selectedLayout.id});$('table-loading').hidden=true;draw();}catch(error){$('table-loading').textContent='The Senet model could not load. Return outside and reopen the table to try again.';console.error(error);}
