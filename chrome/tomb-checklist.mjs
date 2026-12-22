// Keep the route in walking order. The report gets a snapshot of the same
// instructions the tester saw, without references to the game or the DOM.
const route = [
  ['Getting started', [
    ['Welcome & labels', 'Try a wrong teacher code, then clear it. Start with numbers, or use your teacher code to check names.'],
    ['Entrance & FPS', 'Walk down the stairs and turn as you enter. Watch FPS. Choose Flag pause after a freeze or long load.'],
    ['Screenshot & note', 'Press P while playing. Check the preview, add a note and save. Confirm the game responds again.']
  ]],
  ['Antechamber', [
    ['Two beds', 'Inspect both beds. Check for a stray white base or floating labels. In number mode, look for Carter 73 and a Find number.'],
    ['Study controls', 'Drag to turn a find, scroll to zoom and drag with the right button to pan. Reset, write a note, close and reopen it.'],
    ['Painted chest', 'Open Carter 21. Watch the lid lift and three pairs of sandals appear. Note any delay or missing pair.'],
    ['Sandal notes', 'Choose pairs 3, 1, then 2. Write a different note for each. Check that the remaining choices return after each pick.'],
    ['Chariot parts', 'Collect the basket and both wheels for the outdoor workshop. Check that each part gets its own entry.']
  ]],
  ['Annexe', [
    ['Annexe doorway', 'Walk through the low doorway while standing. Try the opposite edge on the way back. Check for snags or early room changes.'],
    ['Headrest box', 'Open Carter 403. Look for four headrests rising from inside the box before they spread apart.'],
    ['Headrest notes', 'Pick the four headrests in any order. Rotate, zoom and note each one. Confirm collected choices stay gone.']
  ]],
  ['Burial chamber', [
    ['Small finds', 'Click just beside the silver trumpet, then directly on its insert. Check they open separately as the two parts of Carter 175.'],
    ['Treasury gate', 'Look beside the packed shrine for a stray black strip. Try the Treasury passage. It should stay locked until you collect all four shrines.'],
    ['Move the shrine', 'Move the shrine outside. Check that the opening prompt is visible and no large panel or arrival message covers the view.']
  ]],
  ['Outdoor clearing', [
    ['Four shrines', 'Open the shrines. Select each of the four icons, write one shared note and collect all four to unlock the Treasury.'],
    ['Stone case', 'Inspect the stone sarcophagus and its lid. Zoom and pan along its side. Open it to reveal the outer coffin.'],
    ['Outer coffin', 'Zoom in on Carter 253. Look for crisp carved lines. Save a note and watch the lid move clear of the next coffin.'],
    ['Middle coffin', 'Inspect the colored bands on Carter 254. Add a different note and open it. Check the next layer is intact.'],
    ['Mask & regalia', 'Open the innermost coffin. Study and collect the mask and the crook and flail separately. Check both observations are saved.'],
    ['Horse & chariot', 'Fit the basket and wheels outside. Study and collect the chariot. Watch the horse pull it until the mount button appears.']
  ]],
  ['Treasury', [
    ['Canopy & figures', 'Return through the burial chamber and enter the Treasury. Inspect the canopy and all four goddesses before opening it.'],
    ['Wooden shrine', 'Turn the inner wooden shrine. Look for stray floating pieces or other layers blocking the view. Open it.'],
    ['Calcite chest', 'Inspect the chest and lid for holes or broken surfaces. Lift the lid and watch the four heads rise.'],
    ['Four stoppers', 'Collect all four heads as one entry. Then collect the chest, wooden shrine and canopy in that order. Check each note.']
  ]],
  ['Collection review', [
    ['Pixel book', 'Press B. Reopen the box contents and both coffins. Compare their notes and zoom in. Check the shrines share one note.'],
    ['Return trip', 'Return to the Antechamber and watch FPS while moving. Check for any wait when revisiting a room.']
  ]],
  ['Outdoor games', [
    ['Throwing sticks', 'Record the sticks and two guardians in the Antechamber, a shield in the Annexe, and the Anubis shrine and seven shabtis in the Treasury. Visit both stations.'],
    ['Throwing-stick practice', 'Aim and release a charged throw. Clear all six pots on the left and reset them.'],
    ['Mummy crowd', 'At the left range, choose eight wandering mummies. Knock down all eight and the seven shabtis and wait for them to get up and applaud. Try Play again.'],
    ['Pot speed run', 'Visit the right course. Hit six pots, jump both hurdles, crouch under the roof, climb the steps, weave and jump the gap. Cross the finish line and check the time.'],
    ['Stop the mummy', 'Let the runner reach you once. Retry from the raised line. Stop waves of one, two and three runners using only sideways movement. Check the win, then play again and exit.']
  ]]
];

