// One strip per visible observation page. The photo dialog is a sibling of
// the inspector so its keystrokes cannot reach the game's pickup shortcuts.
(function(root){
 'use strict';
 let active=null;
 function enlarge(button){
  const strip=button.parentElement, owner=strip.closest('dialog');
  const viewer=document.createElement('dialog');
  viewer.className='find-photo-viewer';
  viewer.setAttribute('aria-label','Enlarged photo');
  viewer.innerHTML=`
   <header><strong aria-live="polite"></strong><button type="button" autofocus>Close photo</button></header>
   <section><button type="button" aria-label="Previous photo">‹</button>
    <img alt=""><button type="button" aria-label="Next photo">›</button></section>
   <footer></footer>`;
  const [close,previous,next]=viewer.querySelectorAll('button');
  const image=viewer.querySelector('img'),credit=viewer.querySelector('footer');
  function display(current){
   const photo=current.photo;
   const items=[...strip.children];
   button=current;
   previous.disabled=next.disabled=strip.children.length<2;
   const title=photo.label+' · '+(items.indexOf(button)+1)+' of '+items.length;
   viewer.querySelector('strong').textContent=title;
   image.alt=title;
   image.referrerPolicy='no-referrer';
   image.src=photo.src;
   const link=document.createElement('a');
   link.href=photo.url;
   link.target='_blank';
   link.rel='noopener noreferrer';
   link.textContent=photo.credit;
   credit.replaceChildren(link);
   if(photo.license){
    const cc=/^CC (BY(?:-SA)?) ([\d.]+)$/.exec(photo.license);
    if(cc){
     const license=link.cloneNode();
     license.href='https://creativecommons.org/licenses/'+cc[1].toLowerCase()+'/'+cc[2]+'/';
     license.textContent=photo.license;
     credit.append(' · ',license,' · Resized');
    }else credit.append(' · '+photo.license);
   }
  }
  const exit=()=>viewer.close();
  close.onclick=exit;
  function step(direction){
   const items=[...strip.querySelectorAll('button:enabled')];
   display(items[(items.indexOf(button)+direction+items.length)%items.length]);
  }
  previous.onclick=()=>step(-1);
  next.onclick=()=>step(1);
  viewer.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    (e.key==='ArrowLeft'?previous:next).click();
   }
  };
  viewer.onclick=e=>{if(e.target===viewer||e.target===image)exit();};
  owner.addEventListener('close',exit);
  viewer.onclose=()=>{
   owner.removeEventListener('close',exit);
   if(active===viewer)active=null;
   viewer.remove();
   if(owner.open&&button.isConnected)button.focus();
  };
  document.body.append(viewer);
  display(button);
  viewer.showModal();
  active=viewer;
 }

 function show(before,id){
  const prior=before.previousElementSibling;
  if(prior?.classList.contains('find-photos'))prior.dispose();
  const photos=root.TombPhotoCatalog?.[id];
  if(!photos)return;
  const row=document.createElement('section');
  row.className='find-photos';
  row.setAttribute('aria-label','Photographs of the finds and excavation');
  row.innerHTML=`
   <strong>Photos <span>Tap to enlarge</span></strong>
   <button type="button" aria-label="Scroll photos left">‹</button>
   <section class="find-strip"></section>
   <button type="button" aria-label="Scroll photos right">›</button>`;
  const [left,right]=row.querySelectorAll('button');
  const strip=row.querySelector('.find-strip');
  function update(){
   left.disabled=strip.scrollLeft<=1;
   right.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
  }
  function scroll(direction){
   const [first,second]=strip.children;
   if(second)strip.scrollBy({left:direction*(second.offsetLeft-first.offsetLeft)});
  }
  left.onclick=()=>scroll(-1);
  right.onclick=()=>scroll(1);
  strip.onscroll=update;
  strip.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();
   e.stopPropagation();
   (e.key==='ArrowLeft'?e.target.previousElementSibling:e.target.nextElementSibling)?.focus();
  };
  strip.onwheel=e=>{
   if(e.deltaX||!e.deltaY||e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(e.deltaY<0?left.disabled:right.disabled)return;
   e.preventDefault();
   strip.scrollLeft+=e.deltaY*(e.deltaMode?32:1);
  };
  photos.forEach((photo,index)=>{
   const button=document.createElement('button'),image=new Image();
   button.type='button';
   button.photo=photo;
   button.disabled=true;
   button.setAttribute('aria-haspopup','dialog');
   button.setAttribute('aria-label','Enlarge photo '+(index+1)+' · '+photo.label);
   button.onclick=()=>enlarge(button);
   image.alt='';
   image.draggable=false;
   image.decoding='async';
   image.referrerPolicy='no-referrer';
   image.onload=()=>{button.disabled=false;};
   image.onerror=()=>{
    button.remove();
    if(!strip.children.length){
     row.textContent='Photos unavailable. Check your connection.';
     row.classList.add('unavailable');
    }else update();
   };
   button.append(image);
   if(photo.label==='For comparison'||photo.label==='Room view'||photo.label==='In the tomb'){
    const tag=document.createElement('span');
    tag.textContent=photo.label;
    button.append(tag);
   }
   strip.append(button);
   image.src=photo.src;
  });
  before.before(row);
  const observer=new ResizeObserver(update);
  observer.observe(strip);
  const owner=row.closest('dialog');
  row.dispose=()=>{
   observer.disconnect();
   owner.removeEventListener('close',row.dispose);
   row.remove();
  };
  owner.addEventListener('close',row.dispose);
 }
 root.TombPhotos={show,get open(){return !!active?.open;}};
})(window);
