/* The student game and its Pixel book share one layout and observation key.
   Each supplies its own model viewer. The book never offers to collect twice. */
(function (root) {
 'use strict';
 const rooms = {antechamber:'Antechamber', annexe:'Annexe', burial:'Burial chamber',
  treasury:'Treasury', entrance:'Entrance corridor', outside:'Valley'};
 function playLabel(text){
  return text.replace(/\bCarter\s+\d+[a-z]?(?:[,–-]\d+[a-z]?)*\s*·\s*/gi,'')
             .replace(/\s*·\s*Carter\s+\d+[a-z]?(?:[,–-]\d+[a-z]?)*$/i,'');
 }
 // A tilted throne's front feet can be much closer to the camera than its
 // back. Fit the projected corners of each mesh, including that depth.
 function fitDistance(T, root, object, camera, home = false) {
  root.updateWorldMatrix(true,true);
  // In the Pixel book the pivot carries only the user's turn and pan.
  // Measure the original view in pivot coordinates, without moving it.
  const origin = new T.Matrix4().copy((home ? root : root.parent).matrixWorld).invert();
  const transform = new T.Matrix4(), corner = new T.Vector3();
  const slope = Math.tan(camera.fov*Math.PI/360)*.88;
  let distance = 0;
  object.traverseVisible(mesh => {
   if (!mesh.isMesh) return;
   if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
   const box = mesh.geometry.boundingBox;
   if (!box || box.isEmpty()) return;
   transform.copy(origin).multiply(mesh.matrixWorld);
   for (const x of [box.min.x,box.max.x])
    for (const y of [box.min.y,box.max.y])
     for (const z of [box.min.z,box.max.z]) {
      corner.set(x,y,z).applyMatrix4(transform);
      const extent = Math.max(Math.abs(corner.y),Math.abs(corner.x)/camera.aspect);
      distance = Math.max(distance,corner.z-(home?0:root.position.z)+extent/slope);
     }
  });
  return distance;
 }
 // Convert a vertical drag in CSS pixels to a translation in the camera
 // plane. Keep enough travel at close zoom to see the top and bottom.
 function panVertical(group,camera,depth,homeDepth,pixels,height){
  if(!(height>0&&depth>0))return;
  const span=2*Math.tan(camera.fov*Math.PI/360);
  const limit=.44*span*Math.max(depth,homeDepth);
  const y=group.position.y-pixels*span*depth/height;
  group.position.y=Math.max(-limit,Math.min(limit,y));
 }
 function mount(dialog, {collect, close, zoom, reset, labelFor} = {}) {
  dialog.classList.add('study');
  dialog.innerHTML = `
   <section class="study-view" aria-label="Object viewer">
    <div id="model-stage">
     <p id="model-status" role="status" hidden></p>
    </div>
    <div class="study-tools">
     <p id="inspect-view-hint">Drag to rotate · Scroll to zoom · Right-drag to pan vertically</p>
     <div id="inspect-view-controls">
      <button type="button" id="zoom-out">Zoom out</button>
      <button type="button" id="zoom-in">Zoom in</button>
      <button type="button" id="reset-view">Reset view</button>
     </div>
    </div>
   </section>
   <section class="study-page" aria-labelledby="inspect-title">
    <div class="study-top">
     <span id="inspect-room"></span>
     <button type="button" id="close-inspector" autofocus>Close</button>
    </div>
    <h2 id="inspect-title"></h2>
    <label id="book-observation-wrap">My observations
     <textarea id="book-observation" rows="4" placeholder="What do you notice?"></textarea>
    </label>
    <button type="button" id="study-collect" hidden>Collect item</button>
    <p id="model-credit"></p>
   </section>`;
  const $ = id => dialog.querySelector('#'+id);
  const stage = $('model-stage'), notes = $('book-observation'), button = $('study-collect');
  if (collect) {
   button.hidden = false;
   button.onclick = collect;
   $('close-inspector').onclick = close;
   dialog.oncancel = event => { event.preventDefault(); close(); };
   $('zoom-in').onclick = () => zoom(-120);
   $('zoom-out').onclick = () => zoom(120);
   $('reset-view').onclick = reset;
  } else {
   if (document.body.classList.contains('book-layout')) $('close-inspector').textContent = 'Back to book';
   stage.insertAdjacentHTML('afterbegin', '<iframe id="study-frame" title="Object 3D study" hidden></iframe><img id="inspect-illustration" alt="" width="256" height="256" hidden>');
  }
  function describe(item, showNotes = true) {
   stage.dataset.findId=item.id||'';
   $('inspect-room').textContent = rooms[item.room] || (collect ? 'Tomb find' : 'From your collection');
   $('inspect-title').textContent = item.displayLabel || (labelFor ? labelFor(item) : playLabel(item.name));
   $('book-observation-wrap').hidden = !showNotes;
   root.TombPhotos?.show($('book-observation-wrap'), showNotes ? item.id : null);
   notes.value = '';
   notes.oninput = null;
   if (showNotes) {
    const bridge = root.TombBookBridge || root.parent.TombBookBridge;
    bridge.bindNotes(notes, item.observationId || item.id);
   }
   const credit = $('model-credit');
   credit.textContent = '3D model · ' + (item.credit || 'Project teaching model');
   const url = item.url || item.source;
   if (typeof url === 'string' && url) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = item.license || 'Source';
    credit.append(' · ', link);
   }
   dialog.querySelector('.study-page').scrollTop = 0;
  }
  return {stage, describe, loading(value) {
   button.disabled = value;
   $('model-status').hidden = !value;
   $('model-status').textContent = value ? 'Loading detail…' : '';
  }};
 }
 root.TombInspector = {mount, playLabel, fitDistance, panVertical};
})(window);
