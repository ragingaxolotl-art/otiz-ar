// Keep the source JPEG intact so undo and later edits redraw from the original.
export async function markPhoto(shot,onSave){
  const original=shot.original||shot.blob;
  const image=await createImageBitmap(original);
  const dialog=document.createElement('dialog');
  dialog.id='markup';
  dialog.setAttribute('aria-label','Mark up your screenshot');
  dialog.innerHTML=`<div class="mark-bar">
    <div id="mark-tools" role="group" aria-label="Drawing tool"><button data-mark="pen" aria-pressed="true">Pen</button><button data-mark="arrow" aria-pressed="false">Arrow</button><button data-mark="text" aria-pressed="false">Text</button></div>
    <select aria-label="Mark color" id="mark-color"><option value="#ffdf56">Yellow</option><option value="#ff736a">Red</option><option value="#68f5fa">Blue</option><option value="#ffffff">White</option></select>
    <button id="mark-undo">Undo</button><button id="mark-clear">Clear</button>
    <div class="mark-end"><button id="mark-cancel">Cancel</button><button class="primary" id="mark-save">Save marks</button></div>
  </div>
  <div class="mark-bar"><input id="mark-input" aria-label="Label text" hidden placeholder="Type a label, then click the photo" maxlength="90"><span id="mark-message" role="status"></span></div>
  <div id="mark-area"><canvas tabindex="0" aria-label="Screenshot. Use the arrow keys to position a label and Enter to place it."></canvas></div>`;
  document.body.append(dialog);
  const find=id=>dialog.querySelector('#mark-'+id);
  const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
  const msg=find('message'),input=find('input'),save=find('save'),tools=dialog.querySelectorAll('[data-mark]');
  const ops=[...(shot.marks||[])];
  const w=canvas.width=image.width,h=canvas.height=image.height;
  const unit=Math.max(.6,w/1100);
  let mode='pen',stroke=null,saving=false,point=null;
  function resize(){
    const area=find('area');
    const scale=Math.min(area.clientWidth/w,area.clientHeight/h);
    canvas.style.width=Math.floor(w*scale)+'px';
    canvas.style.height=Math.floor(h*scale)+'px';
  }
  function line(op){
    const {points}=op,[x,y]=points[0],[ex,ey]=points.at(-1);
    ctx.beginPath();ctx.moveTo(x,y);
    if(op.type==='arrow'){
      ctx.lineTo(ex,ey);
      const angle=Math.atan2(ey-y,ex-x),len=Math.min(19*unit,Math.hypot(ex-x,ey-y)*.5);
      for(const a of [angle-.52,angle+.52]){ctx.moveTo(ex,ey);ctx.lineTo(ex-Math.cos(a)*len,ey-Math.sin(a)*len);}
    }else{
      for(const [px,py] of points)ctx.lineTo(px,py);
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle='#11252e';ctx.lineWidth=7*unit;ctx.stroke();
    ctx.strokeStyle=op.color;ctx.lineWidth=4*unit;ctx.stroke();
  }
  function label({x,y,text,color}){
    ctx.font='bold '+Math.round(21*unit)+'px system-ui,sans-serif';
    const lines=[];
    let current='';
    for(const ch of text){
      if(ctx.measureText(current+ch).width>w*.58){lines.push(current);current='';}
      current+=ch;
    }
    lines.push(current);
    const width=Math.max(...lines.map(s=>ctx.measureText(s).width))+18*unit,height=(lines.length*28+8)*unit;
    const left=Math.min(x,w-width),top=Math.min(y,h-height);
    ctx.fillStyle='#071923ee';ctx.fillRect(left,top,width,height);
    ctx.fillStyle=color;ctx.textBaseline='top';
    lines.forEach((s,i)=>ctx.fillText(s,left+9*unit,top+(6+28*i)*unit));
  }
  function draw(){
    ctx.drawImage(image,0,0);
    for(const op of stroke?[...ops,stroke]:ops)op.type==='text'?label(op):line(op);
    if(point){
      ctx.strokeStyle='white';ctx.lineWidth=2;ctx.strokeRect(point[0]-5,point[1]-5,10,10);
    }
    find('undo').disabled=find('clear').disabled=!ops.length;
  }
  function choose(tool){
    mode=tool;
    for(const b of tools)b.setAttribute('aria-pressed',String(b.dataset.mark===mode));
    input.hidden=mode!=='text';
    msg.textContent=mode==='text'?'Click the photo to place your label.':mode==='arrow'?'Drag toward the problem.':'Draw on the photo with your mouse or finger.';
    if(!input.hidden)input.focus();
    point=null;
    draw();
  }
  function coords(e){
    const r=canvas.getBoundingClientRect();
    return [Math.round(Math.max(0,Math.min(w,(e.clientX-r.left)*w/r.width))),Math.round(Math.max(0,Math.min(h,(e.clientY-r.top)*h/r.height)))];
  }
  function place([x,y]){
    const text=input.value.trim();
    if(!text){msg.textContent='Type the text first, then click the photo.';input.focus();return;}
    ops.push({type:'text',text,x,y,color:find('color').value});
    point=null;input.value='';msg.textContent='Label placed. Type another or save your marks.';draw();
  }
  for(const b of tools)b.onclick=()=>choose(b.dataset.mark);
  input.onkeydown=e=>{if(e.key==='Enter'){canvas.focus();point=[w*.25,h*.25];draw();msg.textContent='Move with the arrow keys. Press Enter to place.';}};
  canvas.onkeydown=e=>{
    if(mode!=='text')return;
    if(e.key==='Enter'&&point){e.preventDefault();place(point);return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    point??=[w*.25,h*.25];
    const i=['ArrowLeft','ArrowRight'].includes(e.key)?0:1;
    point[i]=Math.min(i?h-10:w-10,Math.max(0,point[i]+(['ArrowRight','ArrowDown'].includes(e.key)?10:-10)));
    draw();
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||saving)return;
    if(mode==='text')return place(coords(e));
    canvas.setPointerCapture(e.pointerId);
    stroke={type:mode,color:find('color').value,points:[coords(e)]};draw();
  };
  canvas.onpointermove=e=>{
    if(!stroke||!canvas.hasPointerCapture(e.pointerId))return;
    if(mode==='arrow')stroke.points.length=1;
    stroke.points.push(coords(e));draw();
  };
  canvas.onpointerup=e=>{
    if(!stroke||!e.isPrimary)return;
    stroke.points.push(coords(e));ops.push(stroke);stroke=null;draw();
  };
  canvas.onpointercancel=()=>{stroke=null;draw();};
  find('undo').onclick=()=>{ops.pop();draw();};
  find('clear').onclick=()=>{ops.length=0;draw();};
  find('cancel').onclick=()=>dialog.close();
  save.onclick=async()=>{
    if(input.value.trim()){choose('text');msg.textContent='Place the label on the photo or clear it before saving.';return;}
    point=null;stroke=null;draw();
    saving=true;save.disabled=true;
    const blob=ops.length?await new Promise(done=>canvas.toBlob(done,'image/jpeg',.93)):original;
    if(!dialog.open)return;
    if(!blob){msg.textContent='Could not save. Try again.';saving=false;save.disabled=false;return;}
    URL.revokeObjectURL(shot.url);
    Object.assign(shot,{original,marks:ops,blob,url:URL.createObjectURL(blob)});
    dialog.close();onSave(shot);
  };
  const observer=new ResizeObserver(resize);
  dialog.onclose=()=>{observer.disconnect();dialog.remove();image.close();};
  dialog.showModal();choose('pen');resize();observer.observe(find('area'));
}
