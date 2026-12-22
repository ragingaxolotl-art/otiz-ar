/* Chariot clues are given in person. Only ride choices start an activity. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CourseRanger=api;
})(globalThis,function(){
 'use strict';
 function rideClue(count,has){
  if(!count)return 'Three pieces once traveled together. Two spun side by side while the third carried a king.';
  const progress='You’ve found '+count+' of 3. ';
  if(has('chariot-basket'))return progress+(count===1?
   'Find the twins that turn all day but never touch.':'One twin can spin. Where’s its partner?');
  return progress+(count===1?'One twin is still missing. The king needs somewhere to stand, too.':
   'The twins can turn, but where will the king stand?');
 }
 function conversation({parts,has,fitted,ready,clues=true}){
  const lines=[],choices=[],missing=parts.find(p=>!has(p.id)),sticks=has('throwing-sticks-ai');
  if(!has('chariot-ai')){
   if(missing){
    lines.push({gesture:'raise',text:'Look at that obstacle course! If only we had something to ride…'});
    const count=parts.filter(p=>has(p.id)).length;
    lines.push({gesture:'open',text:clues?rideClue(count,has):
     count===0?'A golden chariot lies in pieces in the Antechamber. Can you find the body and both wheels? Bring all three back here.':
     'You’ve found '+count+' of the 3 chariot parts. Keep exploring the Antechamber for the '+missing.name.toLowerCase()+'.'});
    choices.push({label:'I’ll look for the pieces',id:'close'});
   }else{
    const next=parts.find(p=>!fitted.includes(p.id));
    if(next){
     lines.push({gesture:'open',text:clues?'You found all three pieces! Start with the place to stand. Either twin can go on next.':
      fitted.length===1?'Fit either wheel next. You can choose which side goes first.':
      'You found all three pieces! Walk over to the workshop beside me and fit the '+next.name.toLowerCase()+'.'});
    }else{
     lines.push({gesture:'open',text:(clues?'Our ride':'The chariot')+' is ready! Examine it and save it in your Pixel book. Then we can ride.'});
    }
    choices.push({label:'I’ll check the workshop',id:'close'});
   }
  }else if(!ready){
   lines.push({gesture:'hip',text:clues?'Watch the horse go! We can hop aboard when it comes back.':
    'Watch the horse pull the chariot. We can hop aboard when it comes back.'});
   choices.push({label:'I’ll watch',id:'close'});
  }else{
   lines.push({gesture:'raise',text:'Ready to ride? Race through the gold flags, try the pots or explore the valley on your own.'});
   if(!sticks){
    lines.push({gesture:'hip',text:clues?
     'Want to hit the targets? Look for a pair of crescents that fly without wings. We can still race or go exploring!':
     'Find the throwing sticks in the Antechamber to unlock the pot challenge. You can still race or explore.'});
   }else{
    lines.push({gesture:'open',text:'I can let the horse lead for three laps, or you can take the reins. Think you can hit all 18 targets? Try the pot challenge!'});
   }
   if(sticks)choices.push({label:'Pot challenge',id:'play'});
   choices.push({label:'Flag race · Time trial',id:'race'},{label:'Free range · Just drive',id:'drive'});
  }
  return {lines,choices};
 }
 return {conversation};
});
