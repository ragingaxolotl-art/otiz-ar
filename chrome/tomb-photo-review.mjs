// Approval is separate from the game's pass/fail results. Only undo marks
// made by the batch action. An individual decision always takes precedence.
export function setReviewed(shot,value){
  shot.reviewed=value;
  delete shot.approvedTogether;
}
export function approveAll(shots){
  for(const shot of shots)if(!shot.reviewed){
    shot.reviewed=true;
    shot.approvedTogether=true;
  }
}
export function undoApproval(shots){
  for(const shot of shots)if(shot.approvedTogether)setReviewed(shot,false);
}

const css = `
.tpr{--pr-gold:#ffd080;--pr-mint:#94ead0;--pr-alert:#ffad8f;--pr-line:#39616a;--pr-soft:#bdd6d6;
  container:photo / inline-size;color:#fff4df;scroll-margin:16px;margin:20px 0 26px;line-height:1.4;min-width:0}
.tpr *{box-sizing:border-box}
.tpr :focus-visible,.tpr:focus-visible{outline:3px solid #91f0e6;outline-offset:2px}
.tpr:focus-visible{outline:1px solid #54918f;outline-offset:7px;border-radius:6px}
.tpr button{display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 14px/1.25 system-ui,sans-serif;
  color:inherit;padding:8px 12px;background:#173d47;border:1px solid var(--pr-line);border-radius:9px;min-height:38px;cursor:pointer;white-space:nowrap}
.tpr button:not(:disabled):hover{border-color:var(--pr-gold);color:var(--pr-gold);background:#26505a}
.tpr button:disabled{cursor:default;opacity:.44;filter:none}
.tpr svg{width:17px;height:17px;flex:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;fill:none}
.tpr .pr-head,.tpr .pr-bar,.tpr .pr-nav,.tpr .pr-pair,.tpr .pr-flags{display:flex;align-items:center;gap:8px}
.tpr .pr-head,.tpr .pr-bar{justify-content:space-between;flex-wrap:wrap}
.tpr h2{font:normal 27px/1.15 Georgia,serif;margin:0 0 4px;color:#fff4df}
.auto .tpr{margin-top:12px}
.auto .tpr h2{display:none}
.auto .tpr .pr-count{font-size:14px;color:#d9e6df}
.tpr .pr-count,.tpr .pr-data,.tpr .pr-help,.tpr .pr-extra{font-size:13px;line-height:1.4;color:var(--pr-soft);font-variant-numeric:tabular-nums}
.tpr .pr-count{min-height:18px}
.tpr .pr-count.pr-done{color:var(--pr-mint)}
.tpr .pr-nav{flex-wrap:wrap}
.tpr .pr-jump{color:var(--pr-gold);background:none;border-color:#a08355}
.tpr .pr-track{display:block;width:100%;height:3px;border-radius:4px;background:#2c4e58;margin:12px 0 16px;overflow:hidden}
.tpr .pr-track span{display:block;height:100%;background:var(--pr-mint)}
.tpr .pr-body{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(294px,1fr);gap:20px;align-items:start}
.tpr .pr-left,.tpr .pr-edit{min-width:0;display:flex;flex-direction:column;gap:9px}
.tpr button.pr-view{position:relative;display:block;padding:0;width:100%;height:clamp(190px,30cqw,347px);background:#031117;
  border-radius:10px;border:1px solid var(--pr-line);overflow:hidden;cursor:zoom-in;filter:none}
.tpr button.pr-view:hover{background:#031117;filter:none}
.tpr .pr-view img{display:block;width:100%;height:100%;object-fit:contain}
.tpr .pr-data{display:flex;gap:4px;flex-direction:column;flex:1;min-width:95px;overflow-wrap:anywhere}
.tpr .pr-extra{font-size:12px;color:#a6c4c6}
.tpr .pr-tools{display:flex;gap:5px}
.tpr .pr-tools button{min-height:33px;padding:5px 8px;font-size:13px}
.tpr .pr-tools .pr-remove{background:none;border-color:transparent;color:var(--pr-soft)}
.tpr .pr-tools .pr-remove:hover{color:var(--pr-alert);border-color:#a3604e}
.tpr .pr-stamp{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:var(--pr-gold);font-size:12px;font-weight:750;letter-spacing:.09em;text-transform:uppercase}
.tpr .pr-failed{display:inline-flex;gap:4px;align-items:center;color:#ffb998;background:#462925;border:1px solid #a05f4c;
  padding:2px 7px;border-radius:5px;letter-spacing:0;font-size:12px;text-transform:none}
.tpr .pr-failed svg{width:14px;height:14px}
.tpr h3{margin:0;font:normal 25px/1.12 Georgia,serif;overflow-wrap:anywhere}
.tpr .pr-prompt{margin:0;color:#d2e6e1;font-size:14px;overflow-wrap:anywhere}
.tpr .pr-edit label{font:600 14px/1.4 system-ui,sans-serif}
.tpr .pr-edit textarea{width:100%;margin:5px 0 0;display:block;color:#fff4df;line-height:1.4;font-size:15px;font-weight:400;
  min-height:80px;height:clamp(84px,15vh,152px);background:#061920;padding:9px 11px;border-radius:8px;resize:vertical}
.tpr .pr-edit textarea::placeholder{color:#93afb1}
.tpr .pr-pair{display:grid;grid-template-columns:1.15fr 1fr;gap:7px}
.tpr .pr-pair button{padding:8px 6px}
.tpr button.pr-review{background:var(--pr-gold);border-color:var(--pr-gold);color:#292415}
.tpr button.pr-review[aria-pressed=true]{color:var(--pr-mint);background:#133f3e;border-color:#4a987f}
.tpr button.pr-flag[aria-pressed=true]{color:#ffd5c5;background:#56302a;border-color:#cd7857}
.tpr .pr-strip{display:flex;gap:8px;overflow-x:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#567b7e #091e26;
  padding:5px 4px 8px;margin:11px -4px 0;scroll-padding:6px;scroll-snap-type:x proximity}
.tpr button.pr-thumb{padding:0;display:block;flex:0 0 98px;scroll-snap-align:start;overflow:hidden;background:#081c24;
  border-radius:7px;border:1px solid var(--pr-line);position:relative}
.tpr .pr-thumb[aria-current=true]{border-color:var(--pr-gold);box-shadow:0 0 0 1px var(--pr-gold)}
.tpr .pr-thumb img{width:100%;height:44px;display:block;object-fit:cover;background:#061920}
.tpr .pr-thumb .pr-flags{justify-content:flex-end;gap:4px;min-height:23px;padding:0 5px}
.tpr .pr-thumb .pr-number{margin-right:auto;font-size:12px;font-variant-numeric:tabular-nums}
.tpr .pr-thumb[aria-current=true] .pr-flags{background:#604927;color:#ffdf9d}
.tpr .pr-flags svg{width:14px;height:14px;stroke-width:2.2}
.tpr .pr-flags .pr-alert{color:var(--pr-alert)}
.tpr .pr-flags .pr-ok{color:var(--pr-mint)}
.tpr .pr-help{margin:3px 0 0;font-size:12px}
.tpr .pr-help kbd{font:600 12px system-ui,sans-serif;color:#e5f0ea}
.tpr .pr-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.tpr dialog.pr-dialog[open]{display:grid;position:fixed;inset:0;grid-template-columns:minmax(0,1fr);
  grid-template-rows:auto minmax(0,1fr) auto;align-items:stretch;gap:0;margin:0;padding:0;border:none;
  width:100%;max-width:none;height:100dvh;max-height:none;overflow:hidden;background:#030f15;color:#fff4df}
.tpr .pr-dialog .pr-bar{background:#0c2a33;padding:8px 14px;gap:8px 14px}
.tpr .pr-dialog .pr-nav{flex-wrap:nowrap;gap:6px}
.tpr .pr-dialog .pr-nav button{min-width:38px;padding:7px 9px}
.tpr .pr-dialog .pr-dialog-title{font-weight:650;flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tpr .pr-dialog .pr-percent{min-width:47px;text-align:center;color:var(--pr-gold);font-variant-numeric:tabular-nums;font-size:14px}
.tpr .pr-dialog .pr-pan{overflow:auto;overscroll-behavior:contain;scrollbar-color:#567b7e #091e26}
.tpr .pr-dialog .pr-sheet{display:grid;place-items:center;width:max-content;min-width:100%;min-height:100%;cursor:zoom-in}
.tpr .pr-dialog img{display:block;user-select:none;max-width:none;max-height:none}
.tpr .pr-dialog .pr-hint{flex:1;font-size:14px;color:#d3e7e6;max-height:4.3em;overflow:auto;overflow-wrap:anywhere}
@media (min-width:910px) and (max-height:630px){
 .tpr button.pr-view{height:clamp(214px,43dvh,266px)}
 .tpr .pr-track{margin:9px 0 12px}
 .tpr .pr-left,.tpr .pr-edit{gap:7px}
 .tpr .pr-strip{margin-top:7px}
}
@container photo (max-width:660px){
 .tpr .pr-body{grid-template-columns:1fr;gap:14px}
 .tpr .pr-edit textarea{height:112px}
 .tpr button.pr-view{height:clamp(144px,50cqw,335px)}
 .tpr .pr-nav button{font-size:13px;padding:8px}
 .tpr .pr-head .pr-nav{gap:6px}
 .tpr .pr-head .pr-nav button:not(.pr-jump) svg{display:none}
 .tpr .pr-help{display:none}
}
@container photo (max-width:355px){
 .tpr .pr-head .pr-nav button:not(.pr-jump) svg{display:inline}
 .tpr .pr-head .pr-nav button:not(.pr-jump) .pr-words,.tpr .pr-remove .pr-words{display:none}
 .tpr .pr-pair button{font-size:13px;gap:4px}
}
@media(max-width:650px){
 .tpr .pr-dialog .pr-bar{padding:6px 8px;gap:6px}
 .tpr .pr-dialog .pr-nav{gap:4px}
 .tpr .pr-dialog .pr-dialog-title{flex-basis:calc(100% - 100px)}
 .tpr .pr-dialog .pr-hint{font-size:13px}
}
`;

