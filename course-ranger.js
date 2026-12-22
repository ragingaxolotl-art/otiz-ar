/* Chariot clues are given in person. Only ride choices start an activity. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CourseRanger=api;
})(globalThis,function(){
 'use strict';
 function conversation({parts,has,fitted,ready}){
  const lines=[],choices=[],missing=parts.find(p=>!has(p.id)),sticks=has('throwing-sticks-ai');
  if(!has('chariot-ai')){
   if(missing){
    lines.push({gesture:'raise',text:'Look at that obstacle course! If only we had something to ride…'});
    const count=parts.filter(p=>has(p.id)).length;
    lines.push({gesture:'open',text:count===0?'A golden chariot lies in pieces in the Antechamber. Can you find the body and both wheels? Bring all three back here.':
     'You’ve found '+count+' of the 3 chariot parts. Keep exploring the Antechamber for the '+missing.name.toLowerCase()+'.'});
    choices.push({label:'I’ll look for the pieces',id:'close'});
   }else{
    const next=parts.find(p=>!fitted.includes(p.id));
    lines.push({gesture:'open',text:next?'You found all three pieces! Walk over to the workshop beside me and fit the '+next.name.toLowerCase()+'.':'The chariot is ready! Examine it and save it in your Pixel book. Then we can ride.'});
    choices.push({label:'I’ll check the workshop',id:'close'});
   }
  }else if(!ready){
   lines.push({gesture:'hip',text:'Watch the horse pull the chariot. We can hop aboard when it comes back.'});
   choices.push({label:'I’ll watch',id:'close'});
  }else{
   lines.push({gesture:'raise',text:'Now we’ve got a ride! See those pots on the pillars and the ones hanging from balloons?'});
   if(!sticks){
    lines.push({gesture:'hip',text:'If only we had something to hit the targets with… I spotted some curved throwing sticks in the Antechamber. You can still take the horse for a drive.'});
   }else{
    lines.push({gesture:'open',text:'You found the throwing sticks! Keep moving, aim with the yellow circle and follow the dotted line. Can you hit all 18 targets?'});
   }
   choices.push({label:'Just drive',id:'drive'});
   if(sticks)choices.push({label:'Drive & throw',id:'play'});
  }
  return {lines,choices};
 }
 return {conversation};
});
