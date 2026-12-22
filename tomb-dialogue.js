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
  menu.innerHTML='<section><div class="talk-place"></div><h2 id="talk-name"></h2><p aria-live="polite"></p><ul hidden></ul><div class="talk-actions"></div><button type="button" class="talk-leave">Maybe later <kbd>Esc</kbd></button></section>';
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
   const list=menu.querySelector('ul');
   list.hidden=!line.list;
   list.replaceChildren(...(line.list?line.list.split('\n'):[]).map(item=>{
    const li=document.createElement('li');li.textContent=item;return li;
   }));
   elapsed=0;current.gesture?.(line.gesture,line.slot);
   const choices=index+1<current.lines.length?[{label:'Next',next:true}]:current.choices;
   actions.replaceChildren();
   choices.forEach((item,i)=>{
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=item.label;
    const key=document.createElement('kbd');key.textContent=i+1;btn.append(key);
    btn.onclick=()=>{if(item.next){index++;show();}else close(item.action);};
    actions.append(btn);
   });
   menu.querySelector('section').scrollTop=0;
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
   menu.classList.toggle('game-menu',!speaker.body);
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
   if(!current.body)return;
   elapsed+=dt;
   const {body,height=1.9,wide=false,angle=0}=current;
   current.tick?.(dt,elapsed);
   view.rotation.set(0,angle,0);
   const w=window.innerWidth,h=window.innerHeight,portrait=w<650&&w<h;
   // Stay wide enough to see the steps, then ease back to conversation framing.
   const t=current.turnTime?Math.max(0,Math.min(1,(current.turnTime+.28-elapsed)/.46)):0;
   const stepping=t*t*(3-2*t);
   const aspect=w/h,frameHeight=height*(portrait?(wide?2:1.65):Math.max(wide?1.24:.9+.31*stepping,(wide?1.5:1.1)/aspect));
   const distance=frameHeight/(2*Math.tan(view.fov*Math.PI/360));
   const pos=body.position;
   view.position.set(pos.x+Math.sin(angle)*distance,pos.y+height*(wide?.55:portrait?.57:.66-.13*stepping),pos.z+Math.cos(angle)*distance);
   view.setViewOffset(w,h,portrait?0:w*.23,portrait?h*.215:0,w,h);
  }
  return {open,update,get active(){return !!current;},get view(){return current?.body?view:null;}};
 }

 return {create};
});