const styles = `
#route {
  flex:0 0 min(82vw,clamp(236px,18.5vw,270px)); min-width:0; min-height:0; height:100%;
  display:flex; flex-direction:column; background:#0b2630; color:#fff3db;
  border-right:1px solid #42636a; font:13px/1.4 system-ui,sans-serif;
}
#route button {font:inherit; font-weight:650; color:inherit; cursor:pointer; padding:0}
#route button:focus-visible {outline:2px solid #86ece5; outline-offset:-2px}
#route-toggle {
  display:flex; justify-content:space-between; align-items:center; gap:8px; width:100%;
  min-height:40px; border:0; border-radius:0; background:transparent;
}
#route-toggle .route-name {font:22px/1.15 Georgia,serif; margin-left:13px}
#route-toggle .route-arrow {
  display:grid; place-items:center; margin-right:9px; width:28px; height:28px;
  background:#1c414b; color:#ffd080; border:1px solid #4a6970; border-radius:7px;
}
#route-toggle .route-arrow::before {
  content:""; width:7px; height:7px; border-top:2px solid; border-left:2px solid;
  transform:translateX(2px) rotate(-45deg);
}
#route-toggle:hover .route-arrow {border-color:#ffd080}
#route[data-collapsed] {flex-basis:40px}
#route[data-collapsed] #route-toggle {height:100%; flex-direction:column-reverse; justify-content:flex-end; gap:12px}
#route[data-collapsed] .route-name {writing-mode:vertical-rl; margin:0; font:600 14px system-ui,sans-serif; letter-spacing:.04em}
#route[data-collapsed] .route-arrow {margin:7px 0 0}
#route[data-collapsed] .route-arrow::before {transform:translateX(-2px) rotate(135deg)}
#route-panel {display:flex; flex-direction:column; min-height:0; flex:1}
#route-panel[hidden] {display:none}
#route-progress {flex:none; padding:0 13px 10px; border-bottom:1px solid #34545d; font-size:12px; color:#c9dddc; font-variant-numeric:tabular-nums}
#route-count {font-weight:700; color:#fff3db}
#route-issues {float:right}
#route-issues[data-flagged] {color:#ffb69d}
#route-meter {height:4px; border-radius:4px; margin-top:7px; overflow:hidden; background:#35545b}
#route-meter span {display:block; height:100%; background:#ffd080}
#route-list {min-height:0; flex:1; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:#63878b transparent; padding:0 8px 10px}
#route-list h3 {font:700 11px/1.35 system-ui,sans-serif; letter-spacing:.1em; text-transform:uppercase; margin:14px 6px 5px; color:#9bc3c3}
#route .route-task {border:1px solid transparent; border-radius:9px}
#route .route-title {
  display:flex; align-items:center; gap:8px; width:100%; min-height:33px; padding:5px 6px;
  text-align:left; border:0; background:transparent; border-radius:8px; color:#e4efea;
}
#route .route-title:hover {background:#153b46}
#route .route-badge {display:grid; place-items:center; flex:0 0 21px; height:21px; border-radius:50%; border:1px solid #63838a; color:#c9dddc; font:650 11px/1 system-ui,sans-serif}
#route .route-task[aria-current] {background:#163b45; border-color:#b08e59}
#route .route-task[aria-current] .route-title {color:#ffd080}
#route .route-task[aria-current] .route-badge {background:#ffd080; border-color:#ffd080; color:#241c11}
#route .route-task:is([data-status=Done],[data-status=Captured]) .route-badge {background:#164e47; border-color:#72bca9; color:#aeefdb; font-size:14px}
#route .route-task[data-status=Issue] .route-badge {background:#572f2a; border-color:#e49676; color:#ffc8ac; font-size:14px}
#route-guidance {padding:0 9px 9px}
#route-detail {color:#e1eeee; font-size:13px; line-height:1.42; margin:0 0 9px}
#route-actions {display:grid; grid-template-columns:1fr 1fr; gap:6px}
#route-actions button {background:#0d2932; border:1px solid #678891; border-radius:6px; min-height:32px; font-size:12px; white-space:nowrap}
#route-actions #route-done {background:#ffd080; border-color:#ffd080; color:#241c11}
#route-actions #route-issue {color:#ffc1a6}
#route-actions button[aria-pressed=true] {border-color:currentColor}
#route-actions button:focus-visible {outline-offset:2px}
#route-complete {margin:10px 0 0; padding:9px; background:#164e47; border-radius:8px; color:#e1fff0}
@media(max-height:340px) {
  #route-toggle {min-height:33px}
  #route-progress {padding-bottom:5px}
  #route-list h3 {margin-top:6px}
}
`;

