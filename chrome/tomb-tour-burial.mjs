// Follow the same opening and collection gates as the player. Study pages
// stay blank so the tester can add observations when reviewing the pictures.
export async function tourBurial({g,doc,step,wait,delay,shot,pick,click}){
  const $=id=>doc.getElementById(id);
  const collection=g.collection;
  const has=id=>collection.collected.includes(id);
  const shrines=['207','237','238','239'].map(n=>'burial-shrine-'+n+'-ai');
  const ready=id=>$(id)&&!$(id).hidden&&!$(id).disabled;
  function requireState(value,message){
    if(!value)throw Error(message);
  }
  async function visit(room){
    requireState(!collection.busy&&!g.held,'Finish the current activity before changing rooms.');
    g.visit(room);
    await wait(()=>!g.movingRoom,'The trip to the '+room+' did not finish.',90000);
    requireState(g.room===room,'The '+room+' did not open.');
    await delay(140);
  }
  async function layerAction(stage){
    requireState(collection.stage===stage&&!collection.busy,'The previous burial layer is still closed.');
    await wait(()=>collection.nextLayer&&ready('collection-action'),'The next burial layer is out of reach.',4500);
    click('collection-action');
  }
  async function study(){
    await wait(()=>$('layer-study')&&ready('open-layer'),'The study model did not finish loading.',60000);
    await delay(260);
  }
  // Record a missing painting after collecting the layer. A failed or slow
  // image must not strand the rest of the route behind a closed coffin.
  async function artwork(status){
    try{await wait(()=>status()!=='loading','Artwork still loading',15000);}
    catch(error){if(error.name==='AbortError')throw error;return false;}
    return status()==='detail';
  }
  async function finishLayer(index,id){
    await wait(()=>collection.stage===index+1&&!collection.busy,'The next layer did not appear.',55000);
    requireState(has(id),'The opened layer is missing from the Pixel book.');
  }

  await step(14,async()=>{
    if(g.room!=='burial'||!collection.nextLayer)await visit('burial');
    await layerAction(0);
    await wait(()=>!g.movingRoom&&!collection.busy,'The outdoor clearing did not load.',120000);
    requireState(g.placed&&g.room==='outside','The packed shrine did not reach the clearing.');
    await wait(()=>collection.nextLayer&&ready('collection-action'),'No opening prompt appeared.',5000);
    await shot('The shrine in the clearing','Can you see the opening prompt without a panel blocking the shrine?');
  });
  await step(15,async()=>{
    requireState(g.placed,'Move the packed shrine outside first.');
    await layerAction(0);
    await wait(()=>g.opening.active,'The shrine opening did not start.');
    await wait(()=>/Opening shrine [34]/.test($('collection-status').textContent)||!g.opening.active,
      'The shrines did not separate.');
    if(g.opening.active)await shot('The shrines separate','Do the doors and enclosures move clear of each other?');
    await wait(()=>$('shrine-study')&&ready('collect-shrines'),'The shared shrine study did not appear.');
    const icons=doc.querySelectorAll('#shrine-row button');
    requireState(icons.length===4,'The shared study is missing a shrine icon.');
    for(const [index,icon] of icons.entries()){
      icon.click();
      await delay(220);
      requireState(icon.getAttribute('aria-pressed')==='true','A shrine icon did not select its model.');
      if(index===0)await shot('Outermost shrine','Are all four icons and the shared observations box visible?');
      if(index===3)await shot('Innermost shrine','How does this shrine differ from the first one?');
    }
    click('collect-shrines');
    await wait(()=>!$('shrine-study')&&!$('field-notebook').open,'The shrine study did not close.');
    requireState(shrines.every(has),'All four shrine entries are needed to open the Treasury.');
  });
  await step(16,async()=>{
    requireState(shrines.every(has),'Collect the four shrines first.');
    await layerAction(4);
    await study();
    const model=$('layer-model'),box=model.getBoundingClientRect();
    // The stone viewer zooms toward the cursor. Use an off-centre point
    // along the side so the study shows a different part of the carving.
    model.dispatchEvent(new doc.defaultView.WheelEvent('wheel',{
      bubbles:true,cancelable:true,deltaY:-175,clientX:box.x+.69*box.width,clientY:box.y+.57*box.height
    }));
    await shot('The stone case up close','Are the carvings and the edge of the lid easy to distinguish?');
    click('open-layer');
    await wait(()=>g.opening.active,'The stone lid did not start moving.');
    await wait(()=>/coffins (rise|float)/.test($('collection-status').textContent)||!g.opening.active,
      'The nested coffins did not rise.');
    if(g.opening.active)await shot('Coffins rising from the case','Is the lid clear of the coffins as they rise?');
    await finishLayer(4,'stone-sarcophagus');
  });
  async function coffin(stage,id,title,prompt){
    await layerAction(stage);
    await study();
    const detailed=stage===7||await artwork(()=>{
      const model=$('layer-model');
      return model.getAttribute('aria-busy')==='true'?'loading':model.dataset.artwork;
    });
    if(stage!==7)click('layer-in');
    await delay(250);
    await shot(title,prompt);
    click('open-layer');
    if(stage!==7){
      await wait(()=>['release','fall','placing'].includes(collection.state)||collection.stage>stage,
        'The coffin lid did not move.');
      if(collection.busy)await shot(title+' opening','Does the lid move clear without cutting through the next coffin?');
    }
    await finishLayer(stage,id);
    requireState(detailed,title+' was photographed without the high-resolution painting.');
  }
  await step(17,()=>coffin(5,'outer-coffin-ai','Outer coffin','Can you see the carved lines on Carter 253 at this zoom?'));
  await step(18,()=>coffin(6,'middle-coffin-ai','Middle coffin','Are the colored bands on Carter 254 sharp and complete?'));
  await step(19,async()=>{
    await coffin(7,'inner-coffin-ai','Innermost coffin','Does the gold lid appear intact before it opens?');
    for(const [part,id,title,prompt] of [
      ['mask','mask','Gold mask','Can you see the face and headdress on their own study page?'],
      ['staff','crook-staff-ai','Crook and flail','Are both pieces visible together on a separate page from the mask?']
    ]){
      click('collection-aim-'+part);
      await wait(()=>collection.aimedItem?.id===id,'Could not aim at '+title+'.',5000);
      g.pickup();
      await study();
      await shot(title,prompt);
      click('open-layer');
      await wait(()=>has(id)&&!collection.busy,'Could not collect '+title+'.');
    }
  });
  await step(20,async()=>{
    const parts=['chariot-basket','chariot-left-wheel','chariot-right-wheel'];
    requireState(g.chariot&&parts.every(has),'Collect the chariot body and both wheels first.');
    requireState(g.placed&&!collection.busy&&g.room==='outside','The outdoor workshop is not available.');
    if(g.approachStation)g.approachStation(19.65,-58.45);else g.chariot.visit();
    for(const [index,id] of parts.entries()){
      await wait(()=>ready('chariot-fit'),'The workshop did not offer the next part.',7000);
      click('chariot-fit');
      await wait(()=>g.chariot.fitted[index]===id,'A chariot part did not fit.',9000);
      if(!index)await shot('Chariot body and wheels','Are the two wheels waiting beside the mounted body?');
    }
    await wait(()=>g.held?.def.id==='chariot-ai'&&!g.held.loadingDetail,'The completed chariot did not open for study.');
    const detailed=!!g.held.releaseOriginal;
    await shot('Assembled chariot','Do both wheels line up with the axle in the study view?',!detailed);
    click('study-collect');
    await wait(()=>has('chariot-ai')&&!g.held,'The chariot did not enter the book.');
    const replay=$('chariot-replay');
    if(replay){
      await wait(()=>ready('chariot-replay'),'The horse did not finish the first pass.',45000);
      click('chariot-replay');
      await wait(()=>replay.hidden,'The horse replay did not start.',3500);
    }else await wait(()=>g.chariot.passing||g.chariot.rideReady,'The horse did not start its pass.',45000);
    await delay(1600);
    await shot('Horse pulling the chariot','Do the wheels and feet move together as the horse pulls the chariot?');
    await wait(()=>replay?ready('chariot-replay'):g.chariot.rideReady&&ready('chariot-mount'),'The horse did not finish its pass.',24000);
    requireState(detailed,'The assembled chariot opened without its full detail.');
    return 'Assembled chariot opened in full detail and horse pass finished';
  });

  let assembly;
  function requireCanopic(stage){
    requireState(assembly&&g.held?.canopic===assembly&&assembly.stage===stage,
      'The previous canopic study did not finish.');
  }
  async function lift(stage){
    requireCanopic(stage-1);
    click('study-collect');
    await wait(()=>assembly.stage===stage&&!assembly.moving,'The enclosure did not move clear.',8000);
  }
  await step(21,async()=>{
    requireState(shrines.every(has),'The Treasury requires all four shrines.');
    await visit('burial');
    // Cross the real low doorway before using the exhibit approach helper.
    g.reset(-4.55,-6.2,0,0,0);
    if(!g.motion.crouched)g.toggleCrouch();
    await delay(410);
    try{
      await wait(()=>{
        if(g.movingRoom||g.room==='treasury')return true;
        // Blurring the game clears movement. Reapply it on active polls.
        g.steer(0,0,1);
        return false;
      },'The Treasury doorway did not open.',5000);
    }finally{g.steer(0,0,0);}
    await wait(()=>!g.movingRoom,'The Treasury is still loading.',100000);
    requireState(g.room==='treasury','The crossing did not reach the Treasury.');
    await shot('Treasury entrance','Is the path from the low doorway clear?');
    assembly=(await pick('canopic')).canopic;
    requireCanopic(0);
    await shot('Canopy and goddesses','Can you distinguish the roof detail and the protective figures?');
    await lift(1);
  });
  await step(22,async()=>{
    requireCanopic(1);
    const detailed=await artwork(()=>g.notebook.canopicArtwork);
    g.lookBy(53,8);
    await shot('Wooden shrine revealed','Is the gold decoration sharp and clear of fragments from another layer?');
    await lift(2);
    requireState(detailed,'The high-resolution wooden shrine painting did not arrive in time.');
  });
  await step(23,async()=>{
    requireCanopic(2);
    await shot('Calcite chest revealed','Does the stone lid sit cleanly on the chest?');
    await lift(3);
    await shot('The four heads rise','Are all four heads separated from the lid and the chest?');
  });
  await step(24,async()=>{
    requireCanopic(3);
    for(const [key,id,title,prompt] of [
      ['heads','canopic-heads','Four stoppers together','Do the four stoppers share a single entry?'],
      ['chest','canopic-chest','Calcite chest and lid','Can you see any holes or torn edges where the lid meets the chest?'],
      ['wood','canopic-wood','Wooden shrine alone','Are the edges clear of floating fragments?'],
      ['canopy','canopic']
    ]){
      requireState(assembly.nextKey===key,'The canopic collection order changed.');
      click('study-collect');
      await wait(()=>g.held?.canopicKey===key&&!g.held.loadingDetail,'The canopic selection did not open.',10000);
      if(title)await shot(title,prompt);
      click('study-collect');
      await wait(()=>has(id)&&!g.held?.canopicKey,'A canopic entry was not collected.',7000);
    }
    requireState(assembly.complete&&!g.held,'The canopy did not return to exploration.');
  });
  await step(25,async()=>{
    const frame=$('pixel-book-frame'),book=()=>frame.contentDocument;
    for(const [id,title,prompt] of [
      ['canopic-heads','Pixel book · stoppers','Does the book reopen all four stoppers as one find?'],
      ['canopic-wood','Pixel book · wooden shrine','Can you see the painted details clearly when zoomed in?'],
      ['outer-coffin-ai','Pixel book · outer coffin','Can you zoom in on the reopened outer coffin?'],
      ['middle-coffin-ai','Pixel book · middle coffin','Does the middle coffin open on its own study page?'],
      [shrines[0]],[shrines[3]]
    ]){
      requireState(has(id),'The book needs the earlier canopic and burial entries.');
      g.notebook.open(id);
      try{
        await wait(()=>book()?.querySelector('#inspector[open] #model-stage canvas')&&book().getElementById('model-status')?.hidden,
          'The Pixel book could not reopen '+id+'.',30000);
        book().getElementById('zoom-in').click();
        await delay(250);
        if(title)await shot(title,prompt);
        book().getElementById('close-inspector').click();
      }finally{
        if($('field-notebook').open)$('field-notebook').close();
      }
      await delay(140);
    }
  });
  await step(26,async()=>{
    await visit('antechamber');
    const [,,,yaw,pitch]=g.position();
    g.steer(yaw+.18,pitch,.45);
    try{
      await delay(1050);
      await shot('Back in the Antechamber','How is the frame rate while moving through the room again?');
    }finally{g.steer(yaw+.18,pitch,0);}
  });
}
