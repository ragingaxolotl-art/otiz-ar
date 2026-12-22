// One strip per visible observation page. The photo dialog is a sibling of
// the inspector so its keystrokes cannot reach the game's pickup shortcuts.
(function(root){
 'use strict';
 let active=null;
 // Keep only the small local WebP files that have been opened. A document
 // owns at most one blob URL per picture. Closing it releases the URLs.
 const pictures=new Map(),refresh=new Set();
 async function localPicture(src){
  // A filter can return an HTML page or a partial image with status 200.
  // Check the WebP header and length before keeping this file for a class.
  for(let attempt=0;attempt<2;attempt++){
   const response=await fetch(src,{mode:'same-origin',priority:'low',referrerPolicy:'no-referrer',
    cache:attempt||refresh.has(src)?'reload':'default'});
   if(!response.ok)continue;
   const file=await response.blob();
   if(file.size<20)continue;
   const header=new DataView(await file.slice(0,12).arrayBuffer());
   if(header.getUint32(0)!==0x52494646||header.getUint32(8)!==0x57454250||
      header.getUint32(4,true)+8!==file.size)continue;
   refresh.delete(src);
   return URL.createObjectURL(file);
  }
  refresh.add(src);
  return null;
 }
 function setSource(image,src,retried=false){
  const url=new URL(src,document.baseURI);
  if(url.origin!==location.origin||!url.pathname.includes('/assets/egypt/find-photos/')||
    !/^https?:$/.test(url.protocol)||!root.URL?.createObjectURL||!root.fetch){
   image.src=src;
   return;
  }
  if(!pictures.has(src))pictures.set(src,localPicture(src));
  const pending=pictures.get(src);
  const retry=local=>{
   if(pictures.get(src)===pending){
    pictures.delete(src);
    if(local)URL.revokeObjectURL(local);
   }
   // A site may allow local image URLs but block blob URLs. If the
   // direct image also fails to decode, revalidate that picture once.
   if(local){
    image.addEventListener('error',event=>{
     refresh.add(src);
     if(retried)return;
     event.stopImmediatePropagation();
     setSource(image,src,true);
    },{once:true,capture:true});
   }
   image.src=src;
  };
  pending.then(local=>{
   if(!local){
    if(pictures.get(src)===pending)pictures.delete(src);
    image.dispatchEvent(new Event('error'));
    return;
   }
   image.addEventListener('error',event=>{
    event.stopImmediatePropagation();
    retry(local);
   },{once:true,capture:true});
   image.src=local;
  },()=>retry());
 }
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
  function position(){
   const items=[...strip.querySelectorAll('button:enabled')];
   previous.disabled=next.disabled=items.length<2;
   const title=button.photo.label+' · '+(items.indexOf(button)+1)+' of '+items.length;
   if(image.alt!==title){
    viewer.querySelector('strong').textContent=title;
    image.alt=title;
   }
  }
  // The first photo can be enlarged while the rest are arriving.
  const changes=new MutationObserver(position);
  changes.observe(strip,{attributes:true,subtree:true,attributeFilter:['disabled'],childList:true});
  function display(current){
   const photo=current.photo;
   button=current;
   position();
   image.referrerPolicy='no-referrer';
   image.src=current.querySelector('img').src;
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
   changes.disconnect();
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
   const [first,second]=strip.querySelectorAll('button:not([hidden])');
   if(second)strip.scrollBy({left:direction*(second.offsetLeft-first.offsetLeft)});
  }
  left.onclick=()=>scroll(-1);
  right.onclick=()=>scroll(1);
  strip.onscroll=update;
  strip.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();
   e.stopPropagation();
   const ready=[...strip.querySelectorAll('button:enabled')];
   const step=e.key==='ArrowLeft'?-1:1;
   ready[ready.indexOf(e.target)+step]?.focus();
  };
  strip.onwheel=e=>{
   if(e.deltaX||!e.deltaY||e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(e.deltaY<0?left.disabled:right.disabled)return;
   e.preventDefault();
   strip.scrollLeft+=e.deltaY*(e.deltaMode?32:1);
  };
  let disposed=false,usedContext=false,delay;
  const heading=row.querySelector('strong').firstChild;
  function offerContext(){
   clearTimeout(delay);
   if(disposed||usedContext||strip.querySelector('button:enabled'))return false;
   const related=root.TombPhotoContext?.(id);
   if(!related||photos.some(p=>p.src===related.src))return false;
   // A school filter may hold the request open without reporting a failure.
   // Keep the source requests alive so a late original can join the strip.
   usedContext=true;
   for(const button of strip.children)button.hidden=true;
   heading.nodeValue='Context ';
   add(related,0,true);
   return true;
  }
  function unavailable(){
   if(disposed||strip.children.length||offerContext())return;
   row.textContent='Photos unavailable. Check your connection.';
   row.classList.add('unavailable');
  }
  function add(photo,index,context=false){
   const button=document.createElement('button'),image=new Image();
   button.type='button';
   button.photo=photo;
   button.disabled=true;
   button.setAttribute('aria-haspopup','dialog');
   button.setAttribute('aria-label',context?'Enlarge '+photo.label:'Enlarge photo '+(index+1)+' · '+photo.label);
   button.onclick=()=>enlarge(button);
   image.alt='';
   image.draggable=false;
   image.decoding='async';
   image.referrerPolicy='no-referrer';
   image.fetchPriority='low';
   image.onload=()=>{
    if(disposed)return;
    clearTimeout(delay);
    button.disabled=button.hidden=false;
    if(!context&&usedContext)heading.nodeValue='Photos ';
    update();
   };
   image.onerror=()=>{
    if(disposed)return;
    button.remove();
    if(context&&strip.children.length){
     heading.nodeValue='Photos ';
     for(const pending of strip.children)pending.hidden=false;
    }
    if(!strip.children.length)unavailable();
    else update();
   };
   button.append(image);
   if(context||photo.label==='For comparison'||photo.label==='Room view'||photo.label==='In the tomb'){
    const tag=document.createElement('span');
    tag.textContent=photo.label;
    button.append(tag);
   }
   if(context)strip.prepend(button);else strip.append(button);
   setSource(image,photo.src);
  }
  const localOnly=navigator.onLine===false||navigator.connection?.saveData;
  const local=p=>new URL(p.src,location.href).origin===location.origin;
  const visible=localOnly?photos.filter(local):photos;
  visible.forEach((photo,i)=>add(photo,i));
  if(!visible.length)unavailable();
  else if(visible.some(p=>!local(p)))delay=setTimeout(offerContext,1000);
  before.before(row);
  const observer=new ResizeObserver(update);
  observer.observe(strip);
  const owner=row.closest('dialog');
  row.dispose=()=>{
   disposed=true;
   clearTimeout(delay);
   observer.disconnect();
   owner.removeEventListener('close',row.dispose);
   row.remove();
  };
  owner.addEventListener('close',row.dispose);
 }
 root.TombPhotos={show,get open(){return !!active?.open;}};
})(window);