export function createChecklist({host,automatic=false, onChange=()=>{}, onResize=()=>{}, focusGame=()=>{}}) {
  const doc=host.ownerDocument;
  const tasks=[], views=[];
  let active=0;
  const make=(parent,tag,attrs={},text='')=>{
    const node=doc.createElement(tag);
    for(const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
    node.textContent=text;
    parent.append(node);
    return node;
  };
  host.setAttribute('aria-label','Playtest checklist');
  make(host,'style',{},styles);
  const toggle=make(host,'button',{id:'route-toggle',type:'button','aria-controls':'route-panel'});
  make(toggle,'span',{class:'route-name'},'Checklist');
  make(toggle,'span',{class:'route-arrow','aria-hidden':'true'});
  const panel=make(host,'div',{id:'route-panel'});
  const progress=make(panel,'div',{id:'route-progress',role:'status','aria-atomic':'true'});
  const count=make(progress,'span',{id:'route-count'});
  const issues=make(progress,'span',{id:'route-issues'});
  const meter=make(make(progress,'div',{id:'route-meter','aria-hidden':'true'}),'span');
  const list=make(panel,'div',{id:'route-list'});
  const complete=make(list,'div',{id:'route-complete',role:'status'},'All checked. Select a task to change its result.');
  const guidance=doc.createElement('div');
  guidance.id='route-guidance';
  const instruction=make(guidance,'p',{id:'route-detail'});
  const actions=make(guidance,'div',{id:'route-actions'});
  const done=make(actions,'button',{id:'route-done',type:'button'});
  const issue=make(actions,'button',{id:'route-issue',type:'button'});

  const autoLabels={1:'Valley start',3:'Antechamber',5:'Rotate & zoom',7:'Three sandal pairs',11:'Headrest studies'};
  for(const [area,steps] of route){
    make(list,'h3',{},area);
    for(const [original,detail] of steps){
      const i=tasks.length;
      const title=automatic?(autoLabels[i+1]||original):original;
      tasks.push({title,detail:automatic?'':detail,status:'Unchecked'});
      const row=make(list,'div',{class:'route-task'});
      const button=make(row,'button',{type:'button',class:'route-title'});
      const badge=make(button,'span',{class:'route-badge','aria-hidden':'true'});
      make(button,'span',{},title);
      if(automatic){
        button.setAttribute('aria-disabled','true');
        button.tabIndex=-1;
        button.style.cursor='default';
      }else button.onclick=()=>select(i);
      views.push({row,button,badge});
    }
  }

  function select(index){
    const old=views[active];
    old?.row.removeAttribute('aria-current');
    old?.button.setAttribute('aria-expanded','false');
    old?.button.removeAttribute('aria-describedby');
    active=index;
    if(index<0){
      guidance.remove();
      list.scrollTop=0;
      return;
    }
    const {row,button}=views[index],{detail,status}=tasks[index];
    row.setAttribute('aria-current','step');
    button.setAttribute('aria-expanded','true');
    button.setAttribute('aria-describedby','route-detail');
    instruction.textContent=automatic?'Taking screenshots for review…':detail;
    actions.hidden=automatic;
    done.textContent=status==='Done'?'Undo done':'✓ Done';
    issue.textContent=status==='Issue'?'Clear issue':'Flag issue';
    done.setAttribute('aria-pressed',String(status==='Done'));
    issue.setAttribute('aria-pressed',String(status==='Issue'));
    row.append(guidance);
    // Scroll the list only. Scrolling the parent would move the captured game.
    const view=list.getBoundingClientRect(), item=row.getBoundingClientRect();
    if(item.top<view.top||item.bottom>view.bottom) list.scrollTop+=item.top-view.top-5;
  }

  function update(index){
    const {row,button,badge}=views[index], {status,title}=tasks[index];
    row.setAttribute('data-status',status);
    button.setAttribute('aria-label',title+', '+status);
    button.setAttribute('aria-expanded','false');
    badge.textContent=(status==='Done'||status==='Captured')?'✓':status==='Issue'?'!':String(index+1);
  }

  function summarize(){
    const checked=tasks.filter(t=>t.status!=='Unchecked'&&t.status!=='Running').length;
    const flagged=tasks.filter(t=>t.status==='Issue').length;
    count.textContent=checked+' of '+tasks.length+(automatic?' tested':' checked');
    issues.textContent=flagged+' issue'+(flagged===1?'':'s');
    issues.toggleAttribute('data-flagged',flagged>0);
    meter.style.width=(100*checked/tasks.length)+'%';
    if(automatic)complete.textContent='Test finished. Review the screenshots next.';
    complete.hidden=checked!==tasks.length;
  }

  function mark(result,event){
    if(active<0)return;
    const task=tasks[active];
    task.status=task.status===result?'Unchecked':result;
    update(active);
    summarize();
    let next=active;
    if(task.status!=='Unchecked'){
      next=tasks.findIndex((t,i)=>i>active&&t.status==='Unchecked');
      if(next<0) next=tasks.findIndex(t=>t.status==='Unchecked');
    }
    select(next);
    onChange({title:task.title,status:task.status});
    if(event.detail)focusGame();
    else (views[next]?.button||toggle).focus({preventScroll:true});
  }

  function collapse(value){
    host.toggleAttribute('data-collapsed',value);
    panel.hidden=value;
    toggle.setAttribute('aria-expanded',String(!value));
    toggle.setAttribute('aria-label',(value?'Show':'Hide')+' checklist');
    if(!value)select(active);
    onResize();
  }

  done.onclick=event=>mark('Done',event);
  issue.onclick=event=>mark('Issue',event);
  toggle.onclick=event=>{
    collapse(!panel.hidden);
    if(event.detail)focusGame();
  };
  host.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();focusGame();}
  });
  tasks.forEach((_,i)=>update(i));
  summarize();
  const narrow=doc.defaultView.matchMedia('(max-width: 840px)');
  collapse(narrow.matches);
  narrow.addEventListener('change',event=>{
    if(event.matches&&!panel.hidden)collapse(true);
  });
  return {
    visit(n,status,error='',result){
      if(!automatic)return;
      const i=n-1;
      Object.assign(tasks[i],{status,error});
      if(result)tasks[i].result=result;
      update(i);summarize();select(i);
    },
    describe(text){
      if(automatic && active>=0){instruction.textContent=text;tasks[active].detail=text;}
    },
    current:()=>tasks[active]?.title||'Checklist complete',
    rows:()=>tasks.map(task=>({...task}))
  };
}
