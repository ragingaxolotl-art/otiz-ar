/* The speakers stay in the valley, with a separate camera for conversations.
   A line can change the speaker's gesture without advancing a game. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TombDialogue=api;
})(globalThis,function(){
 'use strict';
 function create({T,pause}){
  const menu=document.createElement('dialog'),view=new T.PerspectiveCamera(39,1,.05,950);
  menu.id='valley-talk';menu.setAttribute('aria-labelledby','talk-name');
  menu.innerHTML='<section><div class="talk-place"></div><h2 id="talk-name"></h2><p aria-live="polite"></p><div class="talk-actions"></div><button type="button" class="talk-leave">Maybe later <kbd>Esc</kbd></button></section>';
  document.body.append(menu);
  const actions=menu.querySelector('.talk-actions');
  let current=null,index=0,elapsed=0,held=true;
  function close(action){
   if(!current)return;
   const end=current.end;
   current=null;menu.close();end?.();pause(false);action?.();
  }
  function show(){
   const line=current.lines[index];
   menu.querySelector('p').textContent=line.text;
   elapsed=0;current.gesture?.(line.gesture);
   const choices=index+1<current.lines.length?[{label:'Next',next:true}]:current.choices;
   actions.replaceChildren();
   choices.forEach((item,i)=>{
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=item.label;
    const key=document.createElement('kbd');key.textContent=i+1;btn.append(key);
    btn.onclick=()=>{if(item.next){index++;show();}else close(item.action);};
    actions.append(btn);
   });
   actions.firstElementChild?.focus({preventScroll:true});
  }
  menu.oncancel=e=>{e.preventDefault();close();};
  menu.querySelector('.talk-leave').onclick=()=>close();
  menu.onkeydown=e=>{
   e.stopPropagation();
   if(e.repeat){e.preventDefault();return;}
   if(e.key==='e'||e.key==='E'||/^[1-9]$/.test(e.key)){
    e.preventDefault();const choice=/^[1-9]$/.test(e.key)?Number(e.key)-1:0;actions.children[choice]?.click();
   }
  };
  function open(speaker){
   if(current||document.querySelector('dialog[open]'))return;
   current=speaker;index=0;held=true;pause(true);
   menu.querySelector('.talk-place').textContent=speaker.place;
   menu.querySelector('h2').textContent=speaker.name;
   menu.showModal();show();
  }
  function update(dt,pad){
   if(!current)return;
   const pressed=pad.pick||pad.putBack||pad.previous||pad.next||false;
   if(pressed&&!held){
    if(pad.putBack)close();
    else if(pad.pick)document.activeElement?.click();
    else{
     const buttons=Array.from(menu.querySelectorAll('button'));
     buttons[(buttons.indexOf(document.activeElement)+(pad.next?1:-1)+buttons.length)%buttons.length].focus();
    }
   }
   held=pressed;
   if(!current)return;
   elapsed+=dt;
   const {body,height=1.9,wide=false}=current;
   current.tick?.(dt,elapsed);
   body.rotation.y=0;
   const w=window.innerWidth,h=window.innerHeight,portrait=w<650&&w<h;
   const aspect=w/h,frameHeight=height*(portrait?(wide?2:1.65):Math.max(wide?1.24:.9,(wide?1.5:1.1)/aspect));
   const distance=frameHeight/(2*Math.tan(view.fov*Math.PI/360));
   const pos=body.position;
   view.position.set(pos.x,pos.y+height*(wide?.55:portrait?.57:.66),pos.z+distance);
   view.setViewOffset(w,h,portrait?0:w*.23,portrait?h*.215:0,w,h);
  }
  return {open,update,get active(){return !!current;},get view(){return current?view:null;}};
 }

 // The two mummy hosts have different skeleton proportions. Pose the arm
 // by its actual joints, then restore the idle pose before the next frame.
 function greetMummy(T,player,dialogue,right,offer){
  const body=player.body,joints={};
  body.traverse(o=>{if(o.isBone)joints[o.name.replace(/^mixamorig:?/,'')]=o;});
  const {LeftArm:arm,LeftForeArm:fore,LeftHand:hand}=joints;
  const v=new T.Vector3(),u=new T.Vector3(),q=new T.Quaternion(),turn=new T.Quaternion();
  const saved=[arm,fore,hand].filter(Boolean).map(b=>[b,b.quaternion.clone()]);
  function restore(){for(const [bone,value] of saved)bone.quaternion.copy(value);}
  function point(bone,child,x,y,z){
   bone.getWorldQuaternion(q);
   v.copy(child.position).normalize().applyQuaternion(q);
   turn.setFromUnitVectors(v,u.set(x,y,z).normalize());
   q.premultiply(turn);
   bone.quaternion.copy(bone.parent.getWorldQuaternion(turn).invert().multiply(q));
  }
  dialogue.open({name:right?'Course mummy':'Range mummy',place:right?'Run & throw':'Throwing range',body,height:1.85,wide:true,
   lines:[{text:right?'Think you can beat my time? Race across the obstacles and knock down six pots. Or stay on the platform and stop my friends before they reach you!':'Ready to try those throwing sticks? Start with six pots, or see if you can hit us while we wander. We’ll clap if you catch us all!'}],
   choices:[{label:'Choose a game',action:offer}],end:restore,
   tick(dt,t){
    restore();player.tick(dt);
    if(!arm||!fore||!hand)return;
    for(const [bone,value] of saved)value.copy(bone.quaternion);
    body.rotation.y=0;
    const wave=Math.sin(t*3.4);
    point(arm,fore,.58,-.72,.35);point(fore,hand,.43+.32*wave,.67+.16*wave,.58);
    hand.rotateZ(.13*wave);
   }
  });
 }
 return {create,greetMummy};
});
