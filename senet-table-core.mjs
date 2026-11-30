import {createGame, throwSticks, legalPieces, movePiece, senetRebirth} from './egypt-games-engine.mjs';

// A review step keeps a throw or a move from silently handing the game to the other player.
export function createTable() {
  return {game:createGame('senet'), names:['',''], phase:'names', selected:null, plan:null, step:1};
}
export function startTable(table, names) {
  const clean=names.map(name=>String(name??'').trim().slice(0,24));
  if(clean.length!==2||clean.some(name=>!name))return false;
  Object.assign(table,{game:createGame('senet'),names:clean,phase:'opening',selected:null,plan:null,step:1});
  return true;
}
export function named(table, text) {
  return String(text).replace(/Green|Blue/g,color=>table.names[color==='Green'?0:1]+' ('+color+')');
}
export function turnName(table) {
  const owner=table.game.opening.length<2?table.game.opening.length:table.game.turn;
  return table.names[owner]+' ('+(owner?'Blue':'Green')+')';
}
export function rollTable(table,bits) {
  if(!['opening','throw'].includes(table.phase)||!Array.isArray(bits)||bits.length!==6)return false;
  throwSticks(table.game,bits);
  table.selected=null;table.plan=null;table.step++;
  table.phase=table.game.roll!==null&&legalPieces(table.game).length?'choose':'review';
  return true;
}
export function movePlan(game,id) {
  const piece=legalPieces(game).find(p=>p.id===id);
  if(!piece)return null;
  const landing=piece.pos+game.roll,home=landing>30,route=[];
  const rebirthGame={...game,pieces:game.pieces.map(p=>p.owner!==piece.owner&&!p.done&&p.pos===landing?{...p,pos:0}:p)};
  const rebirth=landing===27?senetRebirth(rebirthGame,id):null;
  for(let n=piece.pos+1;n<=Math.min(30,landing);n++)route.push(n);
  if(home)route.push('home');
  else if(landing===27)route.push(rebirth||'waiting');
  return {id,from:piece.pos,landing,to:home?'home':landing===27?rebirth:landing,home,route,
    captureTo:0,
    captures:game.pieces.filter(p=>p.owner!==piece.owner&&!p.done&&p.pos===landing).map(p=>p.id)};
}
export function selectPiece(table,id) {
  if(!['choose','confirm'].includes(table.phase))return false;
  const plan=movePlan(table.game,id);if(!plan)return false;
  table.selected=id;table.plan=plan;table.phase='confirm';return true;
}
export function clearSelection(table) {
  if(table.phase!=='confirm')return false;
  table.selected=null;table.plan=null;table.phase='choose';return true;
}
export function beginMove(table) {
  if(table.phase!=='confirm'||!movePiece(table.game,table.selected))return null;
  table.phase='moving';table.step++;return table.plan;
}
export function finishMove(table) {
  if(table.phase!=='moving')return false;
  table.phase=table.game.winner===null?'review':'finished';table.selected=null;table.plan=null;return true;
}
export function continueTable(table) {
  if(table.phase!=='review')return false;
  table.phase=table.game.opening.length<2?'opening':'throw';table.step++;return true;
}
export {legalPieces};
