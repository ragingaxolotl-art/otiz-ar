// The self-test starts in the Valley, after the benchmark has entered
// landscape mode. Use the game's movement, inspection and collection paths.
export async function tourEntry({g,doc,step,wait,delay,shot,pick,click}){
  const byId=id=>doc.getElementById(id);
  const collected=id=>g.collection.collected.includes(id);
  const stop=()=>{
    const [,,,heading,tilt]=g.position();
    g.steer(heading,tilt,0);
  };
  async function walk(heading,tilt,until,message,run=false){
    try{
      await wait(()=>{
        if(until())return true;
        // The game clears movement on blur. Resume when the tour resumes.
        g.steer(heading,tilt,1,0,run);
        return false;
      },message,15000);
    }finally{stop();}
  }
  async function arrive(room){
    await wait(()=>!g.movingRoom&&g.room===room,'Could not enter '+room,90000);
  }
  async function approach(id){
    g.visitExhibit(id);
    await wait(()=>!g.movingRoom,'Could not approach '+id,90000);
  }
  async function collect(id){
    if(g.held?.def.id!==id)throw Error('Unexpected object instead of '+id);
    click('study-collect');
    await wait(()=>collected(id)&&g.held?.def.id!==id,'Could not collect '+id,5000);
  }
  async function openBox(id){
    const box=await pick(id);
    click('study-collect');
    if(id==='headrest-cabinet'){
      // The animation clock stops waiting for files on slow connections.
      await wait(()=>box.cabinet.items.every(item=>item.ready),'Headrests did not load',31000);
      let first;
      box.cabinet.root.traverse(node=>{
        if(node.userData.cabinetItem==='headrest-blue')first=node;
      });
      await wait(()=>box.cabinet.revealed||first?.visible&&first.position.y>.67,'Headrests did not rise');
      await shot('Headrests rising','Do the headrests rise from inside the tray and clear its rim?');
    }
    await wait(()=>collected(id)&&box.cabinet.revealed,'Box contents did not appear');
  }
  async function contents(id,order,views){
    const box=g.held;
    if(box?.def.id!==id||!box.cabinet)throw Error('No open '+id);
    await wait(()=>box.cabinet.revealed&&collected(id),'Choices unavailable in '+id,7000);
    for(const number of order){
      const item=box.cabinet.items[number-1];
      g.chooseHeadrest(item.id);
      await wait(()=>g.held?.def.id===item.id&&!g.held.loadingDetail,'Could not inspect '+item.id);
      if(views[number]){
        g.lookBy(35,14);
        g.zoom(-100);
        await shot(...views[number]);
      }
      await collect(item.id);
    }
    if(!box.cabinet.empty||g.held)throw Error('Box still open after the last choice');
  }
  async function doorway(enter){
    const from=enter?'antechamber':'annexe',to=enter?'annexe':'antechamber';
    if(g.room!==from){g.visit(from);await arrive(from);}
    // Enter near one jamb and leave near the other, both while standing.
    const heading=enter?Math.PI:0;
    if(enter)g.reset(5.34,-3,.6,heading,-.43);
    else g.reset(6.2,-1.48,-.22,heading,-.12);
    await walk(heading,enter?-.43:-.12,()=>g.movingRoom||g.room===to,'Stopped at the Annexe doorway');
    await arrive(to);
  }

  await step(1,async()=>{
    await arrive('outside');
    await shot('Valley start','Is the entrance visible and are the controls readable? The welcome form needs a manual check.');
  });
  await step(2,async()=>{
    await walk(Math.PI,-.55,()=>g.movingRoom||g.room==='corridor','Stopped on the entrance stairs');
    await arrive('corridor');
    g.steer(Math.PI,-.15,0);
    await shot('Entrance corridor','Look for missing walls or a long pause as the first rooms load.');
    await walk(Math.PI,-.15,()=>g.room==='antechamber','Stopped in the corridor',true);
    g.lookBy(-85,25);
  });
  await step(3,async()=>{
    if(g.room!=='antechamber'){g.visit('antechamber');await arrive('antechamber');}
    g.steer(Math.PI+.18,-.18,0);
    await delay(150);
    await shot('Antechamber capture','Can you see the whole game and its prompts? Try the manual screenshot editor separately.');
  });
  await step(4,async()=>{
    try{
      await pick('funerary-bed');
      await shot('First bed','Look for a Find number, a stray white base or labels floating over the bed.');
      g.putBack();
      await pick('funerary-bed-ai');
      await shot('Cow-headed bed','Is the second bed distinct and labeled Carter 73?');
    }finally{g.putBack();}
  });
  await step(5,async()=>{
    try{
      await pick('funerary-bed-ai');
      g.lookBy(92,20);
      g.zoom(-105);
      await shot('Bed turned and enlarged','Compare the angle and scale. Are the details and notes controls clear?');
      click('reset-view');
    }finally{g.putBack();}
  });
  await step(6,async()=>{
    await openBox('painted-chest');
    await shot('Painted chest open','Can you see the lifted lid and three separate pairs of sandals?');
  });
  await step(7,async()=>{
    await contents('painted-chest',[3,1,2],{
      3:['Strapped sandals','Does the third pair open on its own with a readable study panel?'],
      1:['Decorated sandals','Check the first pair for missing surface detail or overlapping sandals.'],
      2:['Beaded sandals','Does the last pair have a separate label and a way to resume?']
    });
  });
  await step(8,async()=>{
    const previews=[];
    for(const [id,title] of [['chariot-basket','Chariot basket'],['chariot-left-wheel','Left wheel'],['chariot-right-wheel','Right wheel']]){
      try{
        const part=await pick(id);
        // The loader installs releaseOriginal only after swapping in every full mesh.
        const preview=!part.releaseOriginal;
        if(preview)previews.push(title);
        // The wheel meshes face the axle. Turn the spokes toward the camera.
        if(id!=='chariot-basket')g.lookBy(id==='chariot-left-wheel'?165:-180,12);
        const prompt=id==='chariot-basket'?'Check the seat and axle before assembly.':'Can you see the spokes and hub? Compare the wheel labels.';
        await shot(title,preview?'Only the walking model loaded. '+prompt:prompt,preview);
        await collect(id);
      }finally{g.putBack();}
    }
    // Keep the workshop playable even if a close-up download failed.
    if(previews.length)throw Error('Full chariot detail unavailable for '+previews.join(', ')+'.');
    return 'Basket and both wheels opened in full detail';
  });
  await step(9,async()=>{
    await doorway(true);
    await shot('Annexe entrance','Look for clipping, a black screen or an awkward landing after the doorway.');
  });
  await step(10,async()=>{
    await openBox('headrest-cabinet');
    await shot('Headrest choices','Can you distinguish all four floating choices above the open cabinet?');
  });
  await step(11,async()=>{
    await contents('headrest-cabinet',[4,2,1,3],{
      4:['Folding headrest','Can you see the crossed frame and a separate study page?'],
      3:['Ivory headrest','Check the carved figures and the final collection button.']
    });
    await doorway(false);
  });
  await step(12,async()=>{
    try{
      await approach('silver-trumpet');
      // Exercise the same small-target tolerance as a click 12 CSS px low.
      g.pickup({x:0,y:-24/g.renderer.domElement.clientHeight});
      if(g.held?.def.id!=='silver-trumpet')throw Error('Missed the thin trumpet');
      await wait(()=>!g.held.loadingDetail,'Trumpet detail did not load');
      await shot('Silver trumpet','Is Carter 175 part 1 visible without the wooden insert?');
      await collect('silver-trumpet');
      await pick('silver-trumpet-core');
      await shot('Wooden insert','Compare the painted insert and its part 2 label with the silver trumpet.');
      await collect('silver-trumpet-core');
    }finally{g.putBack();}
  });
  await step(13,async()=>{
    try{
      g.visit('burial');
      await arrive('burial');
      g.reset(-.6,-6.05,.6,Math.PI/2,-.3);
      await shot('Packed shrine passage','Is there a stray black strip beside the packed shrine?');
      g.reset(-4.55,-6.30,0,0,0);
      await walk(0,0,()=>g.movingRoom||byId('toast').textContent.includes('shrines outside'),'Treasury gate gave no prompt');
      if(g.movingRoom||g.room!=='burial')throw Error('Treasury opened before the shrines');
      g.steer(-1.1,-.19,0);
      await shot('Treasury locked','Does the prompt explain how to unlock the Treasury?');
    }finally{
      stop();
      if(!g.movingRoom){
        g.visit('burial');
        await arrive('burial');
      }
    }
  });
}
