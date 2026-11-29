(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombTransport=api;})(typeof window==='undefined'?this:window,function(){
 'use strict';
 const anchor={x:2.45,y:4.96,z:-18},clearing={x:2.45,z:-67,width:40,length:30};
 function toWorld(x,y,z){return{x:anchor.x-x,y:anchor.y+y,z:anchor.z-z};}
 function toExterior(x,z){return{x:anchor.x-x,z:anchor.z-z};}
 function initial(){return{phase:'inside',placed:false};}
 function transition(state,action,insideClearing=false){
  if(action==='collect'&&state.phase==='inside')return{phase:'carrying',placed:false};
  if(action==='place'&&state.phase==='carrying'&&insideClearing)return{phase:'placed',placed:true};
  return state;
 }
 function atClearing(x,z){return Math.abs(x-clearing.x)<=clearing.width/2-5&&Math.abs(z-clearing.z)<=clearing.length/2-5;}
 function canOpen(state){return state.phase==='placed';}
 function panelVisible(state,outside,attached=true){return attached&&(outside||state.phase==='carrying');}
 return{anchor,clearing,toWorld,toExterior,initial,transition,atClearing,canOpen,panelVisible};
});
