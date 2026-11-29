export const PHASE_TITLES={names:"LET'S PLAY SENET",opening:'WHO GOES FIRST?',throw:'ROLL THE STICKS',choose:'CHOOSE A PIECE',confirm:'READY TO MOVE?',moving:'FOLLOW THE PIECE',review:'YOUR RESULT',finished:'VICTORY!'};
export function pixelTitle(element,text){
 if(!element||element.dataset.message===text)return;
 element.dataset.message=text;element.setAttribute('aria-label',text);element.replaceChildren();
 for(const word of text.toUpperCase().split(' ')){
  const span=document.createElement('span');span.className='pixel-word';span.setAttribute('aria-hidden','true');
  for(const letter of word){const glyph=document.createElement('span');glyph.className='pixel-glyph';glyph.textContent=letter;span.append(glyph);}
  element.append(span);
 }
}
