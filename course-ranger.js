/* Chariot clues are given in person. Only ride choices start an activity. */
(function(root,factory){
 const api=factory(root.RangerRegalia||(typeof require==='function'&&require('./ranger-regalia.js')),root.RangerConfig||(typeof require==='function'&&require('./ranger-config.js')));
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CourseRanger=api;
})(globalThis,function(royal,settings){
 'use strict';
 const say=(id,vars)=>settings.choose('chariot',id,vars);
 function rideClue(count,has){
  const id=!count?'none':has('chariot-basket')?(count===1?'stand':'partner'):(count===1?'single':'twins');
  return say(id,{found:count});
 }
 function requirements(has){
  if(!royal)return [{gesture:'open',text:'The riding course could not load. Please reload the Tomb.'}];
  return royal.missing(has).map(id=>({gesture:id==='signal'?'raise':'open',text:say(id)}));
 }
 function conversation({parts,has,fitted,ready,clues=true}){
  const lines=[],choices=[],missing=parts.find(p=>!has(p.id)),sticks=has('throwing-sticks-ai');
  const locked=clues&&has('chariot-ai')?requirements(has):[];
  if(!has('chariot-ai')){
   if(missing){
    lines.push({gesture:'raise',text:say('intro')});
    const count=parts.filter(p=>has(p.id)).length;
    lines.push({gesture:'open',text:clues?rideClue(count,has):
     count===0?'A golden chariot lies in pieces in the Antechamber. Can you find the body and both wheels? Bring all three back here.':
     'You’ve found '+count+' of the 3 chariot parts. Keep exploring the Antechamber for the '+missing.name.toLowerCase()+'.'});
    choices.push({label:say('find'),id:'close'});
   }else{
    const next=parts.find(p=>!fitted.includes(p.id));
    if(next){
     lines.push({gesture:'open',slot:'celebrate',text:clues?say('build'):
      fitted.length===1?'Fit either wheel next. You can choose which side goes first.':
      'You found all three pieces! Walk over to the workshop beside me and fit the '+next.name.toLowerCase()+'.'});
    }else{
     lines.push({gesture:'open',slot:'celebrate',text:clues?say('record'):'The chariot is ready! Examine it and save it in your Pixel book. Then we can ride.'});
    }
    choices.push({label:say('workshop'),id:'close'});
   }
  }else if(locked.length){
   lines.push(...locked);
   choices.push({label:say('search'),id:'close'});
  }else if(!ready){
   lines.push({gesture:'hip',text:clues?say('horse'):
    'Watch the horse pull the chariot. We can hop aboard when it comes back.'});
   choices.push({label:say('watch'),id:'close'});
  }else{
   lines.push({gesture:'raise',slot:'celebrate',text:say('ready')});
   if(!sticks){
    lines.push({gesture:'hip',text:clues?
     say('missing'):
     'Find the throwing sticks in the Antechamber to unlock the pot challenge. You can still race or explore.'});
   }else{
    lines.push({gesture:'open',text:say('playIntro')});
   }
   if(sticks)choices.push({label:say('play'),id:'play'});
   choices.push({label:say('race'),id:'race'},{label:say('drive'),id:'drive'});
  }
  return {lines,choices};
 }
 return {conversation,requirements};
});
