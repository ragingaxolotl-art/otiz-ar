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
     lines.push({gesture:'open',text:clues?'You found all three pieces! Put them together at the workshop beside me.':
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
   lines.push({gesture:'raise',text:clues?'Now we’ve got a ride! See those targets up high? Some even float.':
    'Now we’ve got a ride! See those pots on the pillars and the ones hanging from balloons?'});
   if(!sticks){
    lines.push({gesture:'hip',text:clues?
     'Want to hit the targets? Look for a pair of crescents that fly without wings. Until then, let’s go for a drive!':
     'If only we had something to hit the targets with… I spotted some curved throwing sticks in the Antechamber. You can still take the horse for a drive.'});
   }else{
    lines.push({gesture:'open',text:(clues?'You’re all set!':'You found the throwing sticks!')+
     ' Keep moving, aim with the yellow circle and follow the dotted line. Can you hit all 18 targets?'});
   }
   choices.push({label:'Just drive',id:'drive'});
   if(sticks)choices.push({label:'Drive & throw',id:'play'});
  }
  return {lines,choices};
 }
 return {conversation};
});