const paths = {
  prev:'M15 5 8 12l7 7',next:'m9 5 7 7-7 7',jump:'m5 5 7 7-7 7M18 5v14',
  note:'M5 3h14v13l-5 5H5zM14 21v-5h5M9 8h6M9 12h4',
  check:'m4 12 5 5L20 6',flag:'M5 21V4q3-2 7 0t7 0v10q-3 2-7 0t-7 0',
  pencil:'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4M4 16l4 4',
  alert:'M12 3 2 21h20zM12 10v4m0 3v.1',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  remove:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M19 5 5 19'
};

export function createPhotoReview({host,shots,onEdit,onRemove,onMarkup}) {
  const doc=host.ownerDocument;
  const el=(tag,cls,text)=>{
    const node=doc.createElement(tag);
    if(cls)node.className='pr-'+cls;
    if(text!=null)node.textContent=text;
    return node;
  };
  const icon=(name,cls)=>{
    const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    if(cls)svg.setAttribute('class','pr-'+cls);
    path.setAttribute('d',paths[name]);
    svg.append(path);
    return svg;
  };
  const button=(key,label,graphic,fn,cls,compact=false)=>{
    const b=el('button',cls);
    b.type='button';
    b.dataset.photo=key;
    b.setAttribute('aria-label',label);
    b.title=label;
    if(graphic)b.append(icon(graphic));
    if(!compact)b.append(el('span','words',label));
    b.onclick=fn;
    return b;
  };
  host.classList.add('tpr');
  host.setAttribute('role','region');
  host.setAttribute('aria-label','Screenshot review');
  host.tabIndex=-1;
  let selected,index=0,items=[];
  const titleOf=s=>s.auto?.title || s.place || 'Game screenshot';
  const hasNote=s=>!!s.note?.trim();
  const caption=(s,i)=>'Screenshot '+(i+1)+' of '+shots.length+' · '+titleOf(s);
  const head=el('div','head'),intro=el('div'),count=el('div','count'),nav=el('div','nav');
  const live=el('div','hidden');
  live.setAttribute('role','status');
  const prev=button('prev','Previous','prev',()=>select(index-1));
  const next=button('next','Next','next',()=>select(index+1));
  const jump=button('unreviewed','Next unreviewed','jump',()=>select(nextPending()),'jump');
  nav.append(prev,next,jump);
  intro.append(el('h2','','Screenshot review'),count);
  head.append(intro,nav);
  const track=el('div','track'),fill=el('span');
  track.append(fill);
  const body=el('div','body'),left=el('div','left'),edit=el('div','edit');
  const main=button('main','Enlarge screenshot',null,openZoom,'view',true),picture=el('img');
  main.append(picture);
  const bar=el('div','bar'),data=el('div','data'),place=el('span'),metrics=el('span','extra'),tools=el('div','tools');
  const zoomButton=button('zoom','Enlarge','expand',openZoom);
  const remove=button('remove','Remove','remove',()=>onRemove(index),'remove');
  remove.setAttribute('aria-label','Remove screenshot');
  tools.append(zoomButton);
  if(onMarkup)tools.append(button('markup','Mark up','pencil',()=>onMarkup(selected)));
  tools.append(remove);
  data.append(place,metrics);
  bar.append(data,tools);
  left.append(main,bar);
  const stamp=el('div','stamp'),meta=el('span'),failed=el('span','failed');
  failed.append(icon('alert'),'Check failed');
  stamp.append(meta,failed);
  const title=el('h3'),prompt=el('p','prompt');
  const field=el('label'),line=el('span','bar'),chars=el('span','extra'),note=el('textarea');
  note.dataset.photo='note';
  note.maxLength=600;
  note.rows=3;
  note.placeholder='What did you notice? What should change?';
  note.oninput=()=>{selected.note=note.value;edited();};
  chars.setAttribute('aria-hidden','true');
  line.append('Your notes',chars);
  field.append(line,note);
  const pair=el('div','pair');
  const reviewed=button('reviewed','Mark reviewed','check',()=>{setReviewed(selected,!selected.reviewed);edited();},'review');
  const flagged=button('flagged','Flag issue','flag',()=>{
    selected.flagged=!selected.flagged;
    if(selected.flagged)setReviewed(selected,true);
    edited();
  },'flag');
  pair.append(reviewed,flagged);
  edit.append(stamp,title,prompt,field,pair);
  body.append(left,edit);
  const strip=el('div','strip');
  strip.setAttribute('role','group');
  strip.setAttribute('aria-label','Choose a screenshot');
  const help=el('p','help');
  help.append(el('kbd','','← →'),' Browse screenshots  ·  ',el('kbd','','Ctrl + Enter'),' Mark reviewed and go to the next unreviewed screenshot');

  // Native dialog handles Escape, focus containment and return to the opener.
  const dialog=el('dialog','dialog'),top=el('div','bar'),bottom=el('div','bar'),pan=el('div','pan');
  const sheet=el('div','sheet'),large=el('img'),zoomTitle=el('div','dialog-title'),hint=el('div','hint');
  const browse=el('div','nav'),zoomControls=el('div','nav'),percent=el('span','percent');
  dialog.setAttribute('aria-label','Enlarged screenshot');
  zoomTitle.setAttribute('aria-live','polite');
  large.draggable=false;
  const back=button('zoom-prev','Previous screenshot','prev',()=>select(index-1),'',true);
  const forward=button('zoom-next','Next screenshot','next',()=>select(index+1),'',true);
  const minus=button('zoom-out','Zoom out','minus',()=>scaleImage(zoom/1.5),'',true);
  const plus=button('zoom-in','Zoom in','plus',()=>scaleImage(zoom*1.5),'',true);
  const fit=button('zoom-fit','Fit',null,()=>scaleImage(1));
  const close=button('close','Close','close',()=>dialog.close());
  const write=button('edit','Edit note','note',()=>{dialog.close();note.focus();});
  browse.append(back,forward);
  zoomControls.append(minus,percent,plus,fit,close);
  top.append(browse,zoomTitle,zoomControls);
  sheet.append(large);
  pan.append(sheet);
  bottom.append(hint,write);
  dialog.append(top,pan,bottom);
  host.replaceChildren(el('style','',css),head,track,body,strip,help,live,dialog);
  let zoom=1,drag=null;
  function scaleImage(level) {
    if(!dialog.open || !large.naturalWidth || !pan.clientWidth)return;
    const x=(pan.scrollLeft+pan.clientWidth/2)/pan.scrollWidth;
    const y=(pan.scrollTop+pan.clientHeight/2)/pan.scrollHeight;
    zoom=Math.max(1,Math.min(5,level));
    const ratio=large.naturalWidth/large.naturalHeight;
    const width=Math.min(pan.clientWidth,pan.clientHeight*ratio);
    large.style.width=Math.floor(width*zoom)+'px';
    percent.textContent=Math.round(zoom*100)+'%';
    minus.disabled=zoom<=1;
    plus.disabled=zoom>=5;
    sheet.style.cursor=zoom>1?'grab':'zoom-in';
    pan.scrollLeft=pan.scrollWidth*x-pan.clientWidth/2;
    pan.scrollTop=pan.scrollHeight*y-pan.clientHeight/2;
  }
  function showLarge() {
    zoomTitle.textContent=caption(selected,index);
    hint.textContent=prompt.textContent;
    large.alt=zoomTitle.textContent;
    zoom=1;
    large.style.width='100%';
    large.src=selected.url;
    if(large.complete)scaleImage(1);
  }
  large.onload=()=>scaleImage(zoom);
  const resize=new ResizeObserver(()=>scaleImage(zoom));
  dialog.onclose=()=>{resize.disconnect();large.removeAttribute('src');drag=null;};
  function openZoom() {
    dialog.showModal();
    close.focus();
    showLarge();
    resize.observe(pan);
  }
  sheet.onpointerdown=e=>{
    if(e.button!==0 || e.pointerType==='touch')return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:pan.scrollLeft,top:pan.scrollTop};
    sheet.setPointerCapture(e.pointerId);
  };
  sheet.onpointermove=e=>{
    if(!drag || e.pointerId!==drag.id || zoom===1)return;
    pan.scrollLeft=drag.left+drag.x-e.clientX;
    pan.scrollTop=drag.top+drag.y-e.clientY;
  };
  sheet.onlostpointercapture=()=>{drag=null;};
  sheet.onclick=()=>{if(zoom===1)scaleImage(2);};

  function nextPending(){
    for(let n=1;n<shots.length;n++){
      const i=(index+n)%shots.length;
      if(!shots[i].reviewed)return i;
    }
    return -1;
  }
  function thumbnail(i) {
    const shot=shots[i],b=el('button','thumb'),img=el('img'),flags=el('span','flags');
    img.alt='';
    img.loading='lazy';
    img.decoding='async';
    img.src=shot.url;
    b.type='button';
    b.dataset.photoIndex=i;
    b.append(img,flags);
    b.onclick=()=>select(i);
    return {shot,b,flags,img};
  }
  function badge(i) {
    const {shot,b,flags,img}=items[i];
    if(img.getAttribute('src')!==shot.url)img.src=shot.url;
    const parts=[caption(shot,i),shot.reviewed?'Reviewed':'Not reviewed'];
    flags.replaceChildren(el('span','number',String(i+1).padStart(2,'0')));
    if(hasNote(shot)){flags.append(icon('note'));parts.push('Has notes');}
    if(shot.auto?.failed){flags.append(icon('alert','alert'));parts.push('Check failed');}
    if(shot.flagged){flags.append(icon('flag','alert'));parts.push('Flagged');}
    if(shot.reviewed)flags.append(icon('check','ok'));
    b.title=parts.join(' · ');
    b.setAttribute('aria-label',b.title);
  }
  function updateStatus(){
    const total=shots.length,n=shots.filter(s=>s.reviewed).length;
    const notes=shots.filter(hasNote).length,flags=shots.filter(s=>s.flagged).length,failures=shots.filter(s=>s.auto?.failed).length;
    const summary=[n+' of '+total+' reviewed',notes+(notes===1?' note':' notes'),flags+' flagged'];
    if(failures)summary.push(failures+(failures===1?' failed check':' failed checks'));
    count.textContent=summary.join(' · ');
    count.classList.toggle('pr-done',n===total);
    fill.style.width=n/total*100+'%';
    chars.textContent=note.value.length+' / 600';
    jump.disabled=nextPending()===-1;
    for(const [control,pressed,yes,no] of [[reviewed,!!selected.reviewed,'Reviewed','Mark reviewed'],[flagged,!!selected.flagged,'Flagged','Flag issue']]){
      control.setAttribute('aria-pressed',String(pressed));
      control.lastElementChild.textContent=pressed?yes:no;
      control.title=pressed?(control===reviewed?'Mark unreviewed':'Remove flag'):no;
    }
  }
  function edited(){
    badge(index);
    updateStatus();
    onEdit(selected);
  }
  function select(i){
    if(i<0 || i>=shots.length)return;
    const fromStrip=strip.contains(doc.activeElement);
    index=i;
    selected=shots[i];
    const {auto,time,metrics:m}=selected;
    title.textContent=titleOf(selected);
    prompt.textContent=auto?.prompt || 'Check the screenshot and note anything that needs to change.';
    meta.textContent=['Photo '+(i+1)+' / '+shots.length,auto?.step!=null?'Step '+auto.step:'',time].filter(Boolean).join(' · ');
    failed.hidden=!auto?.failed;
    picture.alt=caption(selected,i);
    picture.src=selected.url;
    place.textContent=selected.place && selected.place!==title.textContent?selected.place:'';
    metrics.textContent=[m?.fps!=null?m.fps+' FPS':'',m?.worst!=null?Math.round(m.worst)+' ms longest gap':''].filter(Boolean).join(' · ');
    data.hidden=!place.textContent && !metrics.textContent;
    if(note.value!==(selected.note||''))note.value=selected.note||'';
    items.forEach(({b},j)=>{
      b.tabIndex=i===j?0:-1;
      b.setAttribute('aria-current',String(i===j));
    });
    const b=items[i].b;
    if(fromStrip)b.focus({preventScroll:true});
    const dx=b.getBoundingClientRect().left-strip.getBoundingClientRect().left;
    if(dx<4 || dx+b.offsetWidth>strip.clientWidth-4)strip.scrollLeft+=dx+(b.offsetWidth-strip.clientWidth)/2;
    const trigger=doc.activeElement;
    back.disabled=prev.disabled=i===0;
    forward.disabled=next.disabled=i===shots.length-1;
    updateStatus();
    if(dialog.open)showLarge();
    else live.textContent=picture.alt+(auto?.failed?' · Check failed':'');
    if(trigger?.disabled)(dialog.open?close:main).focus({preventScroll:true});
  }
  host.onkeydown=e=>{
    if(!shots.length || e.altKey || e.isComposing)return;
    if(!dialog.open && (e.ctrlKey||e.metaKey) && e.key==='Enter'){
      e.preventDefault();
      if(e.repeat)return;
      if(!selected.reviewed){setReviewed(selected,true);edited();}
      const following=nextPending();
      if(following>=0)select(following);
      else live.textContent='All screenshots reviewed.';
      return;
    }
    if(e.target===note || e.ctrlKey || e.metaKey || e.shiftKey)return;
    if(e.key==='ArrowLeft')select(index-1);
    else if(e.key==='ArrowRight')select(index+1);
    else if(e.key==='Home')select(0);
    else if(e.key==='End')select(shots.length-1);
    else if(dialog.open && ['+','=','-','0'].includes(e.key))scaleImage(e.key==='0'?1:e.key==='-'?zoom/1.5:zoom*1.5);
    else return;
    e.preventDefault();
  };
  function refresh(){
    host.hidden=!shots.length;
    if(items.length!==shots.length || items.some(({shot},i)=>shots[i]!==shot)){
      items=shots.map((_,i)=>thumbnail(i));
      strip.replaceChildren(...items.map(x=>x.b));
    }
    if(!shots.length){
      if(dialog.open)dialog.close();
      selected=null;
      index=0;
      picture.removeAttribute('src');
      note.value='';
      return;
    }
    items.forEach((_,i)=>badge(i));
    const keep=shots.indexOf(selected);
    select(keep<0?Math.min(index,shots.length-1):keep);
  }
  function focus(i=0) {
    refresh();
    if(!shots.length)return;
    select(Math.max(0,Math.min(i,shots.length-1)));
    host.focus({preventScroll:true});
    host.scrollIntoView({block:'start'});
  }
  refresh();
  return {refresh,focus};
}
