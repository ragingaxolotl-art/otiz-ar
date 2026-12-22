/* Field Lab tomb walkthrough. Model credits and derivative licenses are in the Controls & credits panel. */
(function(){'use strict';
 if(window.__fieldLabTombStarted)return;window.__fieldLabTombStarted=true;
 const $=id=>document.getElementById(id),C=window.TombCore,Collision=window.TombCollision,T=window.AFRAME?.THREE,PLAYER={height:1.75,eye:1.60,crouch:1.0,radius:.24};
 // Only the same-origin test page supplies a driver. Normal sessions do
 // not expose controls, load test code or change graphics preferences.
 const testRun=window.frameElement?.tombTest&&new URLSearchParams(location.search).get('benchmark')==='1'?window.frameElement.tombTest:null;
 // The interactive tester only observes completed renders. It never drives play.
 const playtest=window.frameElement?.tombPlaytest&&new URLSearchParams(location.search).get('playtest')==='1'?window.frameElement.tombPlaytest:null;
 // Catch missing dependencies before a student spends time collecting
 // objects. Optional activities should never prevent a visit to the tomb.
 const missingFiles=window.TombArrival?.missing;
 let rangesMissing=false,rideMissing=false;
 if(missingFiles?.size){
  const optional=new Set(['tomb-audio','egypt-music','tomb-photo-catalog','tomb-photos','three-mesh-bvh']);
  const range=new Set(['pot-game-core','throwing-course-core','throwing-course-layout','mummy-chase',
   'ranger-config','course-ranger','valley-guides','tomb-dialogue','tomb-mummy','tomb-outdoor-activities','tomb-outdoor-games']);
  const ride=new Set(['chariot-ride','tomb-horse','chariot-targets','pot-game-core','tomb-mummy','ranger-regalia','course-ranger','ranger-config']);
  const extra=new Set(['ranger-catalog','ranger-clips','guide-motion','chariot-physics']);
  const activities=[];
  for(const file of missingFiles){
   const id=file.replace(/\.js$/,'');
   if(optional.has(id))continue;
   if(range.has(id))rangesMissing=true;
   if(ride.has(id))rideMissing=true;
   if(!range.has(id)&&!ride.has(id)&&!extra.has(id)){
    const message='A game file could not load. Check your connection and try again. If this continues, tell your teacher which file is missing ('+file+').';
    testRun?.fail(message);window.TombArrival.fail(message);return;
   }
   activities.push(file);
  }
  if(activities.length){
   const note=document.createElement('p');
   note.id='activity-warning';note.setAttribute('role','status');
   note.textContent='You can still explore the tomb. Some valley activities are unavailable. Reload to try again ('+activities.join(', ')+').';
   $('welcome-title').after(note);
  }
 }
 const firstSettings={cameraHeight:1.36,cameraZ:-.32,forearmLength:1.41,invisibleRadius:0};try{const saved=JSON.parse(localStorage.getItem('adventurer-preview-settings-v1'));for(const k of Object.keys(firstSettings))if(Number.isFinite(saved?.[k]))firstSettings[k]=saved[k];}catch{}
 const defs=[
  {id:'scarab-bracelet',name:'Scarab bracelet · comparison',src:'assets/egypt/models/scarab-bracelet.glb',room:'treasury',pos:[-6.5,-8.5],size:.22,floor:0,stand:false,credit:'Marius Ciulei',url:'https://skfb.ly/pxoON',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',note:'Treasury · licensed scarab-bracelet comparison model. Its particular ancient owner, excavation findspot and identification as a Tutankhamun object are unverified. This floor display is an approximate teaching position. Collect it to examine the bracelet in your pixel book.'},
  {id:'scarab-ring-ai',name:'Scarab ring · Egyptian-style reconstruction',src:'assets/egypt/models/scarab-ring-ai.glb?v=scarab-ring-20261128-1',room:'treasury',pos:[-6.25,-9.15],size:.13,floor:0,stand:false,yaw:.3,credit:'Teacher-supplied Meshy AI reconstruction',url:'assets/egypt/models/scarab-ring-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/scarab-ring-ai.source.json',note:'Treasury jewellery teaching display · Gold-colored finger ring with a deep blue scarab and raised decorative setting. User-supplied Egyptian-style reconstruction. Tutankhamun had scarab jewellery and elaborate rings, but this design has no verified match to a specific object from his tomb. Displayed enlarged for examination; this position is not a claimed ancient findspot.'},
  {id:'silver-trumpet',name:'Carter 175 · Silver trumpet',src:'assets/egypt/models/silver-trumpet.glb?v=two-patterns-1',pos:[.8,-5.65],size:.58,floor:.6,stand:false,yaw:.35,restRotation:[0,0,.062],room:'burial',placement:{room:'burial',confidence:'Documented burial-chamber findspot; accessible teaching offset at the entrance',evidence:['https://www.griffith.ox.ac.uk/gri/carter/175-c175-1.html']},carterNumber:'175',artworkCredit:'Code-drawn illustration',credit:'Codex · procedural geometry and textures',url:'assets/egypt/models/silver-trumpet.source.json',license:'Project-created model',licenseUrl:'assets/egypt/models/silver-trumpet.source.json',note:'Burial chamber · Silver trumpet embellished with gold, Carter 175. Recorded in the southeast corner under calcite lamp 173. This code-built teaching reconstruction uses Carter’s 58 cm length and 8.8 cm bell diameter, with an open bore and separate gold mouthpiece/border. Displayed on the approach floor at the burial entrance for access; this is a teaching offset from the recorded findspot. Gentle shaft bow, bell curve, wall gauge and aged finish are approximate; surface color, roughness and normal textures are embedded in the model. The UV-wrapped decoration reconstructs the pointed lotus calices, dotted and hatched fields, gold garland, cartouche emblems and a simplified deity tableau from several reference photos. Fine inscriptions and hidden areas are approximate. The painted wooden protective insert is displayed and collected separately.'},
  {id:'silver-trumpet-core',name:'Carter 175 · Painted wooden trumpet insert',src:'assets/egypt/models/silver-trumpet-core.glb?v=two-patterns-1',pos:[.8,-5.38],size:.58,floor:.6,stand:false,yaw:.35,restRotation:[0,0,.062],room:'burial',placement:{room:'burial',confidence:'Companion teaching display near the silver trumpet',evidence:['https://www.griffith.ox.ac.uk/gri/carter/175-c175-2.html']},carterNumber:'175',artworkCredit:'Code-drawn illustration',credit:'Codex · duplicated profile with reference-derived painted texture',url:'assets/egypt/models/silver-trumpet-core.source.json',license:'Project-created model',licenseUrl:'assets/egypt/models/silver-trumpet-core.source.json',note:'Burial chamber · Painted wooden protective insert associated with silver trumpet Carter 175. Created by duplicating the trumpet outer profile, closing the ends and applying its own faded red, blue-green and ochre lotus pattern. This is the wooden insert, not a second ancient trumpet. Dimensions, wear, unseen pattern and fine details are approximate. Collectible separately from the silver instrument.'},
  {"id": "shawabti-nedjem", "name": "Shawabti of Nedjem \u00b7 comparison", "src": "assets/egypt/models/shawabti-nedjem.glb", "pos": [-2.95, -10.95], "size": 0.3, "floor": 0, "stand": false, "yaw": -1.5707963267948966, "credit": "The Egypt Centre", "url": "https://sketchfab.com/3d-models/shabti-of-nedjem-w760-f975e1e56d6744cfb5963367b0160253", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "note": "Treasury \u00b7 Shawabti of Nedjem model by The Egypt Centre. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate."},
  {"id": "shawabti-ramose", "name": "Shawabti of Ramose \u00b7 comparison", "src": "assets/egypt/models/shawabti-ramose.glb", "pos": [-2.95, -10.649999999999999], "size": 0.3, "floor": 0, "stand": false, "yaw": -1.5707963267948966, "credit": "Fitzwilliam Museum", "url": "https://sketchfab.com/3d-models/shabti-of-ramose-37128a12fc4d4c5e842a872f4085664d", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "note": "Treasury \u00b7 Shawabti of Ramose model by Fitzwilliam Museum. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate."},
  {"id": "shawabti-psamtik", "name": "Shawabti of Psamtik \u00b7 comparison", "src": "assets/egypt/models/shawabti-psamtik.glb", "pos": [-2.95, -10.35], "size": 0.23, "floor": 0, "stand": false, "yaw": -1.5707963267948966, "credit": "The Egypt Centre", "url": "https://sketchfab.com/3d-models/shabti-of-psamtik-hargm3632-932aa55171b04c33ba0e803f555896e4", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "note": "Treasury \u00b7 Shawabti of Psamtik model by The Egypt Centre. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate."},
  {"id": "shawabti-horudja", "name": "Shawabti of Horudja \u00b7 comparison", "src": "assets/egypt/models/shawabti-horudja.glb", "pos": [-2.95, -10.049999999999999], "size": 0.23, "floor": 0, "stand": false, "yaw": -1.5707963267948966, "credit": "The Egypt Centre", "url": "https://sketchfab.com/3d-models/shabti-of-horudja-hargm7373-160c00aa5abb4f8aa1ac6af07796eb53", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "note": "Treasury \u00b7 Shawabti of Horudja model by The Egypt Centre. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate."},
  {"id": "shawabti-nesi-qa-shu", "name": "Shawabti of Nesi-qa-Shu \u00b7 comparison", "src": "assets/egypt/models/shawabti-nesi-qa-shu.glb", "pos": [-2.95, -9.75], "size": 0.23, "floor": 0, "stand": false, "yaw": -1.5707963267948966, "credit": "The Watt Institution", "url": "https://sketchfab.com/3d-models/shabti-figure-8161d0bfc36348ecaa5a59fcb38e8644", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "note": "Treasury \u00b7 Shawabti of Nesi-qa-Shu model by The Watt Institution. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate."},
  {"id": "shabti-nemes-ai", "name": "Royal shabti with nemes headcloth", "src": "assets/egypt/models/shabti-nemes-ai.glb", "pos": [-5.9, -8.85], "size": 0.52, "floor": 0, "stand": false, "yaw": 1.5707963267948966, "credit": "Teacher-supplied Meshy AI", "url": "assets/egypt/models/shabti-nemes-ai.source.json", "license": "Upload record", "licenseUrl": "assets/egypt/models/shabti-nemes-ai.source.json", "note": "Treasury · AI teaching reconstruction of a royal shabti funerary figure. Nemes headcloth, crossed arms, crook and flail identify the intended type. Shabtis were stored in containers in this room and in the Annexe. This accessible floor arrangement is approximate; a specific ancient object, inscription and exact findspot are not established for the generated mesh."},
  {"id": "shabti-khepresh-ai", "name": "Royal shabti with blue crown (khepresh)", "src": "assets/egypt/models/shabti-khepresh-ai.glb", "pos": [-5.9, -9.2], "size": 0.48, "floor": 0, "stand": false, "yaw": 1.5707963267948966, "credit": "Teacher-supplied Meshy AI", "url": "assets/egypt/models/shabti-khepresh-ai.source.json", "license": "Upload record", "licenseUrl": "assets/egypt/models/shabti-khepresh-ai.source.json", "note": "Treasury · AI teaching reconstruction of a royal shabti funerary figure. Khepresh (blue) crown, crossed arms, crook and flail identify the intended type. Shabtis were stored in containers in this room and in the Annexe. This accessible floor arrangement is approximate; a specific ancient object, inscription and exact findspot are not established for the generated mesh."},
  {"id": "diadem-ai", "name": "Diadem \u00b7 AI reconstruction", "src": "assets/egypt/models/diadem-ai.glb", "pos": [-2.25, -3.15], "size": 0.22, "floor": 0, "baseY": 0.65, "stand": false, "credit": "Teacher-supplied Meshy AI", "url": "assets/egypt/models/diadem-ai.source.json", "license": "Upload record", "licenseUrl": "assets/egypt/models/diadem-ai.source.json", "note": "Burial chamber \u00b7 Meshy teaching comparison for the royal diadem (Carter 256,4,o), originally worn on the king\u2019s head. Displayed beside the coffin assemblage for inspection; geometry, display size and position are approximate."},
  {"id": "ankhesenamun-chest", "name": "Arched-lid chest \u00b7 teaching comparison", "src": "assets/egypt/models/ankhesenamun-chest.glb", "pos": [-6.1, -10.85], "floor": 0, "size": 0.95, "stand": false, "yaw": 0, "credit": "Wieslaw Kruczala", "url": "https://skfb.ly/oLPyn", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "note": "Treasury teaching stand-in for a pale arched-lid storage chest; original model depicts a different chest associated with the Antechamber. Approximate size and position, not an identified Treasury find."},
  {"id": "burial-shrine-207-ai", "name": "Carter 207 · Outermost burial shrine", "src": "assets/egypt/models/burial-shrine-207-upload.glb?v=original-detail-2", "pos": [-3.3765, -3.3678], "floor": 0, "size": 5.265, "displayDimensions": [3.63, 2.98, 5.265], "yaw": 3.141592653589793, "stand": false, "interaction": "burial-layer", "credit": "Meshy AI reconstruction", "url": "assets/egypt/models/burial-shrine-207-upload.source.json", "license": "Generation record", "licenseUrl": "assets/egypt/models/burial-shrine-207-upload.source.json", "note": "Burial chamber · Carter 207, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."},
  {"id": "burial-shrine-237-ai", "name": "Second burial shrine · Carter 237 · Meshy reconstruction", "src": "assets/egypt/models/burial-shrine-237-ai.glb", "pos": [-3.3765, -3.3678], "floor": 0, "size": 4.03, "displayDimensions": [2.75, 2.35, 4.03], "yaw": 3.141592653589793, "stand": false, "interaction": "burial-layer", "credit": "Meshy AI reconstruction", "url": "assets/egypt/models/burial-shrine-237-ai.source.json", "license": "Generation record", "licenseUrl": "assets/egypt/models/burial-shrine-237-ai.source.json", "note": "Burial chamber · Carter 237, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."},
  {"id": "burial-shrine-238-ai", "name": "Third burial shrine · Carter 238 · Meshy reconstruction", "src": "assets/egypt/models/burial-shrine-238-ai.glb", "pos": [-3.3765, -3.3678], "floor": 0, "size": 3.565, "displayDimensions": [2.29, 2.08, 3.565], "yaw": 3.141592653589793, "stand": false, "interaction": "burial-layer", "credit": "Meshy AI reconstruction", "url": "assets/egypt/models/burial-shrine-238-ai.source.json", "license": "Generation record", "licenseUrl": "assets/egypt/models/burial-shrine-238-ai.source.json", "note": "Burial chamber · Carter 238, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."},
  {"id": "burial-shrine-239-ai", "name": "Innermost burial shrine · Carter 239 · Meshy reconstruction", "src": "assets/egypt/models/burial-shrine-239-ai.glb", "pos": [-3.3765, -3.3678], "floor": 0, "size": 3.09, "displayDimensions": [1.81, 1.92, 3.09], "yaw": 3.141592653589793, "stand": false, "interaction": "burial-layer", "credit": "Meshy AI reconstruction", "url": "assets/egypt/models/burial-shrine-239-ai.source.json", "license": "Generation record", "licenseUrl": "assets/egypt/models/burial-shrine-239-ai.source.json", "note": "Burial chamber · Carter 239, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."},
  {"id": "guardian-statue-ai", "name": "Guardian statue with nemes headcloth · AI reconstruction", "src": "assets/egypt/models/guardian-statue-ai.glb", "pos": [-0.65, -5.3], "size": 1.9, "floor": 0.6, "stand": false, "yaw": 0, "credit": "Teacher-supplied Meshy AI", "url": "assets/egypt/models/guardian-statue-ai.source.json", "license": "Upload record", "licenseUrl": "assets/egypt/models/guardian-statue-ai.source.json", "note": "Antechamber · AI comparison for Tutankhamun’s guardian (ka) statue with nemes headcloth, mace and staff. The original pair flanked the sealed burial-chamber doorway. Shown near the burial entrance at an approximate teaching position; this generated mesh is not a verified catalog match and its all-gold finish differs from the originals’ black-and-gold surfaces."},
  {"id": "guardian-khat-ai", "name": "Guardian statue with khat headdress · AI reconstruction", "src": "assets/egypt/models/guardian-khat-ai.glb", "pos": [-0.65, -3.4], "size": 1.9, "floor": 0.6, "stand": false, "yaw": 3.141592653589793, "credit": "Teacher-supplied Meshy AI", "url": "assets/egypt/models/guardian-khat-ai.source.json", "license": "Upload record", "licenseUrl": "assets/egypt/models/guardian-khat-ai.source.json", "note": "Antechamber · AI comparison for Tutankhamun’s guardian statue with khat headdress, mace and staff. The original pair flanked the sealed burial-chamber doorway. This companion faces the nemes guardian near the burial entrance; coordinates are approximate teaching positions. The generated all-gold finish differs from the originals’ black-and-gold surfaces; exact catalog match is unverified."},
  {id:'painted-chest',name:'Painted chest',file:'painted-chest',pos:[-.65,-6.1],size:.61,credit:'danderson4',url:'https://skfb.ly/6DKOn',license:'CC BY-NC 4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc/4.0/',note:'Antechamber · approximate findspot near guardian 22; ancient displacement recorded'},
  {id:'dagger',name:'Meteoric dagger',file:'dagger',pos:[-3.05,-3.17],size:.345,floor:0,baseY:.64,restRotation:[Math.PI/2,0,0],credit:'Tom_Bentkowski',url:'https://skfb.ly/6xKEs',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',note:'Burial chamber · coffin-assemblage comparison; original was inside the mummy wrappings'},
  {id:'throne',inspectRotation:[.14,Math.PI-.38,0],name:'Throne reproduction',file:'throne',src:'assets/egypt/walkthrough/throne.glb?v=throne-no-pedestal-20261128-1',pos:[1.45,-4.05],size:.95,credit:'pmanuelian',url:'https://skfb.ly/oIWXX',license:'CC BY-NC-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc-sa/4.0/',note:'Antechamber · 1929 reproduction; original found under couch 137, exact placement approximate'},
  {id:'mask',name:'Funerary mask',file:'mask',pos:[-4.05,-3.37],size:.54,floor:0,baseY:.66,restRotation:[Math.PI/2,0,0],credit:'Roberto Domínguez',url:'https://skfb.ly/pOQFF',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',note:'Burial chamber · coffin-assemblage comparison; original covered the mummy’s head inside the coffins'},
  {id:'canopic',name:'Canopic shrine and nested calcite chest',src:'assets/egypt/models/canopic-shrine-ai.glb',pos:[-4.509,-10.124],size:1.98,floor:0,stand:false,yaw:0,credit:'Teacher-supplied Meshy shrine; calcite chest by danderson4',url:'assets/egypt/models/canopic-assembly.source.json',license:'Mixed model records; calcite chest CC BY-NC 4.0',licenseUrl:'assets/egypt/models/canopic-assembly.source.json',note:'Treasury · canopy and four goddesses (Carter 266), bottomless gilded wooden shrine (266a), and calcite canopic chest (266b), nested near the east wall. Pick up the assembly to remove its enclosures and lift the stone lid. Approximate teaching fit.'},
  {"id": "nested-coffins-ai", "name": "Three nested coffins · Meshy teaching assembly", "src": "assets/egypt/models/nested-coffins-ai.glb?v=detailed-exteriors-1", "pos": [-3.3765, -3.3678], "size": 2.235, "yaw": 3.141592653589793, "floor": 0, "baseY": 0.22, "depthScale": 1, "restRotation": [-1.5707963267948966, 0, 0], "stand": false, "interaction": "burial-layer", "credit": "Teacher-supplied Meshy AI; Field Lab nesting assembly", "url": "assets/egypt/models/burial-assembly.source.json", "license": "Generation and assembly record", "licenseUrl": "assets/egypt/models/burial-assembly.source.json", "note": "Burial chamber · the existing three-coffin teaching assembly, Carter 253–255, inside the stone sarcophagus with its head west. Includes the wrapped teaching mummy, mask, crook and flail. The old souvenir coffin replica has been removed from this game."},
  {id:'anubis-replica',inspectRotation:[.12,1.18,0],name:'Anubis shrine · teaching reconstruction',src:'assets/egypt/models/anubis-user/model.parts.json',pos:[-5.35,-8.05],size:2.4,yaw:Math.PI/2,floor:0,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/anubis-user/source.json',license:'User-provided model record',licenseUrl:'assets/egypt/models/anubis-user/source.json',note:'Treasury · Anubis shrine with carrying poles, teaching comparison for Carter 261. New user-provided Meshy model; original geometry and textures retained. Approximate scale, orientation and position near the Treasury entrance; generated details are not an exact measured replica.'},
  {id:'scarab-pectoral',name:'Scarab pectoral · study copy',src:'assets/egypt/models/scarab-pectoral.glb',pos:[-3.25,-9.5],size:.32,yaw:-Math.PI/2,floor:0,stand:false,credit:'Mayantique',url:'https://sketchfab.com/3d-models/ancient-egyptian-jewelry-7fc4496e06b74293b23b24afc28b46e6',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',note:'Treasury floor comparison · artistic reconstruction; precise catalog match and findspot unverified'},
  {id:'lotus-head',name:'Head emerging from a lotus',file:'lotus-head',pos:[2.45,-8.5],size:.3,credit:'danderson4',url:'https://sketchfab.com/3d-models/tutankhamen-emerging-from-a-lotus-762c33df947e4f57862634a2771e2f56',license:'CC BY-NC 4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc/4.0/',note:'Carter 8 · reported corridor findspot; exact position uncertain'},
  {id:'mannequin',name:'Mannequin · AI approximation',file:'mannequin',pos:[5.7,-5.8],size:.75,credit:'Roberto Domínguez',url:'https://sketchfab.com/3d-models/tutankhamun-mannequin-1c402508d14c411ab6adca42542ae76f',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',note:'Antechamber · AI approximation of Carter 116; purpose uncertain'},
  {id:'funerary-bed',name:'Funerary bed · study reconstruction',file:'funerary-bed',room:'antechamber',pos:[1.4,-3.6],size:2.2,floor:.6,stand:false,credit:'Ioan / ioancroitor',url:'https://sketchfab.com/3d-models/funerary-bed-of-tutankamon-9e5f87248ca940e98c9053c84b8b8b60',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',note:'Antechamber · earlier licensed funerary-bed study by Ioan / ioancroitor, retained separately from the cow-headed couch. The creator notes incorrect leg count; this is an approximate teaching model and floor position.'},
  {"id": "funerary-bed-ai", "name": "Cow-headed funerary couch \u00b7 AI reconstruction", "src": "assets/egypt/models/funerary-bed-ai.glb", "pos": [3.4, -3.5], "size": 2.2, "floor": 0.6, "stand": false, "credit": "Teacher-supplied Meshy AI", "url": "assets/egypt/models/funerary-bed-ai.source.json", "license": "Upload record", "licenseUrl": "assets/egypt/models/funerary-bed-ai.source.json", "note": "Antechamber \u00b7 teacher-supplied Meshy cow-headed funerary couch, used as an approximate comparison for Carter 73. Horned sun disks and bovine heads identify the intended type; animal bodies, surface decoration, base and dimensions remain approximate."},
  {id:"fan-ai",name:"Fan · AI reconstruction",src:'assets/egypt/models/fan-ai.glb',pos:[5.6, -1.7],size:0.95,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/fan-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/fan-ai.source.json',note:"Antechamber · modern teaching stand; Teacher-supplied AI reconstruction based on the decorated fan reference. It is not a scan of the ancient object; exact dimensions, side thickness and catalog match remain unverified."},
  {id:"throwing-sticks-ai",name:"Throwing sticks · AI reconstruction",src:'assets/egypt/models/throwing-sticks-ai.glb?v=oblong-1',analysisRotation:[-1.4,.3,0],pos:[5.7, -7.0],size:0.65,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/throwing-sticks-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/throwing-sticks-ai.source.json',note:"Antechamber · modern teaching stand; Teacher-supplied AI reconstruction of a decorated pair of throwing sticks, reshaped into a flatter oblong cross-section while preserving the original textures and curve. Compare the side profile and curvature with the assignment photograph; archaeological accuracy is not established."},
  {id:"lotus-ai",name:"Alabaster perfume jars · AI reconstruction",src:'assets/egypt/models/lotus-ai.glb',pos:[2.0, -6.2],size:0.7,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/lotus-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/lotus-ai.source.json',note:"Antechamber · modern teaching stand; Teacher-supplied AI reconstruction labeled alabaster perfume jars. The model currently has a gold-toned texture rather than translucent calcite/alabaster. Its exact ancient catalog match remains unverified."},
  {id:"headrest-ai",name:"Ivory headrest · AI reconstruction",src:'assets/egypt/models/headrest-ai.glb',pos:[0.9, -4.2],size:0.3,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/headrest-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/headrest-ai.source.json',note:"Antechamber · modern teaching stand; Teacher-supplied AI reconstruction of the ivory headrest reference with a supporting central figure and two reclining lions. This is distinct from the Harvard headrest. Details and proportions are approximate."},
  {id:'sandals-ai',name:'Sandals · AI reconstruction',src:'assets/egypt/models/sandals-ai.glb',pos:[3.0,-4.8],size:.4,stand:false,inspectRotation:[.65,0,0],credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/sandals-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/sandals-ai.source.json',note:'Antechamber · modern teaching stand; Teacher-supplied AI reconstruction of a pair of sandals. Shape, surface material and exact match to an ancient Tutankhamun object are unverified.'},
  {id:"model-boat-ai",name:"Model boat · AI reconstruction",src:'assets/egypt/models/model-boat-ai.glb',pos:[-6.5, -9.1],size:0.7,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/model-boat-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/model-boat-ai.source.json',note:"Modern teaching stand · AI reconstruction. Model boat teaching copy; precise ancient object and findspot unverified." ,floor:0},
  {id:"model-boat-2-ai",name:"Model boat 2 · AI reconstruction",src:'assets/egypt/models/model-boat-2-ai.glb',pos:[1.0, -5.5],size:0.7,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/model-boat-2-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/model-boat-2-ai.source.json',note:"Modern teaching stand · AI reconstruction. Second model boat teaching copy; retained separately from the first boat. Precise ancient object and findspot unverified."},
  {id:"crook-staff-ai",name:"Crook and staff · AI reconstruction",src:'assets/egypt/models/crook-staff-ai.glb',pos:[2.4, -7.0],size:0.9,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/crook-staff-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/crook-staff-ai.source.json',note:"Modern teaching stand · AI reconstruction. Teacher identifies this pair as a crook and staff. Shapes and exact ancient catalog match are unverified."},
  {id:"pectoral-ai",name:"Scarab pectoral · AI reconstruction (alternate)",src:'assets/egypt/models/pectoral-ai.glb',pos:[1.2, -3.2],size:0.3,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/pectoral-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/pectoral-ai.source.json',note:"Modern teaching stand · AI reconstruction. Additional scarab pectoral teaching copy. The earlier licensed pectoral remains available for comparison; precise ancient identification and findspot are unverified."},
  {id:"shield-ai",name:"Shield · AI reconstruction",src:'assets/egypt/models/shield-ai.glb',pos:[4.4, -4.8],size:0.7,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/shield-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/shield-ai.source.json',note:"Modern teaching stand · AI reconstruction. Shield teaching copy; decoration, dimensions and exact ancient catalog match are unverified."},
  {id:'chariot-ai',name:'Chariot · AI reconstruction',src:'assets/egypt/models/chariot-ai.glb',pos:[4.7,-6.1],size:1.1,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/chariot-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/chariot-ai.source.json',note:"Modern antechamber examination copy · Teacher-supplied AI reconstruction of a two-wheeled chariot. It includes generated display supports; details, proportions and the exact ancient catalog match are unverified."},
  {id:'shield-2-ai',name:'Shield 2 · AI reconstruction',src:'assets/egypt/models/shield-2-ai.glb',pos:[4.4,-1.2],size:.7,stand:false,credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/shield-2-ai.source.json',license:'Upload record',licenseUrl:'assets/egypt/models/shield-2-ai.source.json',note:"Modern antechamber teaching stand · Teacher-supplied AI reconstruction of an openwork shield with a royal figure and animal motifs. Retained separately from the first shield. Details, dimensions and exact ancient catalog match are unverified."},
  {id:'senet',inspectRotation:[.78,.18,0],name:'Senet · Tutankhamun board layout',src:'assets/egypt/models/senet.glb?v=tut-345-uniform-20261129-5',pos:[5.1,-1.2],size:.5,stand:false,credit:'Fisherowski',url:'https://skfb.ly/6WSrP',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',note:'Annexe · generic box geometry with an original teaching surface following Carter’s diagram of Tutankhamun’s game-box 345. The marked squares match that diagram; the original box, drawer, frame and side textures are retained; their shape, wood palette and side inscriptions are generic.'},
  {id:'carter-50-chest-user',artworkCredit:'Model-rendered pixel thumbnail',name:'Carter 50 · Hinged wooden storage chest',src:'assets/egypt/models/carter-50-user/model.parts.json',room:'antechamber',pos:[.4,-4.5],size:1.36,displayDimensions:[1.36,.49,.36],floor:.6,yaw:.12,stand:false,carterNumber:'50',credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/carter-50-user/source.json',license:'User-provided model record',licenseUrl:'assets/egypt/models/carter-50-user/source.json',note:'Antechamber · Carter 50, recorded at the centre of the northern end in front of the northern couch, lying north–south and displaced slightly out of line. Display fitted to Carter’s 1.36 × .36 × .49 m measurements. Generated white-panel, dark-trim and red-lattice teaching comparison; exact mesh details and coordinate are approximate.'},
  {id:'cow-head-264-user',name:'Carter 264 · Gilded cow’s head on pedestal',src:'assets/egypt/models/cow-head-user/model.parts.json',room:'treasury',pos:[-4.9,-9.1],size:.8,floor:0,yaw:Math.PI/2,stand:false,carterNumber:'264',credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/cow-head-user/source.json',license:'User-provided model record',licenseUrl:'assets/egypt/models/cow-head-user/source.json',artworkCredit:'Model-rendered pixel thumbnail',note:'Treasury · teaching comparison for the gilded cow’s head, Carter 264, associated with the celestial cow Mehet-Weret. Carter recorded it behind Anubis, facing west, before the canopic equipment. This placement follows that group; generated details, size and exact coordinates remain approximate.'},
 ];
 window.EgyptTombPlacements.apply(defs);
 const oldHeadrest=defs.findIndex(d=>d.id==='headrest-ai');
 const cabinetDef={id:'headrest-cabinet',inspectRotation:[.34,-.38,0],name:'Carter 403 · Table-shaped box for four headrests',src:'assets/egypt/models/403-headrest-cabinet.glb',pos:[5.15,.25],size:.7,floor:-.34,stand:false,credit:'Teacher-supplied Meshy models',url:'assets/egypt/models/403-headrest-cabinet.source.json',license:'Model record',licenseUrl:'assets/egypt/models/403-headrest-cabinet.source.json',note:'Annexe · Carter recorded box 403 above miscellanea in the centre of the chamber. This accessible position represents that central group; exact ancient height and coordinates are approximate. Open the box and examine the four headrests in turn.'};
 if(oldHeadrest>=0)defs.splice(oldHeadrest,1,cabinetDef);else defs.push(cabinetDef);
 window.EgyptCatalog.apply(defs);
 const bracelet=defs.find(d=>d.id==='scarab-bracelet');
 bracelet.note=bracelet.note.replace(/Collect it to wear it .+$/, 'Collect it to examine the bracelet in your pixel book.');
 // The supplied golden chariot is collected as three distinct parts.
 const oldChariot=defs.findIndex(d=>d.id==='chariot-ai');if(oldChariot>=0)defs.splice(oldChariot,1,...window.EgyptTombPlacements.apply(window.ChariotAssembly.definitions()));
 // This pair now belongs on the wrapped mummy inside the inner coffin.
 for(const id of ['crook-staff-ai','mask']){const i=defs.findIndex(d=>d.id===id);if(i>=0)defs.splice(i,1);}
 // Show the face of each find on pickup, reset and reopening in the book.
 // Keep the measured exhibit placement and the workshop's wheel axes intact.
 const studyAngles={
  'chariot-left-wheel':[.08,1.34,0],'chariot-right-wheel':[.08,-1.34,0],
  'chariot-basket':[.38,1.16,0],
  'shield-ai':[-1.45,.08,0],'shield-2-ai':[-1.43,-.12,0],
  'pectoral-ai':[-1.48,.03,0],'fan-ai':[-1.46,.08,0],
  'funerary-bed':[.45,-.86,0],'funerary-bed-ai':[.47,-.8,0],
  'scarab-bracelet':[.8,.2,0],'scarab-ring-ai':[.69,-.17,0],
  'ankhesenamun-chest':[.24,-.39,0],'carter-50-chest-user':[.47,-.26,0],
  'senet':[1.04,.13,0]
 };
 for(const def of defs){
  const view=studyAngles[def.id];
  if(view)def.analysisRotation=def.inspectRotation=view;
 }
 // Keep catalog names and numbers intact for the book and credits.
 function playLabel(text){return window.TombInspector.playLabel(text);}
 const credits=[{name:'Tomb reconstruction',credit:'akurtulus',url:'https://skfb.ly/ouRUN',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'},{name:'Adventurer · burial opening cutscenes',credit:'User-provided Meshy/Mixamo character',url:'assets/characters/adventurer-mixamo.source.json',license:'User-provided model record',licenseUrl:'assets/characters/adventurer-mixamo.source.json'},...defs];
 for(const d of credits){const li=document.createElement('li'),a=document.createElement('a'),l=document.createElement('a');a.href=d.url;a.textContent=d.name;a.target='_blank';a.rel='noopener';l.href=d.licenseUrl;l.textContent=d.license;l.target='_blank';l.rel='noopener';li.append(a,document.createTextNode(' — '+d.credit+' · '),l);$('credits').append(li)}
 const labelFor=window.TombLabels.create([...defs,...window.TombNotebook.coffins,...window.TombNotebook.canopic,
  ...window.HeadrestCabinet.items,...window.PaintedChestContents.items,window.ChariotAssembly.record,
  {id:'mask'},{id:'crook-staff-ai'}],$('teacher-code'),$('label-mode'));
 const arrival=window.TombArrival;
 function fail(message){testRun?.fail(message);arrival.fail(message);}
 arrival.phase(66,'Starting the 3D view…');
 if(!T){fail('The 3D engine could not load. Refresh the page to try again.');return}
 // School browsers can reject even the localStorage property read.
 const preferences={getItem(key){try{return localStorage.getItem(key);}catch{return null;}},
  setItem(key,value){try{localStorage.setItem(key,value);}catch{}}};
 const graphicsDevice={userAgent:navigator.userAgent,deviceMemory:navigator.deviceMemory,devicePixelRatio:window.devicePixelRatio||1},graphicsChoice=window.TombPerformance.preference(preferences,location.search),initialGraphics=window.TombPerformance.profile(graphicsChoice,graphicsDevice);
 const limitTextures=()=> (renderer?.userData?.graphicsQuality||initialGraphics.id)==='low';
 window.TombTextureBudget.create({THREE:T,enabled:limitTextures,maxSize:512}).install();
 let renderer;try{renderer=new T.WebGLRenderer({antialias:initialGraphics.id!=='low',powerPreference:'high-performance'});}catch{fail('3D graphics couldn’t start. Close other 3D tabs and try again. If this continues, ask your teacher for a device with WebGL 2.');return}
 renderer.localClippingEnabled=true;renderer.setPixelRatio(window.TombPerformance.pixelRatio(initialGraphics,innerWidth,innerHeight,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Tomb view. Drag to look; WASD to move; E to pick up an artifact.');$('viewport').append(canvas);
 const guided=document.documentElement.dataset.guides!=='off';
 let dialogue=null,exteriorLink=null,outdoorGames=null,chariotWorkshop=null,chariotRide=null,chariotPhysics=null,burialFinds=null;const scene=new T.Scene();
 const interior=new T.Group();interior.name='Tomb interior';scene.add(interior);
 const Rooms=window.TombRooms,areas=Rooms.create(T,interior);
 const stairs=new T.Group();stairs.name='Entrance stairs';scene.add(stairs,...areas.thresholds);
 // Only the inspection loader gets first choice of a larger color map.
 // It retains the walking budget for normal and metallic/roughness maps.
 const loader=new T.GLTFLoader(),sourceLoader=new T.GLTFLoader();
 const inspectionBudget=window.TombTextureBudget.create({THREE:T,enabled:limitTextures,maxSize:1024});
 sourceLoader.register(parser=>({...inspectionBudget.plugin(parser),name:'TOMB_inspection_images'}));
 const walk=window.TombWalkModels.create({T,loader,sourceLoader,school:limitTextures});
 function roomModel(decoder,url,onProgress){
  return walk.loadResident?.(decoder,url,onProgress)??decoder.loadAsync(url,onProgress);
 }
 // Both ranges and the chariot reuse this pair. Share one texture set and
 // keep each original practice model available if the small file is missing.
 let schoolSticks;
 const practiceLoader={loadAsync(url){
  const match=/^assets\/egypt\/games\/throwing-stick-(left|right)\.glb$/.exec(url);
  if(!match||!limitTextures())return walk.loadAsync(url);
  schoolSticks??=loader.loadAsync('assets/egypt/games/school-sticks.glb?v=1').then(({scene})=>{
   const pair={};
   for(const side of ['left','right']){
    const stick=scene.getObjectByName('throwing-stick-'+side);
    if(!stick)throw Error('Missing practice stick');
    const group=new T.Group();group.add(stick);
    pair[side]={scene:group};
   }
   return pair;
  }).catch(()=>null);
  return schoolSticks.then(pair=>pair?.[match[1]]||walk.loadAsync(url));
 }};
 let loadOutside,outsideLoad=null,travelId=0,travel=null,travelTarget=null,loadRoom,loadCoffins;
 let practiceLoad=null;
 function preparePractice(){
  if(!outdoorGames||practiceLoad||!collection.collected.includes('throwing-sticks-ai'))return;
  practiceLoad=outdoorGames.init().then(()=>graphics.prepare(exteriorLink.outdoors)).catch(error=>{
   practiceLoad=null;
   console.warn(error);
   toast('Practice games could not load. Return outside to retry.');
  });
 }
 // Start the two large opening models while exploring the tomb.
 // Keep the files as blobs until the student actually moves the shrine.
 // Parsing, graphics preparation and the opening animation stay on demand.
 function clearingFile(url){
  const split=url.endsWith('.parts.json');
  const packed=window.TombWalkModels?.packedFile?.(url);
  let transfer=null,claimed=false;
  return {
   warm(){
    if(claimed||transfer)return transfer;
    const options={priority:'low'};
    transfer=(packed?packed.get(options):split
     ?window.ArtifactModelLoader.parts(url,options).then(parts=>new Blob(parts))
     :fetch(url,options).then(response=>response.ok?response.blob():null)
    ).catch(()=>null);
    return transfer;
   },
   async open(loader,loadModel=(decoder,file)=>decoder.loadAsync(file)){
    claimed=true;
    const pending=transfer||(packed?packed.get().catch(()=>null):null);
    transfer=null;
    const file=await pending;
    // A filter can block the package, return an HTML notice or truncate
    // the compressed stream. Retry via the existing normal loader in each case.
    const buffer=file&&(packed?await packed.unpack(file).catch(()=>null):await file.arrayBuffer());
    if(buffer){
     // Load the same GLB bytes into the ordinary texture-budgeted loader.
     // Published Mac models reference buffers and textures beside the GLB.
     const base=url.slice(0,url.lastIndexOf('/')+1);
     return new Promise((resolve,reject)=>loader.parse(buffer,base,resolve,reject));
    }
    return split?window.ArtifactModelLoader.load(loader,url):loadModel(loader,url);
   }
  };
 }
 const fullFiles=window.TombMacExterior?.clearingFiles(defs,clearingFile);
 const clearingActor=fullFiles?.actor??clearingFile('assets/egypt/chrome-v1/adventurer.glb');
 const clearingCoffins=fullFiles?.coffins??clearingFile('assets/egypt/walkthrough/study-coffins.glb?v=chrome-1');
 // Three measures animated meshes on first draw, visiting every vertex.
 // Cache their bounds during loading, while the other files are in flight.
 async function loadOpeningModel(){
  const gltf=await clearingActor.open(loader,roomModel);
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(mesh=>{
   if(mesh.isSkinnedMesh&&!mesh.boundingSphere)mesh.computeBoundingSphere();
  });
  return gltf;
 }
 let warmingClearing=false;
 function queueClearingFiles(){
  const link=navigator.connection;
  if(warmingClearing||link?.saveData||/2g$/.test(link?.effectiveType||''))return;
  const inside=()=>!document.hidden&&Rooms.connected(areas.active).includes('burial')&&!exteriorLink?.canOpen();
  if(!inside())return;
  warmingClearing=true;
  const start=async()=>{
   if(inside())await clearingCoffins.warm();
   if(inside())await clearingActor.warm();
   warmingClearing=false;
  };
  if(window.requestIdleCallback)window.requestIdleCallback(start,{timeout:1600});
  else setTimeout(start,900);
 }
 function showRoom(name){
  areas.show(name,false);
  queueClearingFiles();
  stairs.visible=name==='outside';
  const visible=Rooms.connected(name);
  for(const e of exhibits){
   e.inactive=!visible.includes(e.def.interaction==='burial-layer'&&exteriorLink?.canOpen()?'outside':e.room);
  }
  if(name!=='outside'){
   // Release characters at the doorway, even when the valley mesh is still in view.
   outdoorGames?.leaveValley?.();
   exteriorLink?.view(false);
  }
  else preparePractice();
  focus=null;detail.clear();
  $('asset-status').textContent=Rooms.labels[name];
 }
 const screenLoad=$('room-transition');
 const visited=new Set();
 let travelMeter=null;
 const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 function progress(text,count,total){
  if(!travelMeter)return;
  // A slow transfer can send thousands of chunks. Announce the step only
  // when it changes and move the meter in whole percent increments.
  const part=total?Math.floor(Math.min(1,count/total)*100)/100:0;
  const shown=travelMeter.done+part;
  if(travelMeter.caption===text&&travelMeter.shown===shown)return;
  travelMeter.shown=shown;
  if(travelMeter.caption!==text){
   $('room-step').textContent=text;
   travelMeter.caption=text;
  }
  const bar=$('room-progress');
  // Connected rooms each contribute one step. The last step covers the
  // first frame. The outdoor move reports its own six stages instead.
  if(bar.max!==travelMeter.rooms+1)bar.max=travelMeter.rooms+1;
  if(shown>bar.value)bar.value=shown;
  else if(!shown&&!bar.value)bar.removeAttribute('value');
 }
 // Keep the current area usable until preparation succeeds. Only the current
 // trip may place its objects, even if a previous request finishes late.
 function travelScreen(title,step,failure,prepare,destination,roomCount=0){
  putBack();clearInput();releaseMouse();
  const trip=++travelId,active=()=>travel===trip;
  travel=trip;suspended=true;
  const cancel=$('room-cancel'),retry=$('room-retry');
  return new Promise(resolve=>{
   function stopLoading(){
    if(!travelMeter)return;
    travelMeter=null;
    globalThis.TombArrival?.leave();
   }
   function finish(moved){
    stopLoading();
    travel=null;travelTarget=null;
    screenLoad.close();screenLoad.hidden=true;
    cancel.onclick=retry.onclick=null;
    cancel.disabled=false;
    suspended=false;clearInput();canvas.focus({preventScroll:true});
    resolve(moved);
   }
   async function attempt(){
    $('room-destination').textContent=title;
    $('room-hint').textContent='The first visit may take a minute.';
    retry.hidden=true;retry.onclick=null;
    $('room-progress').hidden=false;
    travelMeter={done:0,rooms:roomCount};
    $('room-progress').value=0;
    globalThis.TombArrival?.enter(destination);
    progress(step);
    try{
     // Paint the loading screen before any downloads or geometry work.
     await paint();
     if(!active())return;
     const arrive=await prepare(active);
     if(!active())return;
     cancel.disabled=true;
     await arrive();
     updateCamera();scene.updateMatrixWorld(true);render();
     progress('Ready',1,1);
     $('room-hint').textContent='';
     await paint();
     finish(true);
    }catch(error){
     if(!active())return;
     console.warn(error);
     stopLoading();
     testRun?.fail(failure);
     $('room-destination').textContent=failure;
     $('room-progress').hidden=true;
     $('room-step').textContent='Check your connection and try again.';
     $('room-hint').textContent='';
     cancel.disabled=false;
     retry.hidden=false;retry.onclick=attempt;
    }
   }
   cancel.onclick=()=>{if(active()&&!cancel.disabled)finish(false);};
   screenLoad.hidden=false;
   screenLoad.showModal();
   attempt();
  });
 }
 function transition(name,arrive){
  if(travel||!started||collection.busy||suspended)return;
  const entrance=areas.active==='outside'&&name!=='outside';
  const rooms=Rooms.connected(name);
  // Re-enter a prepared area immediately. Canceled and failed transfers
  // still use the progress screen until a successful arrival.
  if(rooms.every(room=>visited.has(room))){
   putBack();clearInput();releaseMouse();
   showRoom(name);arrive();updateCamera();
   return Promise.resolve(true);
  }
  return travelScreen(Rooms.loadingLabel(areas.active,name),
   entrance?'Preparing the entrance corridor…':'Preparing '+Rooms.labels[name]+'…',
   'Could not load '+(entrance?'the tomb':Rooms.labels[name]),async active=>{
    for(const room of rooms){
     travelTarget=room;
     if(room==='outside'){if(!await ensureOutside())throw Error('Valley unavailable');}
     else await loadRoom(room);
     if(!active())return;
     travelMeter.done++;
     const next=rooms[travelMeter.done];
     progress(next?'Preparing '+Rooms.labels[next]+'…':'Preparing your view…');
    }
    return ()=>{showRoom(name);arrive();};
   },name,rooms.length).then(moved=>{
    if(moved)for(const room of rooms)visited.add(room);
    return moved;
   });
 }
 function moveBurialOutside(){
  // The collection owns the Move action and is already busy for this trip.
  if(travel||!started||suspended||!exteriorLink?.openingGate.canTransport())return false;
  return travelScreen('Loading the outdoor study area…','Preparing the clearing…',
   'Could not load the burial assembly',async active=>{
    if(!await ensureOutside())throw Error('Valley unavailable');
    if(!active())return;
    return loadCoffins(active);
   },'clearing');
 }
 screenLoad.oncancel=event=>{event.preventDefault();$('room-cancel').click();};
 function shrineComplete(){
  return collection.stage>=4&&collection.collected.includes('burial-shrine-239-ai');
 }
 let nextGateHint=0;
 function crossDoor(next){
  // Never teleport past the packed shrine. The former shortcut is now
  // only used to stop movement at the mouth of the narrow passage.
  const gate=Rooms.approach(areas.active,{x:player.x,z:player.z,feet:foot},next,areas.active==='burial'&&!shrineComplete());
  if(!gate)return false;
  if(gate.name==='treasury'&&!shrineComplete()){
   // The lintel stops standing players slightly before the room trigger.
   if(!gate.enter&&(gate.passage||next.z-Rooms.doors.find(d=>d.low[0]==='treasury').at>.74))return false;
   if(performance.now()>nextGateHint||!$('toast').textContent.includes('shrines outside')){
    toast('Open and record the four shrines outside to enter the Treasury.');
    nextGateHint=performance.now()+3500;
   }
   return true;
  }
  if(!gate.enter)return false;
  transition(gate.name,()=>{
   if(gate.passage||gate.name==='burial'||gate.name==='annexe')return arriveRoom(gate.name);
   const f=resolveFloor(gate.x,gate.z,gate.name==='outside'||gate.name==='corridor'?foot:0.6);
   resetPosition(gate.x,gate.z,Number.isFinite(f)?f:foot,yaw,pitch);
   toast(Rooms.labels[gate.name]);
  });
  return true;
 }
 scene.background=new T.Color('#211a12');const camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.08,950);scene.add(camera);
 // Low residual light preserves silhouettes; the view-mounted beam lights the route.
 scene.background=new T.Color('#050403');scene.add(new T.HemisphereLight(0x8e9aab,0x302417,.035));
 const sunlight=new T.DirectionalLight(0xc4c0b2,.018);sunlight.position.set(2,8,-4);scene.add(sunlight);
 const flashlight=new T.SpotLight(0xffefd2,24,15,.48,.6,2);flashlight.position.set(.1,-.12,0);const beamTarget=new T.Object3D();beamTarget.position.set(0,-.08,-8);camera.add(beamTarget);flashlight.target=beamTarget;camera.add(flashlight);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;flashlight.castShadow=true;flashlight.shadow.mapSize.set(1024,1024);flashlight.shadow.camera.near=.12;flashlight.shadow.camera.far=15;flashlight.shadow.bias=-.0003;flashlight.shadow.normalBias=.015;
 const modelLOD=window.TombModelLOD.create({THREE:T,enabled:initialGraphics.id==='low'});
 const graphics=window.TombPerformance.create({renderer,scene,device:graphicsDevice,storage:preferences,search:location.search,prepareGeometry:root=>modelLOD.prepare(root),onChange:state=>{modelLOD.set(state.id==='low');modelLOD.prepare(scene);$('graphics-quality').value=state.mode;$('graphics-quality').querySelector('option[value="high"]').disabled=state.restricted;$('graphics-status').textContent=state.id!=='low'?'Detailed graphics active.':window.TombMac?'Faster graphics · 30 fps · smaller textures and no moving shadows.':state.restricted?'Chromebook graphics · up to 30 fps · the 3D view adjusts to this screen. Text and buttons stay sharp.':'Chromebook graphics · up to 30 fps · reduced detail in the tomb.';}});
 const lightModes=[...window.TombFlashlight.modes,{id:'off',label:'Off'}];
 let flashlightMode=2;
 function setFlashlightMode(index){
  flashlightMode=index;
  const mode=lightModes[index],button=$('flashlight-toggle');
  if(mode.id==='off'){
   // Keep the spotlight in the scene. Removing a light recompiles lit
   // materials on the first frame after a change.
   flashlight.intensity=0;
  }else window.TombFlashlight.apply(flashlight,index);
  button.textContent='Light: '+mode.label+' · L';
  button.dataset.lightMode=mode.id;
  button.setAttribute('aria-label','Light: '+mode.label+'. Press L for '+lightModes[(index+1)%lightModes.length].label+'.');
 }
 function cycleFlashlight(){
  const wasOff=lightModes[flashlightMode].id==='off';
  setFlashlightMode((flashlightMode+1)%lightModes.length);
  globalThis.TombEffects?.cue(wasOff?'on':lightModes[flashlightMode].id==='off'?'off':'beam');
 }
 $('flashlight-toggle').onclick=cycleFlashlight;
 setFlashlightMode(flashlightMode);
 // The beam and world lights stay on layer 0, outside the item pass.
 const inspectionLighting=window.TombMac?.createInspection(T)??window.TombDisplay.createInspection(T,camera);
 const stereo=new T.StereoCamera();stereo.eyeSep=.064;const targetRT=new T.WebGLRenderTarget(1,1),postScene=new T.Scene(),postCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const lensMat=new T.ShaderMaterial({uniforms:{image:{value:targetRT.texture},strength:{value:.12},swap:{value:false},verticalShift:{value:0},horizontalShift:{value:0},verticalBalance:{value:0},fitTest:{value:0},eyeAspect:{value:1},hudImage:{value:null}},vertexShader:'varying vec2 uvOut;void main(){uvOut=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:`
 uniform sampler2D image,hudImage;uniform float strength,verticalShift,horizontalShift,verticalBalance,fitTest,eyeAspect;uniform bool swap;varying vec2 uvOut;
 void main(){
 float eye=step(0.5,uvOut.x);float signEye=eye*2.0-1.0;
 vec2 local=vec2(uvOut.x*2.0-eye,uvOut.y);
 // Shift the entire eye image and the target through the same distortion path.
 local+=vec2(signEye*horizontalShift,signEye*verticalBalance*.5);
 vec2 p=(local-0.5)*2.0;float r=dot(p,p);
 vec2 sampleUV=0.5+0.5*p*(1.0+strength*r+0.1*strength*r*r);sampleUV.y+=verticalShift;
 if(fitTest>0.5){
   vec2 d=(sampleUV-vec2(.5,.5))*vec2(eyeAspect,1.0);float radius=length(d);
   float dotMask=1.0-smoothstep(.009,.013,radius);
   gl_FragColor=vec4(mix(vec3(.012,.018,.026),vec3(.75,1.0,.9),dotMask*(fitTest<1.5?1.0:0.0)),1.0);
 }else if(any(lessThan(sampleUV,vec2(0.0)))||any(greaterThan(sampleUV,vec2(1.0)))){gl_FragColor=vec4(0.0,0.0,0.0,1.0);}
 else{float srcEye=swap?1.0-eye:eye;gl_FragColor=texture2D(image,vec2((sampleUV.x+srcEye)*0.5,sampleUV.y));}
 #include <tonemapping_fragment>
 // Keep interface whites and dark panels independent of the room exposure.
 if(all(greaterThanEqual(sampleUV,vec2(0.0)))&&all(lessThanEqual(sampleUV,vec2(1.0)))){vec4 hud=texture2D(hudImage,sampleUV);gl_FragColor.rgb=mix(gl_FragColor.rgb,hud.rgb,hud.a);}
 #include <colorspace_fragment>
 }`});
 postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),lensMat));
 const picking=window.TombPicking.create({THREE:T,bvh:window.MeshBVHLib});
 const ray=picking.configure(new T.Raycaster()),floorRay=new T.Raycaster(),v3=new T.Vector3(),down=new T.Vector3(0,-1,0),normal=new T.Vector3(),normalMatrix=new T.Matrix3();
 let inspectionDetail,selectedContent;
 const detail={
  clear(){
   const previous=selectedContent;
   selectedContent=null;
   previous?.releaseOriginal?.();
   inspectionDetail?.clear();
   $('detail-status').textContent='';
  },
  focus(item){
   if(!item)return this.clear();
   if(item.canopic||item.canopicKey)return;
   // These GLBs already include their inspection maps. Fetching the desktop
   // texture again would replace them with a much larger copy.
   if(walk.hasDetail?.(item.def.id)){
    if(!walk.isCabinetItem(item.def.id)||selectedContent===item)return;
    this.clear();
    selectedContent=item;
    const current=()=>selectedContent===item;
    $('detail-status').textContent='Loading detail…';
    return walk.inspect(item,current).then(()=>{
     if(current())$('detail-status').textContent='Detail ready';
    }).catch(()=>{
     if(current())$('detail-status').textContent='Showing the preview. Select again to retry.';
    });
   }
   if(!inspectionDetail){
    const detailManifest=fetch('assets/egypt/detail/manifest.json?v=shabti-pair-1').then(r=>{if(!r.ok)throw Error('Detail manifest unavailable');return r.json();}).then(data=>window.TombDisplay.linkDetailMaps(data,!!window.TombMac));
    const anisotropy=Math.min(Math.max(2,graphics.settings.anisotropy),renderer.capabilities.getMaxAnisotropy());
    // Decode oversized study maps off the main thread. A 4K map plus
    // mipmaps costs about 85 MiB before any other surfaces in the scene.
    const dimensions=new Map();
    const manifest=detailManifest.then(data=>{
     for(const artifact of Object.values(data.artifacts)){
      for(const slots of Object.values(artifact.materials||{})){
       for(const map of Object.values(slots))dimensions.set(map.url,map);
      }
     }
     return data;
    });
    // On the student profile the throne has a separate 4K map. Keep
    // its JPEG for return visits. Decoded bitmaps are still disposable.
    let thronePhoto;
    async function loadTexture(url){
     const {width,height}=dimensions.get(url)||{};
     const edge=Math.max(width,height);
     if(!limitTextures()||!(edge>2048)||!window.createImageBitmap)return new T.TextureLoader().loadAsync(url);
     const level=!window.TombMac&&window.TombDisplay.studyMip?.(url,width,height);
     if(level){
      try{return await new T.TextureLoader().loadAsync(level);}
      catch{/* A missing optimized file must not prevent inspection. */}
     }
     const throne=!window.TombMac&&url==='assets/egypt/chrome-v1/throne-color.jpg';
     let file=throne&&thronePhoto;
     if(!file){
      const response=await fetch(url);
      if(!response.ok)throw Error('Detail unavailable');
      file=await response.blob();
     }
     const bitmap=await createImageBitmap(file,{
      resizeWidth:Math.max(1,Math.round(width*2048/edge)),resizeHeight:Math.max(1,Math.round(height*2048/edge)),
      resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'
     });
     if(throne)thronePhoto=file;
     const texture=new T.Texture(bitmap);
     texture.needsUpdate=true;
     return texture;
    }
    inspectionDetail=window.ArtifactDetail.create({manifest,loadTexture,anisotropy,onStatus:message=>$('detail-status').textContent=message});
   }
   return inspectionDetail.focus(item);
  }
 };
 const interiorBackground=scene.background.clone(),exteriorBackground=new T.Color('#c4d7dd');
 const colliders=[],exhibits=[],accessRamps=[],entryBlocks=[];let rampsEnabled=true;const solidMeshes=()=>colliders.filter(o=>(o.userData.outdoorSolid||o.parent===stairs||window.TombCollection.visible(o))&&(!Number.isInteger(o.userData.nestingIndex)||o.userData.nestingIndex===burialLayers.stage||burialLayers.stage>=4&&o.name.startsWith('added-interior-')));
 // Doors block interaction rays while remaining walkable.
 const visibleColliders=()=>solidMeshes().concat(areas.thresholds.filter(pane=>pane.visible));
 const walkingMeshes=()=>solidMeshes().concat(rampsEnabled?accessRamps:[]);
 let collisionWorld=null,bodyHeight=PLAYER.height,crouched=false;const bodyRadius=PLAYER.radius,standingHeight=PLAYER.height,crouchingHeight=PLAYER.crouch;const eyeHeight=()=>bodyHeight-(PLAYER.height-PLAYER.eye);let tomb=null,started=false,mode='landscape',held=null,focus=null,yaw=Math.PI/2,pitch=-.14,foot=.6,player=new T.Vector3(3,2.25,-5.5),lastTime=0,lastPad={},learning=false,pickButton=Number(preferences.getItem('tomb-pick-button')||1),sensorEnabled=false,sensorSeen=false,sensorBase=null,headYawOffset=0,sensorData=null,suspended=false;
 let fitSettings=C.viewerSettings(),landscapeFov=72,lastInput='mouse',currentRunning=false,runMotion=C.locomotionStep(null,0);const reduceRunMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const keys=new Set(),touch={forward:0,backward:0,left:0,right:0},orientation=new T.Quaternion(),sensorEuler=new T.Euler(),sensorAdjust=new T.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5)),screenQ=new T.Quaternion(),manualPitchQ=new T.Quaternion(),pitchAxis=new T.Vector3(1,0,0);
 let releaseBeforeLearning=false;
 function mapPickButton(index,save){
  pickButton=Number.isInteger(index)&&index>=0&&index<=31?index:1;
  const select=$('pick-mapping'),value=String(pickButton);
  if(pickButton>1){
   let option=select.querySelector('option[data-learned]');
   if(!option){
    option=document.createElement('option');
    option.dataset.learned='';
    select.append(option);
   }
   option.value=value;
   option.textContent='Learned button '+value;
  }
  select.value=value;
  learning=false;
  if(save){
   preferences.setItem('tomb-pick-button',value);
   $('mapping-status').textContent='Pick up is mapped to button '+value+'.';
  }
 }
 mapPickButton(pickButton,false);
 // Keep the open center clear of narrow finds. A dark rim separates the
 // yellow from gold artifacts and the sunlit sand outside the tomb.
 const ringStyle={depthTest:false,depthWrite:false,transparent:true,toneMapped:false,fog:false};
 const ring=new T.Mesh(new T.RingGeometry(10,14,64),new T.MeshBasicMaterial({...ringStyle,color:0xd39b00}));
 const rim=new T.Mesh(new T.RingGeometry(8.5,15.5,64),new T.MeshBasicMaterial({...ringStyle,color:0x291b05,opacity:.9}));
 ring.position.z=-1;ring.renderOrder=101;rim.renderOrder=100;ring.add(rim);camera.add(ring);
 function updateCompactHud(pad){let notice=$('toast').textContent;if(/Head tracking is unavailable|No phone motion received/.test(notice))notice='Mouse: WASD to move; drag to look.';const aimed=focus?.def||collection.aimedItem,target=doorDirections()||notice||(held?'Holding '+(labelFor(held.def)):aimed?labelFor(aimed):'Look at an artifact to pick it up'),mouse=!pad&&lastInput==='mouse';document.body.classList.toggle('mouse-input',mouse);const move=pad?'Left stick: move · right stick: look':mouse?(mode==='cardboard'?'Hold left: walk · move mouse: steer':'WASD / arrows: move · drag: look'):'WASD: move · arrows: look';const action=held?(pad?'A / B: return · X / Y: rotate':mouse?'Drag to turn or tilt':'E / Q: return · Z / X: rotate'):(pad?'A: pick up · X: jump':mouse?'Left click: pick up · right click: jump':'E: pick up · tap Space: jump');const stance=duckingAtDoor?'Crouching under the doorway':crouched?'C to stand':held?'Scroll to zoom':pad?'ZL to move slowly · C to crouch':'C to crouch · Space to jump';for(const[selector,text]of [['.vr-target, .compact-target',target],['.vr-move-hint, .compact-move-hint',move],['.vr-action-hint, .compact-action-hint',action],['.vr-stance-hint, .compact-stance-hint',stance]])for(const el of document.querySelectorAll(selector))if(el.textContent!==text)el.textContent=text;}
 let lastLabel='';function label(text){if(text===lastLabel)return;lastLabel=text;$('target-status').textContent=text;}
 let toastTimer;function toast(text){$('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').textContent=''},6500)}
 function floorAt(x,z,previous=.6){if(collisionWorld?.floorAt)return collisionWorld.floorAt(x,z,previous+.42,.84);floorRay.set(new T.Vector3(x,previous+.43,z),down);floorRay.far=1;const hits=floorRay.intersectObjects(walkingMeshes(),false);for(const h of hits){if(!h.face)continue;normalMatrix.getNormalMatrix(h.object.matrixWorld);normal.copy(h.face.normal).applyNormalMatrix(normalMatrix);if(Math.abs(normal.y)>.65&&C.walkableStep(previous,h.point.y))return h.point.y}return NaN}
 function resolveFloor(x,z,guess){const surface=exteriorLink?.floorHeight(x,z,guess+.43);if(Number.isFinite(surface))return surface;let f=floorAt(x,z,guess);if(Number.isFinite(f))return f;if(collisionWorld?.floorAt)return collisionWorld.floorAt(x,z,2,4);floorRay.set(new T.Vector3(x,6,z),down);floorRay.far=8;const hits=floorRay.intersectObjects(walkingMeshes(),false);for(const h of hits){normalMatrix.getNormalMatrix(h.object.matrixWorld);normal.copy(h.face.normal).applyNormalMatrix(normalMatrix);if(Math.abs(normal.y)>.8&&h.point.y<2)return h.point.y}return NaN}
 function buildCollision(){const triangles=[],point=new T.Vector3();for(const mesh of walkingMeshes()){mesh.updateWorldMatrix(true,false);const geometry=modelLOD.source(mesh),position=geometry.getAttribute('position'),index=geometry.index;if(!position)continue;const count=index?index.count:position.count;for(let i=0;i<count;i+=3){const points=[];for(let k=0;k<3;k++){point.fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(mesh.matrixWorld);points.push(point.toArray())}triangles.push(points)}}collisionWorld=Collision.createWorld(triangles,1);}
 function blocked(from,to){const direction=to.clone().sub(from),distance=direction.length();if(distance<.03)return false;ray.set(from,direction.normalize());ray.far=distance-.03;return ray.intersectObjects(visibleColliders(),false).some(hit=>hit.distance>.03)}
 function groundBelow(x,z,ceiling,meshes=null){const surface=exteriorLink?.floorHeight(x,z,ceiling);if(collisionWorld?.floorAt&&!meshes){const indexed=collisionWorld.floorAt(x,z,ceiling+.025,200);return Number.isFinite(indexed)?Number.isFinite(surface)?Math.max(surface,indexed):indexed:Number.isFinite(surface)?surface:NaN;}floorRay.set(new T.Vector3(x,ceiling+.025,z),down);floorRay.far=200;for(const h of floorRay.intersectObjects(meshes||walkingMeshes(),false)){if(!h.face)continue;normalMatrix.getNormalMatrix(h.object.matrixWorld);normal.copy(h.face.normal).applyNormalMatrix(normalMatrix);if(Math.abs(normal.y)>.65&&h.point.y<=ceiling+.03)return Number.isFinite(surface)?Math.max(surface,h.point.y):h.point.y;}return Number.isFinite(surface)?surface:NaN;}
 function supportFloor(x,z,previous){let best=-Infinity;for(const[dx,dz]of [[0,0],[bodyRadius,0],[-bodyRadius,0],[0,bodyRadius],[0,-bodyRadius]]){const f=groundBelow(x+dx,z+dz,previous);if(Number.isFinite(f))best=Math.max(best,f);}return best===-Infinity?NaN:best;}
 let lowDoorHint=false,duckingAtDoor=false;
 const treasuryDoor=Rooms.doors.find(d=>d.low[0]==='treasury');
 function doorDirections(){
  // Each side room is behind a black loading plane. If the player pauses
  // close to it, the plane fills the view even with the flashlight on.
  if(!crouched||held||window.TombMac||mode!=='landscape'||!shrineComplete()||
     Math.abs(player.z-treasuryDoor.at)>.76||player.x<treasuryDoor.min||player.x>treasuryDoor.max)return '';
  if(areas.active==='burial')return 'Walk through to the Treasury';
  if(areas.active==='treasury')return 'Walk through to the burial chamber';
  return '';
 }
 function walkUnderLintel(step){
  if(window.TombMac||mode!=='landscape'||held||!jumpState.grounded||
     !(touch.forward||touch.backward||touch.left||touch.right)||!shrineComplete())return false;
  const gate=Rooms.approach(areas.active,player,{x:player.x+step.x,z:player.z+step.z},false);
  if(gate?.name!=='treasury'&&!(gate?.name==='burial'&&areas.active==='treasury'))return false;
  // The collision solver found room for the crouched player. Lower the
  // camera normally, then let the next movement go through the usual tests.
  duckingAtDoor=crouched=true;
  return true;
 }
 function move(side,forward,dt){if(!collisionWorld)return;const step=C.movement(side,forward,yaw,C.locomotionSpeed({outside:exteriorLink?.outside(player.x,player.z,foot),running:currentRunning,precision:currentPrecision,crouched}),dt),next=collisionWorld.move({x:player.x,z:player.z,feet:foot},step.x,step.z,{radius:bodyRadius,height:bodyHeight,airborne:!jumpState.grounded,allowDrop:true,autoCrouchHeight:!crouched?crouchingHeight:null,floorAt:(x,z,previous)=>{const support=supportFloor(x,z,previous+.42),surface=exteriorLink?.outside(player.x,player.z,previous)?exteriorLink.floorHeight(x,z):NaN;return Number.isFinite(surface)?Math.max(Number.isFinite(support)?support:-Infinity,surface):support;}});
 // The lip can stop a standing player before the collision-adjusted
 // position reaches the doorway. Check the intended step on both sides.
 if((areas.active==='antechamber'||areas.active==='annexe')&&jumpState.grounded){
  const door=Rooms.doors.find(d=>d.high[0]==='annexe');
  const sign=areas.active==='annexe'?-1:1;
  const x=player.x+step.x,lip=sign*(door.at-player.z-step.z);
  if(step.z*sign>0&&Math.abs(step.z)>=Math.abs(step.x)*.4&&lip<=.72&&lip>=-.08&&
     x>=door.min-.02&&x<=door.max+.02){
   if(crossDoor({x:(door.min+door.max)/2,z:door.at}))return;
  }
 }
 if(areas.active==='burial'&&!shrineComplete()&&crossDoor({x:player.x+step.x,z:player.z+step.z}))return;
 // Other low doorways still use the crouch control.
 if(next.crouched){
  if(walkUnderLintel(step))return;
  if(!lowDoorHint)toast('Press C to crouch under the low doorway.');
  lowDoorHint=true;return;
 }
 lowDoorHint=false;
 if(exteriorLink&&!exteriorLink.valid(next.x,next.z))return;
 if(crossDoor(next))return;
 player.x=next.x;player.z=next.z;foot=next.feet;
 const room=Rooms.walkRoom(areas.active,player.x,player.z);
 if(room!==areas.active){
  // Running reaches the chamber before the stairway message expires.
  // Clear that label at the threshold without dismissing a clue or warning.
  if($('toast').textContent===Rooms.labels[areas.active]){
   clearTimeout(toastTimer);$('toast').textContent='';
  }
  showRoom(room);
 }
 }
 function toggleCrouch(){
  if(crouched&&collisionWorld&&!collisionWorld.clear(player.x,player.z,foot,standingHeight,bodyRadius)){
   toast('There is not enough headroom to stand here.');return;
  }
  crouched=!crouched;
  if(crouched&&$('toast').textContent==='Press C to crouch under the low doorway.')toast('Press C to stand once clear.');
 }
 function updateStance(dt){
  if(duckingAtDoor){
   if(!crouched)duckingAtDoor=false;
   else if((Math.abs(player.z-treasuryDoor.at)>1.1||player.x<treasuryDoor.min||player.x>treasuryDoor.max)
     &&collisionWorld.clear(player.x,player.z,foot,standingHeight,bodyRadius))duckingAtDoor=crouched=false;
  }
  const message=duckingAtDoor?'Crouching under the doorway':crouched?'Crouched · C to stand':bodyHeight<standingHeight-.03?'Standing up…':'C to crouch · Space to jump';
  if($('stance-status').textContent!==message)$('stance-status').textContent=message;const target=crouched?crouchingHeight:standingHeight,next=bodyHeight+(target-bodyHeight)*Math.min(1,dt*14);if(next<=bodyHeight||!collisionWorld||collisionWorld.clear(player.x,player.z,foot,next,bodyRadius))bodyHeight=Math.abs(next-target)<.002?target:next;}

 const rooms={antechamber:[2.45,-6.08,.6,Math.PI],burial:[.25,-4.35,.6,Math.PI/2],treasury:[-4.55,-7.5,0,0],annexe:[5.8,-1.26,-.34,1.98,-.64],corridor:[2.45,-7.93,.66,0]};
 function aimBurialLayer(){const id=window.BurialLayers.layers[burialLayers.stage].id,e=exhibits.find(e=>e.def.id===id),goal=e?new T.Box3().setFromObject(e.group).getCenter(new T.Vector3()):burialLayers.stoneObjects.reduce((box,o)=>box.union(new T.Box3().setFromObject(o)),new T.Box3()).getCenter(new T.Vector3());yaw=Math.atan2(-(goal.x-player.x),-(goal.z-player.z));pitch=Math.atan2(goal.y-player.y,Math.hypot(goal.x-player.x,goal.z-player.z));}

 function arriveRoom(name){
  if(name==='outside')return arriveOutside();
  const [x,z,base,heading,tilt=-.14]=rooms[name],f=resolveFloor(x,z,base);
  resetPosition(x,z,Number.isFinite(f)?f:base,heading,tilt);
  const search=name==='burial'&&exteriorLink?.canOpen()&&!collection.collected.includes('fan-ai');
  toast(search?'Look for the fan on the floor where the shrines stood.':Rooms.labels[name]);
 }
 function exhibitOffsets(id){const directions=id==='nested-coffins-ai'?[[0,1],[0,-1],[-1,0],[1,0]]:[[-1,0],[1,0],[0,1],[0,-1]];const result=[];for(const radius of [1.7,1.35,2.1]){for(const [x,z]of directions)result.push([x*radius,z*radius]);for(const x of [-1,1])for(const z of [-1,1])result.push([x*radius/Math.SQRT2,z*radius/Math.SQRT2])}for(const radius of [1.1,.8,2.5])for(let i=0;i<24;i++)result.push([Math.cos(i*Math.PI/12)*radius,Math.sin(i*Math.PI/12)*radius]);return result;}
 function teachingTarget(e){
  const center=e.group.getWorldPosition(new T.Vector3());if(!e.def.placement)return center.add(new T.Vector3(0,e.def.targetLift||0,0));
  if(!e.aimPoint){e.group.updateWorldMatrix(true,true);let best=center.clone(),distance=Infinity;const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();e.model.traverse(mesh=>{if(!mesh.isMesh)return;const pos=mesh.geometry.attributes.position,ids=mesh.geometry.index,count=ids?ids.count:pos.count,step=Math.max(3,Math.floor(count/900)*3);for(let i=0;i+2<count;i+=step){a.fromBufferAttribute(pos,ids?ids.getX(i):i);b.fromBufferAttribute(pos,ids?ids.getX(i+1):i+1);c.fromBufferAttribute(pos,ids?ids.getX(i+2):i+2);a.add(b).add(c).divideScalar(3);mesh.localToWorld(a);const d=a.distanceToSquared(center);if(d<distance){distance=d;best.copy(a);}}});e.aimPoint=e.group.worldToLocal(best);}
  return e.group.localToWorld(e.aimPoint.clone());
 }
 function clearTeachingView(eye,goal,exhibit){
  const ray=picking.configure(new T.Raycaster(eye,goal.clone().sub(eye).normalize(),.08,3.2));scene.updateMatrixWorld(true);const hit=ray.intersectObjects(exhibits.filter(e=>e.ready&&!e.inactive&&e.group.visible).map(e=>e.group),true).find(h=>window.TombCollection.visible(h.object));if(!hit)return false;let object=hit.object;while(object&&object!==exhibit.group)object=object.parent;return object===exhibit.group;
 }
 function visitExhibit(id){
  const e=exhibits.find(x=>x.def.id===id);
  if(!e||travel||collection.busy)return;
  if(e.room==='treasury'&&!testRun&&!shrineComplete()){
   toast('Open and record the four shrines outside to enter the Treasury.');return;
  }
  if(collection.collected.includes(id)){notebook.open(id);return;}
  if(id==='fan-ai'&&!exteriorLink.canOpen()){
   toast('Move the shrines outside, then return to the burial chamber to find the fan.');return;
  }
  if(e.discoveryLocked){toast('Open the innermost coffin outside to reveal this find.');return;}
  const layer=e.def.interaction==='burial-layer',room=layer&&exteriorLink.canOpen()?'outside':e.room;
  transition(room,()=>{
   if(room==='outside'&&layer){
    const c=exteriorLink.center;
    resetPosition(c.x,c.z-6.3,exteriorLink.height(c.x,c.z),Math.PI,0);
   }else if(room!=='outside')arriveRoom(room);
   if(layer){aimBurialLayer();collection.open();return;}
   if(!e.ready)return;
   approachExhibit(e,id);
  });
 }
 function approachExhibit(e,id){
  const [x,z]=e.def.pos,offsets=exhibitOffsets(id);
  const origin={position:player.clone(),foot,yaw,pitch,sensorBase};
  const classroom=!window.TombMac&&mode==='landscape';
  if(classroom&&e.room==='antechamber'){
   // The landing belongs to the burial chamber while walking. Prefer a
   // viewpoint that stays in the room named by the exhibit link. Leave
   // enough space in front of either long couch to see its outline.
   const couch=id==='funerary-bed'||id==='funerary-bed-ai';
   const sameRoom=([dx,dz])=>Rooms.walkRoom(e.room,x+dx,z+dz)===e.room;
   offsets.sort((a,b)=>Number(sameRoom(b))-Number(sameRoom(a))||
    (couch?Math.hypot(...b)-Math.hypot(...a):0));
  }
  const goal=teachingTarget(e);
  for(const [dx,dz] of offsets){
   const px=x+dx,pz=z+dz;
   if(Rooms.roomAt(px,pz)!==e.room)continue;
   const floor=resolveFloor(px,pz,e.ground);
   if(!Number.isFinite(floor)||!collisionWorld.clear(px,pz,floor,bodyHeight,bodyRadius))continue;
   const eye=new T.Vector3(px,floor+eyeHeight(),pz);
   if(blocked(eye,goal)||!clearTeachingView(eye,goal,e))continue;
   foot=floor;player.copy(eye);
   yaw=Math.atan2(-(goal.x-px),-(goal.z-pz));
   updateCamera();
   pitch=Math.atan2(goal.y-camera.position.y,Math.hypot(goal.x-camera.position.x,goal.z-camera.position.z));
   sensorBase=null;updateCamera();
   // The camera sits forward of the movement capsule. At this final pose,
   // a closer chair or bed can cover a target that was clear from the eye.
   if(classroom&&pickNearby()!==e)continue;
   canvas.focus({preventScroll:true});toast('');return;
  }
  player.copy(origin.position);foot=origin.foot;yaw=origin.yaw;
  pitch=origin.pitch;sensorBase=origin.sensorBase;updateCamera();
  toast('Walk toward this exhibit using the movement controls.');
 }
 // Render held copies in their own depth pass so walls cannot hide them,
 // while preserving depth between the copy's own surfaces in both eye views.
 function inspectLayer(item){modelLOD.inspect(item.model,true);item.home.layers=[];item.group.traverse(o=>{item.home.layers.push({object:o,mask:o.layers.mask});o.layers.set(3);});}
 function restoreLayer(item){detail.clear();item.releaseOriginal?.();modelLOD.inspect(item.model,false);for(const entry of item.home.layers||[])entry.object.layers.mask=entry.mask;inspectionLighting.release();}
 function cabinetUI(){const panel=$('headrest-contents');if(!panel)return;const activity=isStudyCabinet(held)?null:held?.cabinet;panel.hidden=!activity;if(!activity)return;const painted=held.def.id==='painted-chest';panel.setAttribute('aria-label',painted?'Painted chest contents':'Headrest cabinet contents');let record=panel.querySelector('[data-chest-record]');if(!record){record=document.createElement('details');record.dataset.chestRecord='';const summary=document.createElement('summary');summary.textContent='Recorded contents';const text=document.createElement('p');text.textContent='Carter listed decorated clothing, a gilded wooden headrest, sandals, a glove, two necklaces and small beadwork objects. This display contains three generated footwear comparisons.';const link=document.createElement('a');link.href='https://www-griffith.ames.ox.ac.uk/gri/carter/021-c021-2.html';link.target='_blank';link.rel='noopener';link.textContent='Carter’s contents card';record.append(summary,text,link);panel.append(record);}record.hidden=!painted;$('headrest-main-name').textContent=playLabel(activity.selectedName);panel.querySelector('p:not(#headrest-main-name)').textContent='Choose a floating item or select below. Collect the contents before their box.';if(panel.dataset.containerId!==held.def.id){panel.dataset.containerId=held.def.id;const buttons=panel.querySelector('div');buttons.replaceChildren();for(const item of [{id:'box',name:'Box'},...activity.items]){const b=document.createElement('button');b.dataset.headrest=item.id;b.textContent=playLabel(item.name);b.onclick=()=>chooseHeadrest(item.id);buttons.append(b);}}for(const button of panel.querySelectorAll('[data-headrest]')){const id=button.dataset.headrest;button.disabled=id!=='box'&&(!activity.items.find(i=>i.id===id)?.ready||activity.items.find(i=>i.id===id)?.collected);button.setAttribute('aria-pressed',String(activity.state.selected===id));}}
 function isStudyCabinet(item){
  return !!item?.cabinet&&mode==='landscape';
 }
 function chooseHeadrest(id){
  if(!held?.cabinet)return;
  if(isStudyCabinet(held)&&(!choosingContent()||id==='box'))return;
  detail.clear();
  if(!held.cabinet.select(id))return;
  if(mode==='landscape'&&id!=='box'){
   // The cabinet supplies a separate, centered inspection copy for each
   // headrest or sandal. Leave the floating choices and hinged box intact.
   const container=held,{def,group}=container.cabinet.inspectTarget();
   const model=group.children[0];
   container.group.visible=false;
   holdArtifact({def:{...def,room:def.room||container.room},group,model,container});
   return;
  }
  held.group.position.set(0,-.16,-1.1);
  held.group.rotation.set(0,0,0);
  held.clipQuaternion=null;
  cabinetUI();containerCollectionUI();
 }
 function holdArtifact(item){
  held=item;
  globalThis.TombEffects?.cue('lift');
  const {group}=item;
  item.home={parent:group.parent,position:group.position.clone(),quaternion:group.quaternion.clone(),scale:group.scale.clone()};
  if(item.container){
   group.removeFromParent();
   group.updateMatrixWorld(true);
   const size=new T.Box3().setFromObject(group).getSize(new T.Vector3());
   item.def.size=Math.max(size.x,size.y,size.z);
  }
  inspectLayer(item);upgradeHeld(item);
  camera.add(group);positionHeld();
  if(!isStudyCabinet(item))item.cabinet?.open();
  item.canopic?.open();
  cabinetUI();containerCollectionUI();
  $('put-back').disabled=false;
  $('collect-held').hidden=true;
  focus=null;
  if(mode==='landscape'){openStudy();return;}
  canvas.focus({preventScroll:true});
  toast('Holding '+(labelFor(item.def))+'. Drag to turn or tilt · scroll to zoom · right-click to return.');
 }
 function positionHeld(){
  // Open containers need space below the floating choices.
  const single=mode==='landscape'&&!held.cabinet&&!held.canopic;
  const span=single?Math.min(.78,1.03*2*Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect)*.53):.63;
  held.group.position.set(0,single?0:-.16,-1.03);
  held.group.rotation.set(...(held.def.inspectRotation||held.def.analysisRotation||[0,0,0]));
  held.group.scale.setScalar(span/held.def.size);
  held.clipQuaternion=null;
 }
 function pickup(point){
  if(travel)return;
  if(studyDialog.open){
   if(point&&held.canopic){
    chooseCanopic(held.canopic.hit(point,camera));
   }else if(point&&choosingContent()){
    const id=held.cabinet.floatingHit(point,camera);
    if(id)chooseHeadrest(id);
   }
   return;
  }
  if(collection.busy){collection.interact();return;}
  if(!held){
   select(point);
   if(outdoorGames?.interact(point))return;
   const activity=chariotWorkshop?.target(point);
   if(activity){activity.action();return;}
  }
  if(!held&&focus&&collection.studyFind(focus)){focus=null;return;}
  if(collection.interact(!held&&(!focus||focus.def.interaction==='burial-layer'),point))return;
  if(held?.cabinet){
   const id=held.cabinet.hit(point||new T.Vector2(0,0),camera);
   if(id){chooseHeadrest(id);return;}
  }
  if(coffinActivity?.active){toast('Use the coffin controls to place, open or return the copies.');return;}
  if(held){if(held.cabinet||held.canopic)putBack();return;}
  if(!focus?.ready){toast('Look at a nearby artifact first.');return;}
  if(focus.def.interaction==='burial-layer'){collection.open();return;}
  holdArtifact(focus);
 }
 async function upgradeHeld(item){
  // Sharpen just the painted enclosures, without reparsing the assembly
  // or blocking the controls while the image downloads.
  if(item.canopic&&mode==='landscape')notebook.prepareCanopic(item.canopic);
  if(item.canopic||item.canopicKey)return;
  const home=item.home,current=()=>held===item&&item.home===home;
  item.loadingDetail=true;
  try{
   // detail.focus owns the upgrades for selected cabinet contents.
   if(!item.container&&walk.inspect)await walk.inspect(item,current);
   if(current()){item.clipQuaternion=null;await detail.focus(item.cabinet?item.cabinet.inspectTarget():item);}
  }catch(error){
   if(current())toast('Original detail unavailable. You can still examine the walking copy.');
   console.warn(error);
  }finally{
   if(current()){
    item.loadingDetail=false;
    if(studyDialog.open)study.loading(false);
   }
  }
 }
 function primaryAction(){if(held&&!held.cabinet&&!held.canopic)collectHeld();else pickup();}
 function returnToPlace(item){
  restoreLayer(item);
  if(item.home.parent)item.home.parent.add(item.group);else item.group.removeFromParent();
  item.group.position.copy(item.home.position);
  item.group.quaternion.copy(item.home.quaternion);
  item.group.scale.copy(item.home.scale);
  item.cabinet?.close();
  item.canopic?.close();
  // A new pickup can arrive before the next world render after Close.
  item.group.updateWorldMatrix(true,true);
 }
 function finishInspection(item){
  returnToPlace(item);
  if(item.container){
   item.container.group.visible=true;
   returnToPlace(item.container);
  }
  held=null;
  focus=null;
  $('collect-held').hidden=true;
  $('put-back').disabled=true;
  cabinetUI();
  containerCollectionUI();
  if(studyDialog.open){
   studyDialog.close();
   $('viewport').append(canvas);
   canvas.setAttribute('aria-label',walkLabel);
   renderer.setClearColor(walkColor);
   clearInput();
   resize();
   lastSelection=-Infinity;
  }
  canvas.focus({preventScroll:true});
 }
 function collectHeld(event){
  if(!held||collection.busy||(cabinetRun&&event?.detail>1))return;
  const canopic=held.canopic||held.container?.canopic;
  if(canopic&&mode==='landscape'){
   if(!(event?.detail>1))advanceCanopic(canopic);
   return;
  }
  if(isStudyCabinet(held)||cabinetRun){advanceCabinet();return;}
  if(held.cabinet||held.canopic)return;
  const item=held,instant=studyDialog.open;
  if(instant&&item.loadingDetail)return;
  if(collection.collectArtifact(item.def,item.model,()=>{
   if(held===item)finishInspection(item);
   if(item.container)item.container.cabinet.collect(item.def.id);
   else item.group.visible=false;
   if(instant)toast('Added to Pixel book · '+labelFor(item.def));
  },{autoConfirm:true,instant})){
   $('collect-held').hidden=true;
   $('put-back').disabled=true;
  }
 }
 function putBack(){
  if(!held||cabinetRun)return;
  if(held.canopicKey){backToCanopic();return;}
  if(held.canopic?.stage&&mode==='landscape')return;
  const name=labelFor(held.def);
  finishInspection(held);
  toast('Returned '+name+'.');
 }

 // Move the existing canvas into the left pane. The detailed object stays
 // on its isolated lighting layer, with the room and locomotion paused.
 const studyDialog=$('inspector'),walkLabel=canvas.getAttribute('aria-label'),walkColor=new T.Color();
 const study=window.TombInspector.mount(studyDialog,{
  labelFor,collect:collectHeld,close:putBack,zoom:constrainInspection,reset:resetStudy
 });
 // Keep the same notes pane while the student chooses the contents of a box.
 let cabinetRun=null;
 const studyAction=$('study-collect'),studyClose=$('close-inspector');
 const studyProgress=document.createElement('p');
 studyProgress.id='headrest-progress';
 studyProgress.setAttribute('role','status');
 studyProgress.hidden=true;
 // Small floating objects can be closer together than a fingertip.
 // Keep each shortcut bound to its original slot as the box empties.
 const studyChoices=document.createElement('div');
 if(!globalThis.TombMac)studyChoices.id='headrest-choices';
 studyChoices.setAttribute('role','group');
 studyChoices.setAttribute('aria-labelledby','headrest-progress');
 studyChoices.hidden=true;
 const choiceNames={
  'sandals-decorated-user':'Decorated','sandals-beaded-user':'Beaded','sandals-strapped-user':'Strapped',
  'headrest-blue':'Turquoise','headrest-azure':'Dark blue','headrest-ai':'Ivory','headrest-folding':'Folding'
 };
 function offerContents(){
  const buttons=[];
  held.cabinet.items.forEach((item,i)=>{
   const b=document.createElement('button'),number=document.createElement('span');
   b.type='button';b.title=item.name;
   b.disabled=item.collected;
   const label=choiceNames[item.id]||item.name;
   if(item.collected){
    number.textContent='✓';
    b.setAttribute('aria-label',label+' · collected');
   }else{
    b.setAttribute('aria-keyshortcuts',String(i+1));
    number.textContent=String(i+1);
    b.onclick=event=>{if(!(event.detail>1)&&choosingContent())chooseHeadrest(item.id);};
   }
   b.append(number,label);
   buttons.push(b);
  });
  studyChoices.replaceChildren(...buttons);
 }
 // On short displays the photos and note field can push Open or Collect
 // entirely off screen. Keep visual order and the keyboard path together.
 const compactStudy=matchMedia('(max-height: 460px), (max-width: 570px), (max-width: 660px) and (orientation: portrait)');
 function placeStudyAction(){
  const focused=document.activeElement;
  if(compactStudy.matches||!studyChoices.hidden)$('inspect-title').after(studyProgress,studyChoices,studyAction);
  else $('model-credit').before(studyProgress,studyChoices,studyAction);
  if(focused===studyAction||studyChoices.contains(focused))focused.focus({preventScroll:true});
 }
 placeStudyAction();
 compactStudy.addEventListener('change',placeStudyAction);
 function choosingContent(){
  return !!cabinetRun&&!cabinetRun.opening&&held===cabinetRun.box;
 }
 // Open from the outside in. Any revealed piece can be studied, but the
 // assembly decides which piece is empty enough to enter the book.
 function describeCanopic(){
  const a=held.canopic;
  const choosing=a.stage===3;
  study.describe({...held.def,...a.layer,room:'treasury',
   name:choosing?'Canopic equipment':a.layer.name},!choosing);
 }
 function canopicControls(a){
  const part=held.canopicKey;
  const next=a.remaining[0];
  studyProgress.hidden=false;
  studyClose.hidden=!part&&a.stage>0;
  studyClose.textContent=part?'Back to pieces':'Close';
  studyAction.hidden=false;
  studyAction.disabled=held.loadingDetail||a.moving;
  if(part){
   const allowed=part===a.nextKey;
   studyAction.hidden=!allowed;
   studyAction.textContent=a.remaining.length===1?'Collect item & resume':'Collect item';
   studyProgress.textContent=allowed?'Item '+(5-a.remaining.length)+' of 4 · Collect from the inside out.':'Collect '+labelFor(next)+' first.';
  }else if(a.moving){
   studyAction.textContent='Opening…';
   studyProgress.textContent='Revealing '+labelFor(a.layer)+'…';
  }else if(a.stage<3){
   studyAction.textContent=['Open outer canopy','Open wooden shrine','Lift calcite lid'][a.stage];
   studyProgress.textContent=['The canopy and four goddesses surround a wooden shrine.','The bottomless shrine lifts away from the stone chest.','The stone lid lifts off to reveal four stoppers.'][a.stage];
  }else{
   studyProgress.textContent='Click a piece to examine it. Collect from the inside out, starting with '+labelFor(next)+'.';
   studyAction.textContent='Examine next item';
  }
 }
 function chooseCanopic(key){
  const container=held,a=container.canopic;
  if(!a||container.loadingDetail)return;
  const target=a.studyTarget(key);
  if(!target)return;
  const {id,name,room,source:model}=target;
  const group=new T.Group();
  model.position.sub(new T.Box3().setFromObject(model).getCenter(new T.Vector3()));
  group.add(model);
  container.group.visible=false;
  const {credit,url,license}=container.def;
  holdArtifact({def:{id,name,room,credit,url,license,inspectRotation:[.23,-.35,0]},group,model,container,canopicKey:key});
 }
 function backToCanopic(){
  const item=held;
  returnToPlace(item);
  held=item.container;
  held.group.visible=true;
  resetStudy();
  openStudy();
 }
 function advanceCanopic(a){
  if(held.loadingDetail||a.moving)return;
  if(a.stage<3){
   a.setStage(a.stage+1);
   saveProgress();
   globalThis.TombEffects?.cue(a.stage===3?'slide':'latch');
   describeCanopic();
   resetStudy();
   canopicControls(a);
   return;
  }
  if(!held.canopicKey){chooseCanopic(a.nextKey);return;}
  const item=held;
  if(item.canopicKey!==a.nextKey)return;
  collection.collectArtifact(item.def,item.model,()=>{
   a.collect(item.canopicKey);
   if(!a.complete){backToCanopic();return;}
   finishInspection(item);
   item.container.group.visible=false;
   toast('All four canopic entries added to your Pixel book.');
  },{instant:true});
 }
 function studyControls(){
  const offer=!globalThis.TombMac&&choosingContent();
  if(offer||!studyChoices.hidden){
   studyChoices.hidden=!offer;
   if(offer)offerContents();
   else studyChoices.replaceChildren();
   placeStudyAction();
  }
  const canopic=held.canopic||held.container?.canopic;
  if(canopic){canopicControls(canopic);return;}
  studyClose.textContent='Close';
  const box=isStudyCabinet(held);
  const sandals=(cabinetRun?.box||held).def.id==='painted-chest';
  studyClose.hidden=!!cabinetRun;
  studyProgress.hidden=!box&&!cabinetRun;
  studyAction.hidden=choosingContent();
  if(offer){
   studyProgress.textContent=sandals?'Choose a pair of sandals or press its number.':'Choose a headrest or press its number.';
  }else if(choosingContent()){
   const remaining=held.cabinet.items.flatMap((item,i)=>item.collected?[]:[i+1]);
   studyProgress.textContent='Click a floating '+(sandals?'pair of sandals':'headrest')+' to examine it. You can also press '+remaining.join(' / ')+'.';
  }else if(box){
   studyAction.textContent='Open box';
   studyProgress.textContent=sandals?'Lift the lid to examine three pairs of sandals.':'Open to collect the box, then examine all four headrests.';
  }else if(cabinetRun){
   const items=cabinetRun.box.cabinet.items;
   const number=items.filter(item=>item.collected).length+1;
   studyProgress.textContent='Box collected · '+(sandals?'Pair of sandals ':'Headrest ')+number+' of '+items.length;
   studyAction.textContent=number===items.length?'Collect item & resume':'Collect item';
  }else{
   studyAction.textContent='Collect item';
   studyProgress.textContent='';
  }
 }
 function startCabinet(box){
  const start=performance.now();
  // The cabinet normally animates in the room. Its clock stops in a dialog.
  box.cabinet.update(start,0);
  if(!box.cabinet.open())return;
  globalThis.TombEffects?.cue('latch');
  cabinetRun={box,start,opening:true,elapsed:0};
  studyClose.hidden=true;
  studyAction.disabled=true;
  studyAction.textContent='Opening…';
  studyProgress.textContent=box.def.id==='painted-chest'?'Lifting the lid and preparing the sandals…':'Preparing the four headrests…';
  resetStudy();
 }
 function retryCabinet(){
  cabinetRun=null;
  held.cabinet.close();
  resetStudy();
  studyClose.hidden=false;
  studyAction.disabled=false;
  studyAction.textContent='Retry opening';
  studyProgress.textContent='Some items could not load. Try again or close the box.';
 }
 function updateCabinet(time,dt){
  const run=cabinetRun,{box,start}=run;
  // Advance the original lid and staggered reveal inside the notes viewer.
  // Wait at the open lid on slow connections so no headrest skips its rise.
  const loading=!box.cabinet.items.every(item=>item.ready);
  run.elapsed+=dt*1000;
  if(loading)run.elapsed=Math.min(run.elapsed,1100);
  box.cabinet.update(start+run.elapsed,dt);
  box.clipQuaternion=null;
  if(loading){
   if(time-start>30000)retryCabinet();
   return;
  }
  if(!box.cabinet.revealed)return;
  run.opening=false;
  // A saved box can still have uncollected contents.
  if(!collection.collectArtifact(box.def,box.cabinet.sourceBox(),studyControls,{instant:true}))studyControls();
  // Hiding Open box can leave keyboard shortcuts outside the dialog.
  if(document.activeElement?.tagName==='BODY')canvas.focus({preventScroll:true});
 }
 function advanceCabinet(){
  if(held.loadingDetail||studyAction.disabled||cabinetRun?.opening)return;
  if(!cabinetRun){startCabinet(held);return;}
  const {box}=cabinetRun,item=held;
  if(item.container!==box)return;
  collection.collectArtifact(item.def,item.model,()=>{
   const next=box.cabinet.items.find(i=>!i.collected&&i.id!==item.def.id);
   if(next){
    returnToPlace(item);
    box.cabinet.collect(item.def.id);
    held=box;
    box.group.visible=true;
    resetStudy();
    openStudy();
   }else{
    finishInspection(item);
    box.cabinet.collect(item.def.id);
    box.group.visible=false;
    cabinetRun=null;
    toast(box.def.id==='painted-chest'?'Chest and three pairs of sandals added to your Pixel book.':'Box and four headrests added to your Pixel book.');
   }
  },{instant:true});
 }
 function openStudy(){
  clearInput();releaseMouse();
  if(!studyDialog.open)renderer.getClearColor(walkColor);
  if(held.canopic)describeCanopic();
  else study.describe({...held.def,room:held.def.placement?.room||held.def.room||held.room});
  studyControls();
  study.loading(held.loadingDetail);
  if(!studyDialog.open)study.stage.append(canvas);
  canvas.setAttribute('aria-label','Rotate '+labelFor(held.def)+' by dragging. Scroll to zoom.');
  if(!studyDialog.open)studyDialog.showModal();
  sizeStudy();
  canvas.focus({preventScroll:true});
  drawStudy();
 }
 function panStudy(pixels){
  window.TombInspector.panVertical(held.group,camera,-held.group.position.z,1.03,pixels,study.stage.clientHeight);
 }
 function resetStudy(){
  positionHeld();
  fitStudy();
 }
 function fitStudy(){
  const {group,model,def}=held;
  group.scale.setScalar(.78*Math.min(1,camera.aspect)/def.size);
  group.position.y=0;
  if(held.canopic?.stage){
   // Frame the full spread throughout the lift and between selections.
   group.scale.setScalar(Math.min(.31,camera.aspect*.177));
   group.position.y=-.045;
  }else if(cabinetRun&&held===cabinetRun.box){
   // Base the framing on the closed cabinet once. Re-fitting to the
   // floating objects as each one disappears would move the click targets.
   const painted=def.id==='painted-chest';
   if(!cabinetRun.fit){
    const required=window.TombInspector.fitDistance(T,group,model,camera);
    cabinetRun.fit=(painted?.57:.64)*Math.min(1,1.03/required);
   }
   group.position.y=painted?-.19:-.09;
   group.scale.multiplyScalar(cabinetRun.fit);
  }else{
   const required=window.TombInspector.fitDistance(T,group,model,camera);
   if(required>1.03)group.scale.multiplyScalar(1.03/required);
  }
  held.clipQuaternion=null;
 }
 // Poll the controls even while reading. A moving layer or floating
 // tray needs fresh frames. An individual piece held apart from the
 // tray is stationary. Keep no model or GPU references between views.
 const lastStudyMatrix=new T.Matrix4();
 let studyStill=false,studyArt,studyLayer;
 function sizeStudy(){
  studyStill=false;
  const w=study.stage.clientWidth,h=study.stage.clientHeight;
  if(!w||!h)return;
  // Reuse the same framebuffer as the player goes from one find to the
  // next. Setting even an identical canvas size discards the GPU buffer.
  sizeBuffer(w,h,!!(held?.canopic||held?.container?.canopic));
  camera.aspect=w/h;camera.fov=53;camera.updateProjectionMatrix();
  fitStudy();
 }
 function drawStudy(){
  if(testRun||playtest)renderer.info.reset();
  const assembly=held.canopic||held.container?.canopic;
  const art=assembly?notebook.canopicArtwork:null;
  const layer=assembly?.stage;
  const fixed=!window.TombMac&&graphics.settings.id==='low'&&!held.loadingDetail&&
   (!held.cabinet||held.cabinet.resting)&&!assembly?.moving;
  if(fixed)held.group.updateMatrix();
  // The painted shrine can finish downloading while a learner reads a note.
  const changed=!fixed||!studyStill||art!==studyArt||layer!==studyLayer||!lastStudyMatrix.equals(held.group.matrix);
  if(changed){
   constrainInspection();
   renderer.setClearColor(window.TombDisplay.studyColor(held.def.id));
   renderer.clear();
   inspectionLighting.render(renderer,scene,camera,[held.group]);
   if(fixed){lastStudyMatrix.copy(held.group.matrix);studyArt=art;studyLayer=layer;}
  }
  studyStill=fixed;
  deviceCheck.frame(performance.now(),undefined,changed);
 }
 studyDialog.addEventListener('keydown',event=>{
  if(event.target.tagName==='TEXTAREA'||event.ctrlKey||event.altKey||event.metaKey||event.repeat)return;
  const key=event.key.toLowerCase();
  if(choosingContent()&&/^[1-4]$/.test(key)){
   const item=held.cabinet.items[Number(key)-1];
   if(item&&!item.collected)chooseHeadrest(item.id);
  }else if(key==='e')collectHeld();
  else if(key==='q')putBack();
  else if(key==='r')resetStudy();
  else return;
  event.preventDefault();event.stopPropagation();
 });
 // A nearby burial layer shares the standard action button, key and
 // controller input. Other artifacts and activities still take priority.
 function promptLayer(layer){
  const outside=exteriorLink.canOpen(),study=layer.study||collection.stage>=4;
  $('pick').disabled=false;
  $('pick-label').textContent=study?'Study':outside?'Open':'Move outside';
  label(labelFor(layer)+' · '+(layer.study?'E to review notes':study?'E to study':outside?'E to open':'E to move outside'));
 }
 // A direct hit always wins. On a miss, search a small circle in screen
 // space around the pointer, using the same geometry and obstruction checks.
 const aimPoint=new T.Vector2(),aimBox=new T.Box3(),aimHit=new T.Vector3();
 function pickAt(items,x,y,eligible=null){
  ray.setFromCamera(aimPoint.set(x,y),camera);ray.far=3.2;
  const candidates=picking.candidates(items,ray);
  if(!candidates.length||eligible&&!candidates.some(e=>eligible.includes(e)))return null;
  const hits=ray.intersectObjects(candidates.filter(e=>e.def.interaction!=='burial-layer').map(e=>e.group),true)
   .filter(h=>window.TombCollection.visible(h.object));
  for(const e of candidates){
   if(e.def.interaction!=='burial-layer'||e.def.id!==burialLayers.layers[burialLayers.stage].id||
      e.def.id==='nested-coffins-ai'&&(collection.stage>=8||window.TombCollection.coffins.every(c=>collection.collected.includes(c.id))))continue;
   const hit=ray.ray.intersectBox(e.pickBounds,aimHit);
   if(hit&&camera.position.distanceTo(hit)<=ray.far)hits.push({object:e.group,distance:camera.position.distanceTo(hit)});
  }
  if(!hits.length)return null;
  const hit=hits.sort((a,b)=>a.distance-b.distance)[0];
  ray.far=hit.distance-.05;
  if(ray.intersectObjects(visibleColliders(),false).length)return null;
  return candidates.find(e=>{for(let o=hit.object;o;o=o.parent)if(o===e.group)return true;return false;});
 }
 function pickNearby(point){
  const x=point?.x||0,y=point?.y||0;
  const items=exhibits.filter(e=>e.ready&&!e.inactive&&e.group.visible);
  const exact=pickAt(items,x,y);
  if(exact)return exact;
  const h=canvas.clientHeight||innerHeight,margin=picking.margin(camera,h,3.2);
  const small=items.filter(e=>{
   if(!e.pickBounds||e.def.interaction)return false;
   if(e.def.size>.85){
    const size=e.pickBounds.getSize(aimHit);
    if(Math.min(size.x,size.y,size.z)>.14*e.def.size)return false;
   }
   return ray.ray.intersectsBox(aimBox.copy(e.pickBounds).expandByScalar(margin))&&
    e.pickBounds.distanceToPoint(camera.position)<=3.2;
  });
  if(!small.length)return null;
  return picking.nearby(x,y,camera,h,(u,v)=>{
   const hit=pickAt(items,u,v,small);
   return small.includes(hit)?hit:null;
  });
 }
 function select(point){
  $('senet-game-held').hidden=true;
  if(held){
   if(!held.loadingDetail)detail.focus(held.cabinet?held.cabinet.inspectTarget():held);
   label('Holding '+labelFor(held.def)+' · right-click / Q / B to put back');
   $('pick-label').textContent=held.cabinet||held.canopic?'Put back':'Collect';
   $('pick').disabled=false;
   return;
  }
  camera.updateMatrixWorld();
  const activity=outdoorGames?.target(point)||chariotWorkshop?.target(point);
  if(activity){
   focus=null;detail.clear();$('pick').disabled=false;
   $('pick-label').textContent=activity.verb||'Play';
   label(activity.label+' · click / E / A');return;
  }
  focus=pickNearby(point);detail.focus(null);
  const layer=focus?.def.interaction==='burial-layer';
  if(collection.nextLayer&&(!focus||layer))return promptLayer(collection.nextLayer);
  $('pick').disabled=!focus;
  $('pick-label').textContent=layer?(exteriorLink?.canOpen()?'Open':'Move outside'):'Inspect';
  if(!focus)return label(doorDirections()||'Look at a nearby artifact · left-click / E / A to pick up');
  const action=layer?(exteriorLink?.canOpen()?'left-click / E / A to open':'move the packed assembly outside to open'):'left-click / E / A to inspect';
  label(labelFor(focus.def)+' · '+action);
 }
 function normalize(model,size){model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),center=b.getCenter(new T.Vector3()),dims=b.getSize(new T.Vector3()),s=size/Math.max(dims.x,dims.y,dims.z);const group=new T.Group();group.add(model);model.position.sub(center);model.scale.multiplyScalar(s);model.position.multiplyScalar(s);return group}
 async function load(){try{
  arrival.phase(72,'Building the entrance stairs…');
  const entryStone=new T.MeshStandardMaterial({color:0xc7b58d,roughness:1});function entryBlock(w,h,d,x,y,z){const block=new T.Mesh(new T.BoxGeometry(w,h,d),entryStone);block.position.set(x,y,z);stairs.add(block);block.updateMatrixWorld(true);colliders.push(block);entryBlocks.push(block);return block;}
 entryBlock(1.6,.2,.7,2.45,4.86,-21.25);/* Open the old rear barrier so the landing joins the exterior. */for(const x of[1.55,3.35])entryBlock(.12,.5,.7,x,5.21,-21.25);for(let i=0;i<16;i++){const top=4.96-(i+1)*(4.96-1.725)/16,z=-20.9+(i+.5)*.325;entryBlock(1.6,top-1.5,.325,2.45,(top+1.5)/2,z);for(const x of[1.55,3.35])entryBlock(.18,5.35-top,.325,x,(top+5.35)/2,z);}
 areas.show('outside',false);
 // The valley needs the staircase and doorway, but no indoor meshes.
 let interiorLoad;
 function loadShell(){
  return once('room-shell',()=>roomModel(loader,'assets/egypt/walkthrough/tomb-rooms.glb?v=packed-1',event=>{
   if(!travel)return;
   progress('Downloading the tomb…',event.loaded,event.total);
  }));
 }
 async function prepareInterior(){
  const g=await loadShell();
  if(travel){progress('Preparing the walls and floors…');await paint();}
  tomb=g.scene;tomb.scale.setScalar(.0254);tomb.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.every(m=>m.name.startsWith('Lisanne_'))){o.visible=false;return}for(const m of mats){m.envMapIntensity=.12;m.side=T.DoubleSide;if(m.name.startsWith('tut_tomb_')){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}}colliders.push(o)}});tomb.updateMatrixWorld(true);window.EntryGeometry.openEntry(T,tomb);// Open only the entry route for the teaching staircase.
   areas.shell(tomb);
   const rampGeo=new T.BufferGeometry();rampGeo.setAttribute('position',new T.Float32BufferAttribute([-.75,.602,-6.12,-1.9,.012,-6.12,-1.9,.012,-4.75,-.75,.602,-6.12,-1.9,.012,-4.75,-.75,.602,-4.75],3));rampGeo.computeVertexNormals();const ramp=new T.Mesh(rampGeo,new T.MeshStandardMaterial({color:0xbfae86,roughness:1,side:T.DoubleSide}));areas.groups.burial.add(ramp);ramp.updateMatrixWorld(true);ramp.visible=rampsEnabled;accessRamps.push(ramp);const annexGeometry=new T.BufferGeometry();annexGeometry.setAttribute('position',new T.Float32BufferAttribute([5.35,.602,-2.9,6.25,.602,-2.9,6.25,-.328,-.7,5.35,.602,-2.9,6.25,-.328,-.7,5.35,-.328,-.7],3));annexGeometry.computeVertexNormals();const annexRamp=new T.Mesh(annexGeometry,ramp.material);areas.groups.annexe.add(annexRamp);annexRamp.updateMatrixWorld(true);annexRamp.visible=rampsEnabled;accessRamps.push(annexRamp);
  buildCollision();
  for(const e of exhibits){
   const {def}=e;
   const f=resolveFloor(def.pos[0],def.pos[1],def.floor??.6);
   e.ground=def.floor??(Number.isFinite(f)?f:0);
   e.base=def.baseY??e.ground;
  }
 }
 function prepareReflections(){
  if(graphics.settings.id==='low')return;
  const roomView=new T.Scene();
  roomView.background=interiorBackground;
  roomView.add(areas.groups.antechamber);
  try{const cubeTarget=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType});const cubeCamera=new T.CubeCamera(.1,30,cubeTarget);cubeCamera.position.set(3,1.8,-5.5);cubeCamera.update(renderer,roomView);const generator=new T.PMREMGenerator(renderer);scene.environment=generator.fromCubemap(cubeTarget.texture).texture;generator.dispose();cubeTarget.dispose();}catch(error){console.warn('Room reflections unavailable',error)}
  areas.groups.antechamber.removeFromParent();
 }
 for(const def of defs){const ground=def.floor??0,base=def.baseY??ground;
  const discoveryLocked=window.BurialFinds.ids.includes(def.id);
  const room=discoveryLocked?'outside':Rooms.roomAt(...def.pos);
  const openingOnly=def.interaction==='burial-layer'&&def.id!=='burial-shrine-207-ai';
  exhibits.push({def,room,discoveryLocked,openingOnly,deferred:def.id==='nested-coffins-ai',inactive:true,group:new T.Group(),ready:false,ground,base});
 }
 exteriorLink=await window.TombExterior.create({T,scene,interior,renderer,deferModels:true,loadShrine:roomModel,prepare:graphics.prepare,player:()=>({x:player.x,z:player.z,feet:foot}),message:toast,rebuild:()=>{if(collisionWorld)buildCollision();},onPlaced:()=>{if(!started)return;tombAudio.warm('opening');tombAudio.cue('wood');toast('');showRoom('outside');inspectionLighting.release();collection.open();},teleport:(position,goal)=>{clearInput();if(position){foot=position.feet;player.set(position.x,foot+eyeHeight(),position.z);jumpState={feet:foot,height:0,velocity:0,grounded:true,origin:foot};}if(goal){yaw=Math.atan2(-(goal.x-player.x),-(goal.z-player.z));pitch=Math.atan2(goal.y-foot-eyeHeight(),Math.hypot(goal.x-player.x,goal.z-player.z));}updateCamera();}});
 let chariotSource=null;
 function rideLocked(){
  return rideMissing||(guided&&(!regalia||regalia.locked));
 }
 function explainRide(){
  if(rideMissing){toast('The riding course did not load. You can still explore and collect finds.');return;}
  const lines=window.RangerRegalia&&window.CourseRanger.requirements(id=>collection.collected.includes(id));
  toast(lines?lines.map(l=>l.text).join(' '):'The riding course could not load. Please reload the Tomb.');
 }
 function rideChariot(cart,rig,restore,choice){
  if(rideLocked()){explainRide();return false;}
  if(mode!=='landscape')setMode('landscape');
  chariotRide??=window.ChariotRide.create({
   audio:tombAudio,hasSticks:()=>collection.collected.includes('throwing-sticks-ai'),
   T,landscape:exteriorLink.group,details:exteriorLink.world.exploration,height:(x,z)=>exteriorLink.height(x,z),
   createTargets:options=>window.ChariotTargets.create({...options,loader,practiceLoader,
    audio:tombAudio,C:window.PotGameCore,crowd:window.TombMummy.crowd}),
   onMount(){tombAudio.warm('range');clearInput();releaseMouse();resetSprint();},
   onExit(){
    clearInput();lastPad=C.input(connectedPad(),pickButton);lastSelection=-Infinity;
    updateCamera();canvas.focus({preventScroll:true});
    toast('Back at the workshop. Choose Ride chariot to go again.');
   }
  });
  return chariotRide.mount(cart,rig,restore,choice);
 }
 function attachChariot(){
  if(!chariotSource||chariotWorkshop)return;
  try{
   chariotWorkshop=window.ChariotAssembly.create({T,chrome:true,scene:exteriorLink.outdoors,camera,height:(x,z)=>exteriorLink.height(x,z),isCollected:id=>collection.collected.includes(id),onRide:rideChariot,rideLocked,explainRide,onFit:saveProgress,onStudy:(entry,source)=>{
    // The workshop stays assembled, even if the student closes without collecting.
    const group=new T.Group(),model=normalize(source,1);
    group.add(model);
    holdArtifact({group,model,def:{...entry,size:1,inspectRotation:[.23,-.48,0]}});
   },message:toast,canAct:()=>started&&!suspended&&!collection.busy&&!held&&!outdoorGames?.active&&!exteriorLink?.isCarrying()});
   const caption=document.querySelector('#chariot-workshop small');
   if(caption)caption.textContent='92 cm wheels · model details approximate';
   chariotWorkshop.attach(chariotSource);
  }
  catch(error){console.error('Chariot workshop unavailable',error);toast('Chariot parts could not load. Other exhibits remain available.');}
 }
 loadOutside=async()=>{
  arrival.phase(80,'Loading the rocks and sand…');
  const world=await exteriorLink.loadWorld(),outdoors=exteriorLink.outdoors;
  arrival.phase(90,'Setting up the valley…');
  entryStone.map=world.textures.limestone;
  entryStone.color.setHex(0xd2c7ae);
  entryStone.needsUpdate=true;
  // These optional activities must never prevent reaching the clearing.
  if(rangesMissing)return;
  try{
   dialogue=window.TombDialogue.create({T,pause(open){
    suspended=open;clearInput();releaseMouse();lastPad=C.input(connectedPad(),pickButton);
    if(!open){lastSelection=-Infinity;canvas.focus({preventScroll:true});}
   }});
   outdoorGames=window.TombOutdoorActivities.create({T,dialogue,scene:outdoors,camera,canvas,loader,height:(x,z)=>exteriorLink.height(x,z),textures:exteriorLink.world.textures,isUnlocked:id=>collection.collected.includes(id),getSenet:()=>window.TombBookBridge.getSource('senet'),onSenet:openSenetGame,
    practiceLoader,loadGuide:walk.loadGuide,lowGraphics:limitTextures,isolateRange:true,rangeLandscape:exteriorLink.group,rangeDetails:world.exploration,
    mummyRevealed:()=>collection.stage>=8,
    canTalk:()=>started&&!suspended&&!travel&&areas.active==='outside'&&!collection.busy&&!held&&!outdoorGames?.active&&!exteriorLink.isCarrying(),
    getSource:id=>window.TombBookBridge.getSource(id),
    guides:document.documentElement.dataset.guides!=='off',
    workshop:()=>chariotWorkshop,parts:window.ChariotAssembly.parts,
    prepareGames:async()=>{preparePractice();await practiceLoad;},
    onMummyMenu:open=>{suspended=open;clearInput();releaseMouse();lastPad={};if(!open)canvas.focus({preventScroll:true});},
    onRangeStart:async()=>{tombAudio.warm('range');if(collection.busy){toast('Finish collecting the object before practising.');return false;}if(exteriorLink.isCarrying()){toast('Set down the burial assembly before practising.');return false;}await setMode('landscape');putBack();clearInput();releaseMouse();suspended=true;return true;},onRangeExit:()=>{tombAudio.stop();suspended=false;clearInput();inspectionLighting.release();updateCamera();canvas.focus({preventScroll:true});},onCue:key=>tombAudio.cue(key),onImpact:()=>tombAudio.potImpact(),onClatter:()=>tombAudio.stickClatter(),onSpin:options=>tombAudio.spin(options),message:toast});
   colliders.push(...outdoorGames.colliders);
   buildCollision();
  }catch(error){console.error('Outdoor activities unavailable',error);}
 };
 buildCollision();
 const jobs=new Map();
 // The outdoor study file already contains bounded 1024px gold artwork.
 // Keep its original maps for the close-up, with walking limits everywhere else.
 function studyCoffinLoader(){
  const study=new T.GLTFLoader();
  study.register(parser=>{
   const maps=parser.json.meshes.filter(m=>/^(outer|middle|inner)-decorated-lid$/.test(m.name)).flatMap(mesh=>{
    const gold=parser.json.materials[mesh.primitives[0].material],pbr=gold?.pbrMetallicRoughness;
    return [pbr?.baseColorTexture,pbr?.metallicRoughnessTexture,gold?.normalTexture];
   });
   return {name:'TOMB_gold_detail',loadTexture:index=>maps.some(map=>map?.index===index)?parser.loadTexture(index):null};
  });
  return study;
 }
 function exhibitSource(def){
  if(def.id==='burial-shrine-207-ai')return 'assets/egypt/exterior/models/shrine-207.glb';
  if(def.id==='painted-chest')return 'assets/egypt/models/painted-chest-opening.glb';
  return def.src||'assets/egypt/walkthrough/'+def.file+'.glb';
 }
 // Only fill the Mac source caches. Placement, collision, reflections and
 // the first draw still belong to the loading screen at the doorway.
 async function warmEntrance(){
  const outside=()=>areas.active==='outside'&&!travel&&!visited.has('corridor')&&!document.hidden;
  if(!outside()||navigator.connection?.saveData)return;
  await loadShell();
  const sources=new Set();
  for(const room of Rooms.connected('corridor')){
   for(const e of exhibits){
    if(e.room===room&&!e.openingOnly&&!e.deferred)sources.add(exhibitSource(e.def));
   }
  }
  // Hand off to the normal loader on entry. It shares pending requests
  // and can retry a failed download without losing the completed ones.
  const queue=sources.values();
  async function warmNext(){
   while(outside()){
    const next=queue.next();
    if(next.done)return;
    await walk.loadAsync(next.value);
   }
  }
  await Promise.all([warmNext(),warmNext()]);
 }
 async function loadExhibit(e){
  if(e.ready)return;
  const packed=e.def.id==='burial-shrine-207-ai';
  if(packed){
   // Keep the transportable shell separate from the opening assembly.
   const preview=await walk.loadAsync(exhibitSource(e.def));
   // Only the reduced copy needs new normals.
   if(!window.TombMac)preview.scene.traverse(o=>{if(o.isMesh)o.geometry.computeVertexNormals();});
   e.model=normalize(preview.scene.clone(true),e.def.size);
   const size=new T.Box3().setFromObject(e.model).getSize(new T.Vector3());
   e.model.scale.set(...e.def.displayDimensions.map((n,i)=>n/size.getComponent(i)));
  }
  else if(e.def.id==='canopic'){e.canopic=window.CanopicAssembly.create({THREE:T,loader:walk,chrome:!window.TombMac,study:mode==='landscape',message:text=>{if(!studyDialog.open)toast(text);},onChange:()=>{if(held?.canopic)held.clipQuaternion=null;containerCollectionUI();}});await e.canopic.init();e.model=normalize(e.canopic.root,e.def.size);}
  else if(e.def.id==='painted-chest'){e.cabinet=window.HeadrestCabinet.create({THREE:T,loader:walk,baseUrl:'',contents:window.PaintedChestContents.items,boxFile:exhibitSource(e.def),boxId:'painted-chest',boxName:'Carter 21 · Painted chest',lidNode:'removable-lid',lidMotion:'lift',onChange:()=>{cabinetUI();containerCollectionUI();},onStatus:message=>{if(held===e&&cabinetRun?.opening&&message.includes('could not load'))retryCabinet();}});await e.cabinet.init();window.TombDisplay.fitPaintedLining(e.cabinet.root);e.model=normalize(e.cabinet.root,e.def.size);}
  else if(e.def.id==='headrest-cabinet'){e.cabinet=window.HeadrestCabinet.create({THREE:T,loader:walk,onStatus:message=>{
   if(held!==e)return;
   if(cabinetRun?.opening&&message.includes('could not load'))retryCabinet();
   else toast(message);
  }});await e.cabinet.init();e.model=normalize(e.cabinet.root,e.def.size);}
  else{
   const assetUrl=exhibitSource(e.def);
   const nested=e.def.id==='nested-coffins-ai';
   const [gltf,crook,mask]=nested?await Promise.all([
    clearingCoffins.open(fullFiles?loader:studyCoffinLoader(),roomModel),
    roomModel(loader,'assets/egypt/models/crook-staff-ai.glb'),
    roomModel(loader,'assets/egypt/walkthrough/mask.glb')
   ]):[await walk.loadAsync(assetUrl)];
   const source=e.def.node?gltf.scene.getObjectByName(e.def.node):gltf.scene;if(!source)throw new Error('Missing replica component '+e.def.node);
   const restingSource=new T.Group();const instance=source.clone(true);
   // The modern white plinth is a separate mesh in this scan. Remove it
   // before fitting so the feet rest directly on the chamber floor.
   if(e.def.id==='funerary-bed')instance.getObjectByName('Cube_Lemn_0')?.removeFromParent();
   if(e.def.id==='nested-coffins-ai'){
    window.BurialDimensions.calibrate(T,instance);const inner=instance.getObjectByName('innermost-coffin');if(!inner)throw Error('Inner coffin missing');const replacement=window.WrappedMummy.createInner(T,inner,crook.scene,mask.scene);inner.parent.add(replacement);inner.removeFromParent();
    // Independent simplification of the thin shell and its lining makes
    // the lining poke through the gold. Only the revealed layer is drawn.
    for(const name of ['inner-lid','inner-hollow-case']){
     const part=replacement.getObjectByName(name);
     modelLOD.inspect(part,true);
     part.traverse(o=>{if(o.isMesh&&o.material.map)o.material.metalness=.78;});
    }
   }
   restingSource.add(instance);if(e.def.restRotation)restingSource.rotation.set(...e.def.restRotation);e.model=normalize(restingSource,e.def.size);if(e.def.displayDimensions){const dims=new T.Box3().setFromObject(e.model).getSize(new T.Vector3());e.model.scale.set(...e.def.displayDimensions.map((n,i)=>n/dims.getComponent(i)));}if(e.def.depthScale)e.model.scale.y*=e.def.depthScale;}
  e.model.traverse(o=>{if(o.isMesh){if(packed){o.userData.nestingIndex=0;colliders.push(o);}o.castShadow=true;o.receiveShadow=true;for(const m of(Array.isArray(o.material)?o.material:[o.material])){m.envMapIntensity=.12;for(const slot of ['map','normalMap','roughnessMap','metalnessMap'])if(m[slot])m[slot].anisotropy=Math.min(graphics.settings.anisotropy,renderer.capabilities.getMaxAnisotropy());}}});if(e.def.interaction||window.TombMac){picking.prepare(e.model);await graphics.prepare(e.model);}
  e.group.add(e.model);e.group.rotation.y=e.def.yaw||0;const displayBounds=new T.Box3().setFromObject(e.model),displayHeight=displayBounds.getSize(new T.Vector3()).y;
  e.group.position.set(e.def.pos[0],e.base+displayHeight/2,e.def.pos[1]);

  if(!e.deferred){
   const parent=areas.groups[e.room]||exteriorLink.outdoors;
   parent.add(e.group);
  }
  e.pickBounds=new T.Box3().setFromObject(e.group);
  if(e.discoveryLocked)e.group.visible=false;
  e.ready=true;
 }
 async function prepareRoom(name){
  if(!interiorLoad)interiorLoad=prepareInterior().catch(error=>{interiorLoad=null;throw error;});
  await interiorLoad;
  // Only the closed outer shrine belongs in the burial chamber.
  const list=exhibits.filter(e=>e.room===name&&!e.openingOnly);
  let done=0;
  const report=()=>{
   if(travelTarget===name&&list.length)progress(Rooms.labels[name]+' · '+done+' of '+list.length+' objects ready',done,list.length);
  };
  report();
  // Overlap small downloads while bounding in-flight models. The texture
  // decoder remains serial. Drain outstanding work before permitting retry.
  let next=0,failed;
  async function loadNext(){
   while(next<list.length&&!failed){
    const exhibit=list[next++];
    try{await loadExhibit(exhibit);}
    catch(error){failed=error||Error('Exhibit unavailable');return;}
    done++;
    report();
   }
  }
  await Promise.all(Array.from({length:Math.min(3,list.length)},loadNext));
  if(failed)throw failed;
  if(travelTarget===name)progress('Preparing '+Rooms.labels[name]+'…');
  if(name==='antechamber'){
   chariotSource=(await walk.loadAsync('assets/egypt/models/chariot-ai.glb?v=chariot-three-2')).scene;
   attachChariot();
   window.AntechamberDressing.create({T,scene:areas.groups.antechamber});
   prepareReflections();
   try{chariotPhysics=await window.ChariotPhysics.create({T,scene:areas.groups.antechamber,exhibits,solids:colliders,ramps:accessRamps,geometryFor:mesh=>modelLOD.source(mesh),isCollected:id=>collection.collected.includes(id)});}
   catch(error){console.warn('Chariot physics unavailable',error);}
  }
  if(name==='burial'){
   exteriorLink.attach(exhibits,burialLayers,tomb,areas.groups.burial);
   collection.attach(exhibits);
   buildCollision();
  }
 }
 // Reuse completed and in-flight work after Stay here or Try again.
 function once(key,load){
  if(!jobs.has(key))jobs.set(key,load().catch(error=>{jobs.delete(key);throw error;}));
  return jobs.get(key);
 }
 loadRoom=name=>once(name,()=>prepareRoom(name));
 async function prepareShrines(restoring){
  // Start the cached animation request while the shrines download, only
  // after the move is requested. The final step awaits it and handles retry.
  if(!restoring)collection.preloadActor().catch(()=>{});
  const shrines=burialLayers.layers.slice(0,4).map(layer=>exhibits.find(e=>e.def.id===layer.id));
  const [stone]=await Promise.all([
   // The observation page and the saved book both reuse this stone model.
   // Preserve its 1024px artwork instead of decoding a 512px walking copy.
   roomModel(sourceLoader,'assets/egypt/walkthrough/tomb-stone.glb?v=packed-1'),
   exteriorLink.loadShrines()
  ]);
  const models=shrines.map(e=>exteriorLink.replaceShrine(e));
  for(const model of models){
   model.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())m.envMapIntensity=.12;});
   picking.prepare(model);
   await graphics.prepare(model);
  }
  stone.scene.scale.setScalar(.0254);
  stone.scene.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=o.receiveShadow=true;
   for(const m of [o.material].flat()){m.envMapIntensity=.12;m.side=T.DoubleSide;}
  });
  stone.scene.updateMatrixWorld(true);
  await graphics.prepare(stone.scene);
  const detail=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  stone.scene.traverse(o=>{
   if(!o.isMesh)return;
   for(const m of [o.material].flat())if(m.map)m.map.anisotropy=Math.max(detail,m.map.anisotropy);
  });
  return {shrines,models,stone};
 }
 loadCoffins=async active=>prepareCoffins(active,false);
 async function prepareCoffins(active,restoring){
  const assembly=exhibits.find(e=>e.deferred);
  if(!assembly)throw Error('Missing packed burial assembly');
  progress('Loading the shrines and stone sarcophagus…',1,6);
  const shells=await once('shrines',()=>prepareShrines(restoring));
  if(!active())return;
  progress('Preparing the burial artifacts…',2,6);
  // Keep the decoder bounded while overlapping independent find downloads.
  const finds=exhibits.filter(e=>e.discoveryLocked);
  for(let i=0;i<finds.length;i+=2){
   await Promise.all(finds.slice(i,i+2).map(item=>once(item.def.id,()=>loadExhibit(item))));
   if(!active())return;
  }
  progress('Loading the nested coffins and mask…',3,6);
  await once(assembly.def.id,()=>loadExhibit(assembly));
  if(!active())return;
  progress('Preparing the opening animation…',4,6);
  const actor=!restoring&&await once('opening-animation',async()=>{
   const data=await collection.preloadActor();
   await graphics.prepare(data.model);
   return data;
  });
  if(!active())return;
  progress('Setting up the clearing…',5,6);
  await paint();
  // Keep the loading screen up through the first outdoor frame.
  // Move the shrine only after all downloads succeed.
  return async()=>{
   if(!exteriorLink.collect())throw Error('Cannot move the burial assembly');
   installCoffins(shells);
   if(restoring)return;
   // Let the browser present progress between collision setup, the first
   // outdoor draw and the first transparent lid draw. Input stays suspended.
   await paint();
   burialLayers.setOpeningActive(true);
   try{
    render();
    await paint();
    collection.warmOuterLid(render);
    // Compile against daylight without putting the explorer in the scene.
    await renderer.compileAsync(actor.model,camera,scene);
   }catch(error){console.warn('Opening graphics will finish on first use',error);}
   finally{burialLayers.setOpeningActive(false);}
  };
 }
 function installCoffins({shrines,models,stone}){
  const preview=shrines[0].model;
  preview.traverse(o=>{const i=colliders.indexOf(o);if(i>=0)colliders.splice(i,1);});
  preview.removeFromParent();
  shrines.forEach((e,index)=>{
   e.model=models[index];
   e.model.traverse(o=>{if(o.isMesh){o.userData.nestingIndex=index;colliders.push(o);}});
   e.group.add(e.model);
   if(index){
    e.group.rotation.y=e.def.yaw||0;
    e.group.position.y=e.base+e.def.displayDimensions[1]/2;
    e.group.visible=false;
    e.pickBounds=new T.Box3();
    e.ready=true;
   }
   e.pickBounds.setFromObject(e.group);
  });
  exteriorLink.placeContents();
  // attachStone moves the fitted case to its final site and rebuilds collision.
  burialLayers.attach(exhibits,stone.scene,{notify:false});
  exteriorLink.attachStone(burialLayers,stoneStage);
  collection.attachCoffins(modelLOD.source);
  burialFinds=window.BurialFinds.create({T,scene:exteriorLink.outdoors,exhibits,groundHeight:(x,z)=>exteriorLink.height(x,z),isCollected:id=>collection.collected.includes(id),message:toast});
 }
 // Reuse the normal room loaders and their retry caches. Wait for every
 // required source before changing the collection or moving any exhibits.
 resumeProgress=async saved=>{
  const found=new Set(saved.found),needed=new Set(Rooms.connected(saved.room));
  needed.delete('outside');
  for(const e of exhibits)if(found.has(e.def.id)&&e.room!=='outside')needed.add(e.room);
  if(saved.placed)needed.add('burial');
  if(window.HeadrestCabinet.items.some(e=>found.has(e.id)))needed.add('annexe');
  if(window.PaintedChestContents.items.some(e=>found.has(e.id)))needed.add('antechamber');
  if(saved.canopic)needed.add('treasury');
  const cancel=$('room-cancel');
  cancel.textContent='Back to start';
  const restored=await travelScreen('Continuing your exploration…','Preparing your Pixel book…',
   'Could not load your saved game',async active=>{
    for(const room of needed){
     travelTarget=room;
     await loadRoom(room);
     if(!active())return;
     travelMeter.done++;
    }
    travelTarget=null;
    const sources=new Map();
    for(const e of exhibits){
     if(!e.cabinet)continue;
     for(const item of await e.cabinet.savedItems(found))sources.set(item.def.id,item);
     if(!active())return;
    }
    const place=saved.placed&&await prepareCoffins(active,true);
    if(!active())return;
    progress('Restoring your finds…');
    return async()=>{
     if(place)await place();
     for(const e of exhibits){
      const {def,cabinet,canopic}=e;
      if(!e.ready||def.interaction==='burial-layer')continue;
      if(cabinet){
       for(const item of cabinet.items)if(found.has(item.id))cabinet.collect(item.id);
       if(found.has(def.id)){
        sources.set(def.id,{def,model:cabinet.sourceBox()});
        e.group.visible=!cabinet.empty;
       }
      }else if(canopic){
       if(!saved.canopic)continue;
       canopic.setStage(saved.canopic,true);
       while(canopic.nextKey){
        const part=canopic.collectTarget();
        if(!found.has(part.id))break;
        sources.set(part.id,{def:{...def,id:part.id,name:part.name},model:part.source});
        canopic.collect(part.key);
       }
       canopic.close();
       e.group.visible=!canopic.complete;
       notebook.prepareCanopic(canopic);
      }else if(found.has(def.id)){
       sources.set(def.id,e);
       e.group.visible=false;
      }
     }
     if(found.has('chariot-ai')){
      const model=chariotWorkshop?.finishedModel()||chariotSource.clone(true);
      sources.set('chariot-ai',{def:window.ChariotAssembly.record,model});
     }
     savedOutfit=saved.equipped;
     regalia?.restore(saved.found,savedOutfit);
     burialOpening.restore(saved.stage);
     collection.restore(saved,sources);
     chariotWorkshop?.restore(saved.fitted);
     for(const room of needed)visited.add(room);
     showRoom(saved.room);
     if(!resumePosition(saved))arriveRoom(saved.room);
     toast('Welcome back! Your Pixel book has '+notebook.count+' of '+notebook.total+' finds.');
    };
   },saved.room,needed.size+1);
  cancel.textContent='Stay here';
  if(!restored)$('start-landscape').focus();
  return restored;
 };
 function resumePosition({position,room}){
  if(!position)return false;
  const [x,z,feet,heading,tilt]=position;
  if(Math.abs(x)>500||Math.abs(z)>500||Math.abs(feet)>50||Math.abs(tilt)>Math.PI/2)return false;
  if(room==='outside'){
   if(!exteriorLink.valid(x,z)||!exteriorLink.inView(x,z,feet))return false;
  }else if(!Rooms.connected(room).includes(Rooms.roomAt(x,z)))return false;
  const floor=resolveFloor(x,z,feet);
  if(!Number.isFinite(floor)||Math.abs(floor-feet)>.45||
     !collisionWorld.clear(x,z,floor,standingHeight,bodyRadius))return false;
  resetPosition(x,z,floor,heading,tilt);
  return true;
 }
 if(!await ensureOutside())throw Error('Could not load the excavation approach');
 visited.add('outside');
 startOutside(false);
 arrival.phase(96,'Preparing your first view…');
 await graphics.prepare(stairs);
 updateCamera();scene.updateMatrixWorld(true);render();
 arrival.ready();
 $('welcome').hidden=false;resize();
 desktop?.ready();
 if(desktop)paint().then(warmEntrance).catch(error=>console.warn('Tomb preload interrupted. Entry can retry.',error));
 if(testRun){
  await setMode('landscape');
  testRun.ready({
   renderer,settings:graphics.settings,collection,opening:burialOpening,notebook,
   get chariot(){return chariotWorkshop;},games:outdoorGames,visitExhibit,pickup,putBack,collectHeld,lookBy,
   jump,toggleCrouch,cycleFlashlight,openSenetGame,chooseHeadrest,
   get practice(){return practiceLoad;},
   get held(){return held;},get movingRoom(){return !!travel;},
   get light(){return lightModes[flashlightMode].id;},
   get motion(){return {running:currentRunning,crouched,jumping:!jumpState.grounded};},
   zoom(delta){if(!held?.cabinet?.zoom(delta))constrainInspection(delta);},
   get room(){return areas.active;},
   get placed(){return exteriorLink.canOpen()&&burialLayers.ready;},
   visit:name=>transition(name,()=>arriveRoom(name)),
   position:()=>[player.x,player.z,foot,yaw,pitch],reset:resetPosition,
   approachStation(x,z){
    if(areas.active!=='outside'||travel||collection.busy)return;
    z+=2.65;
    resetPosition(x,z,exteriorLink.height(x,z),0,-.14);
   },
   steer(heading,tilt,forward,side=0,run=false){
    yaw=heading;pitch=tilt;touch.forward=forward;touch.right=side;
    if(run)keys.add('Shift');else keys.delete('Shift');
   }
  });
  return;
 }
 const requested=new URLSearchParams(location.search).get('exhibit');
 if(requested&&exhibits.some(e=>e.def.id===requested)){if(await setMode('landscape'))visitExhibit(requested);}
 }catch(error){console.error(error);fail('The valley could not load. Check your connection and try again.')}}
 function ensureOutside(){
  if(!outsideLoad){
   outsideLoad=loadOutside().then(()=>true).catch(error=>{
    console.error('Valley unavailable',error);
    outsideLoad=null;
    clearInput();
    toast('The valley could not load. Please try again.');
    return false;
   });
  }
  return outsideLoad;
 }
 function arriveOutside(announce=true){
  // The first forward step lines up with the stairway on any screen.
  const x=2.45,z=-25.85;
  resetPosition(x,z,exteriorLink.height(x,z),Math.PI,-.22);
  if(announce)toast('Walk down the stairs into the black doorway to enter the tomb.');
 }
 function startOutside(announce=true){
  if(!exteriorLink?.world||!collisionWorld||travel||collection.busy)return;
  travelId++;showRoom('outside');
  arriveOutside(announce);
 }
 function resetPosition(x,z,floor,heading,tilt){desktop?.reset();putBack();detail.clear();keys.clear();Object.keys(touch).forEach(k=>touch[k]=0);crouched=false;bodyHeight=standingHeight;lowDoorHint=duckingAtDoor=false;foot=floor;player.set(x,foot+eyeHeight(),z);yaw=heading;pitch=tilt;sensorBase=null;headYawOffset=0;jumpState={feet:foot,height:0,velocity:0,grounded:true,origin:foot};resetSprint();canvas.focus({preventScroll:true});updateCamera();}
 function recenter(){sensorBase=null;headYawOffset=0;pitch=0;if(sensorEnabled)toast('Look straight ahead. Head tracking will recenter.')}
 function onOrientation(e){if(e.alpha===null||e.beta===null||e.gamma===null)return;sensorData={alpha:e.alpha,beta:e.beta,gamma:e.gamma};sensorSeen=true}
 async function setMode(next){
  if(!started&&refreshSave){
   if(travel)return false;
   const saved=refreshSave();
   if(saved&&!await resumeProgress(saved))return false;
  }
  viewerFit.close();clearInput();releaseMouse();if(next==='cardboard'){if(window.DeviceOrientationEvent){try{if(typeof DeviceOrientationEvent.requestPermission==='function'){const result=await DeviceOrientationEvent.requestPermission();sensorEnabled=result==='granted'}else sensorEnabled=true;if(sensorEnabled)window.addEventListener('deviceorientation',onOrientation);}catch{sensorEnabled=false}}mode=next;document.body.classList.add('cardboard');$('vr-controls').hidden=false;recenter();if(!sensorEnabled)toast('Head tracking is unavailable. The right stick still controls your view.');else setTimeout(()=>{if(mode==='cardboard'&&!sensorSeen)toast('No phone motion received. Use the right stick or exit Cardboard and retry motion access.');},4000);}else{mode='landscape';document.body.classList.remove('cardboard');$('vr-controls').hidden=true;sensorEnabled=false}started=true;screenTools.start();$('welcome').hidden=true;$('hud').hidden=false;$('touch-controls').hidden=false;resize();
  saveProgress();
  try{await navigator.wakeLock?.request('screen')}catch{}
  canvas.focus({preventScroll:true});
  return true;
 }
 function updateCamera(){if(burialOpening?.active)return;if(outdoorGames?.active){exteriorLink?.view(true);scene.background=exteriorBackground;outdoorGames.updateCamera(camera);return;}const outside=exteriorLink?.inView(player.x,player.z,foot)||false;exteriorLink?.view(outside);scene.background=outside?exteriorBackground:interiorBackground;camera.position.copy(player);camera.position.y+=firstSettings.cameraHeight-1.6+runMotion.y;camera.position.x+=Math.cos(yaw)*runMotion.x;camera.position.z-=Math.sin(yaw)*runMotion.x;camera.position.x+=Math.sin(yaw)*firstSettings.cameraZ;camera.position.z+=Math.cos(yaw)*firstSettings.cameraZ;if(mode==='cardboard'&&sensorEnabled&&sensorData){const rad=Math.PI/180,angle=(screen.orientation?.angle??window.orientation??0)*rad;sensorEuler.set(sensorData.beta*rad,sensorData.alpha*rad,-sensorData.gamma*rad,'YXZ');orientation.setFromEuler(sensorEuler).multiply(sensorAdjust);screenQ.setFromAxisAngle(new T.Vector3(0,0,1),-angle);orientation.multiply(screenQ);const rawYaw=new T.Euler().setFromQuaternion(orientation,'YXZ').y;if(sensorBase===null)sensorBase=rawYaw;camera.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),yaw-sensorBase+headYawOffset).multiply(orientation).multiply(manualPitchQ.setFromAxisAngle(pitchAxis,pitch));}else{camera.rotation.set(pitch,yaw,runMotion.roll,'YXZ');const fov=landscapeFov+runMotion.fov;if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix();}}camera.updateMatrixWorld(true)}
 let width=innerWidth,height=innerHeight,recoveryScale=false;
 const bufferSize=new T.Vector2();
 function studentScale(w=width,h=height){
  if(testRun?.ratio)return testRun.ratio;
  if(window.TombMac||graphics.settings.id!=='low'||mode==='cardboard'||recoveryScale)return null;
  // Respect the school GPU budget even on a full-screen, high-DPI display.
  // The text and controls are independent of the 3D drawing buffer.
  const cap=graphics.settings.maxPixels;
  const budget=cap&&(graphics.settings.restricted||outdoorGames?.active)?Math.sqrt(cap/Math.max(1,w*h)):1;
  const outside=areas.active==='outside';
  const clearing=outside&&exteriorLink?.canOpen()&&
   (burialOpening.active||collection.busy||exteriorLink.nearBurial(player.x,player.z));
  return Math.min(budget,window.TombDisplay.scale(outside,clearing,!!held,!!outdoorGames?.active));
 }
 function applyScale(resizing=false){
  const ratio=studentScale();
  if(ratio===null){if(resizing)graphics.resize(width,height);return;}
  // Three.js reallocates its drawing buffer on setPixelRatio, even for an
  // identical value. Only change it when we enter a different activity.
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 }
 function sizeBuffer(w,h,canopic=false){
  let ratio=studentScale(w,h)??window.TombPerformance.pixelRatio(graphics.settings,width,height,devicePixelRatio||1);
  // A modest extra sample budget only in the small study pane. Keep a
  // higher native Mac resolution, recovery settings and benchmarks intact.
  if(canopic&&!recoveryScale&&!testRun?.ratio)ratio=Math.max(ratio,Math.min(1.5,Math.sqrt(850000/(w*h))));
  renderer.getSize(bufferSize);
  if(bufferSize.x!==w||bufferSize.y!==h||renderer.getPixelRatio()!==ratio)renderer.setDrawingBufferSize(w,h,ratio);
 }
 let paintedMenu=null;
 function resize(){width=innerWidth;height=innerHeight;paintedMenu=null;if(studyDialog.open){sizeStudy();return;}sizeBuffer(width,height);
 canvas.style.width=width+'px';canvas.style.height=height+'px';camera.aspect=(mode==='cardboard'?width/2:width)/height;camera.fov=mode==='cardboard'?fitSettings.fov:landscapeFov;camera.updateProjectionMatrix();targetRT.setSize(Math.round(width*renderer.getPixelRatio()),Math.round(height*renderer.getPixelRatio()));lensMat.uniforms.eyeAspect.value=width/2/height;$('rotate-hint').hidden=!(mode==='cardboard'&&height>width)}
 function renderEye(eye){
  const world=outdoorGames?.playScene||scene;
  renderer.render(world,eye);
  const objects=[held?.group,exteriorLink?.inspectionGroup,outdoorGames?.inspectionGroup].filter(Boolean);
  if(objects.length)inspectionLighting.render(renderer,world,eye,objects);
 }
 function render(){
  if(studyDialog.open){drawStudy();return;}
  if(dialogue?.view){
   renderer.setRenderTarget(null);renderer.setViewport(0,0,width,height);
   // Keep the player's first-person body and HUD out of the speaker's shot.
   const hidden=scene.children.filter(o=>o!==exteriorLink.outdoors&&!o.isLight&&o.visible);
   for(const o of hidden)o.visible=false;
   try{renderer.render(scene,dialogue.view);}
   finally{for(const o of hidden)o.visible=true;}
   return;
  }
  // Count both the world and the held-object pass in the opt-in test.
  if(testRun||playtest)renderer.info.reset();
  applyScale();
  ring.visible=!outdoorGames?.playingRange&&!burialOpening.active&&!collection.thirdPerson&&(!held||!!held.cabinet||!!held.canopic);
  const targeted=focus||collection.aimedItem;
  ring.material.color.set(targeted?0xf1bb08:0xd39b00);
  ring.scale.setScalar((targeted?1.2:1)*2/(height*camera.projectionMatrix.elements[5]));
  // Suppress the bright spot behind a held artifact. Keep the student's
  // chosen mode so returning or collecting it restores the beam.
  flashlight.visible=!outdoorGames?.playScene;
  if(held||lightModes[flashlightMode].id==='off')flashlight.intensity=0;
  else{
   const study=areas.active==='outside'&&exteriorLink?.canOpen()&&collection.stage>=5;
   const distance=study?Math.hypot(camera.position.x-exteriorLink.center.x,camera.position.z-exteriorLink.center.z):3;
   flashlight.intensity=lightModes[flashlightMode].intensity*T.MathUtils.lerp(.1,1,T.MathUtils.smoothstep(distance,1.4,3));
  }
  if(mode==='cardboard'){
 viewerHud.update(performance.now());stereo.update(camera);window.TombViewer.renderEyes(renderer,targetRT,stereo.cameraL,stereo.cameraR,renderEye);
 renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.render(postScene,postCamera);
 }else{renderer.setRenderTarget(null);renderer.setViewport(0,0,width,height);renderEye(camera)}deviceCheck.frame(performance.now());}
 let sprint=C.forwardSprint(null,0,0,true);function resetSprint(){sprint=C.forwardSprint(null,0,0,true);currentRunning=false;runMotion=C.locomotionStep(null,0);if($('movement-status').textContent!=='Hold Shift or double-tap forward to run')$('movement-status').textContent='Hold Shift or double-tap forward to run';}let currentPrecision=false;
 function cycleContents(direction){
  if(!held?.cabinet)return;
  const ids=['box',...held.cabinet.items.filter(i=>i.ready&&!i.collected).map(i=>i.id)];
  const i=ids.indexOf(held.cabinet.state.selected);
  chooseHeadrest(ids[(i+direction+ids.length)%ids.length]);
 }
 function toggleHelp(){$('view-settings').hidden=!started;if(mode==='cardboard'){screenTools.toggle();return}releaseMouse();if($('help').open)$('help').close();else{suspended=true;clearInput();$('help').showModal();$('help').scrollTop=0}}
 let jumpState={height:0,velocity:0,grounded:true};function jump(){if(!started||suspended||!jumpState.grounded)return;if(crouched){toast('Press C to stand before jumping.');return}if(bodyHeight<standingHeight-.03||!collisionWorld?.clear(player.x,player.z,foot,standingHeight,bodyRadius))return;jumpState={height:0,velocity:4.2,grounded:false,origin:foot};globalThis.TombEffects?.cue('cloth');$('jump').setAttribute('aria-label','Jump (in the air; Space)');}
 function updateJump(dt){const wasGrounded=jumpState.grounded,previous=foot,support=supportFloor(player.x,player.z,foot+.04);let next=C.verticalStep({...jumpState,feet:foot},dt,support);
  if(next.feet>previous&&collisionWorld&&!collisionWorld.clear(player.x,player.z,next.feet,bodyHeight,bodyRadius)){let low=previous,high=next.feet;for(let i=0;i<10;i++){const mid=(low+high)/2;if(collisionWorld.clear(player.x,player.z,mid,bodyHeight,bodyRadius))low=mid;else high=mid;}next={...next,feet:low,velocity:0,height:Math.max(0,low-next.origin)};}
  foot=next.feet;jumpState=next;player.y=foot+eyeHeight();if(foot<-30)startOutside();if(wasGrounded!==next.grounded)$('jump').setAttribute('aria-label',next.grounded?'Jump (Space)':'Jump (in the air; Space)');}


 function connectedPad(){
  try{return Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);}
  catch{return null;}
 }
 const padStatus=$('controller-status');
 let controllerId;
 function controllerInput(pad){
  const id=pad?(pad.id||''):null;
  if(id!==controllerId){
   controllerId=id;
   // Chrome can append long hardware codes to the controller's name.
   const name=id?.replace(/\s*\((?:STANDARD GAMEPAD\b|Vendor:).*\)$/i,'').trim();
   const text=pad?'Controller connected'+(name?' · '+name:''):'Keyboard & mouse ready · controller optional';
   if(padStatus.textContent!==text)padStatus.textContent=text;
  }
  if(!pad)lastPad={};
  if(pad&&learning&&$('help').open){
   const index=pad.buttons.findIndex(button=>button?.pressed);
   if(index<0)releaseBeforeLearning=false;
   else if(!releaseBeforeLearning){
    if(index<=31)mapPickButton(index,true);
    else{
     $('mapping-status').textContent='Choose a button numbered 0 to 31.';
     releaseBeforeLearning=true;
    }
   }
   // Learning a button is not a second request to open or close this menu.
   lastPad=C.input(pad,pickButton);
   return lastPad;
  }
  return C.input(pad,pickButton);
 }
 // The valley is static behind these panels. Preserve the last picture
 // while the player reads. Keep polling for controller remapping and Minus.
 function staticPanel(){
  if(window.TombMac||mode!=='landscape'||graphics.settings.id!=='low'||held||
     studyDialog.open||collection.busy||dialogue?.active||burialOpening.active||
     outdoorGames?.active||chariotRide?.active)return null;
  if($('help').open)return $('help');
  if($('fullscreen-help').open)return $('fullscreen-help');
  return $('welcome').hidden?null:$('welcome');
 }
 function panelResting(panel){
  if(!panel||paintedMenu!==panel){paintedMenu=panel;return false;}
  const p=controllerInput(connectedPad());
  if(started&&panel===$('help')&&C.rising(p.help,lastPad.help))toggleHelp();
  lastPad=p;
  return true;
 }
 let lastReadout=0,lastSelection=-Infinity;function frame(time){
 if(regalia?.waiting)regalia.next();
 // The modal owns the screen until the destination has drawn its first frame.
 if(document.hidden||travel||testRun?.paused||$('field-notebook').open||$('senet-game-dialog').open){
  chariotWorkshop?.pausePass?.();
  deviceCheck.pause?.();lastTime=time;requestAnimationFrame(frame);return;
 }
 if(!window.TombPerformance.frameDue(lastTime,time,graphics.settings.maxFPS)){requestAnimationFrame(frame);return;}if(graphicsRecovery?.lost){requestAnimationFrame(frame);lastTime=time;return;}
 if(panelResting(staticPanel())){
  deviceCheck.pause?.();lastTime=time;requestAnimationFrame(frame);return;
 }
 if(studyDialog.open){
  requestAnimationFrame(frame);
  const dt=Math.min((time-lastTime)/1000,.05);
  lastTime=time;
  if(window.TombPhotos?.open)return;
  if(held.canopic?.moving){
   held.canopic.update(time);
   held.clipQuaternion=null;
   if(!held.canopic.moving)studyControls();
  }else if(cabinetRun?.opening)updateCabinet(time,dt);
  else if(isStudyCabinet(held)&&(window.TombMac||!held.cabinet.resting))held.cabinet.update(time,dt);
  const p=C.input(connectedPad(),pickButton);
  held.group.rotation.y+=((p.turn||0)+(p.spinRight?1:0)-(p.spinLeft?1:0))*dt*1.5;
  held.group.rotation.x+=p.look*dt;
  if(C.rising(p.putBack,lastPad.putBack)||C.rising(p.resetObject,lastPad.resetObject))putBack();
  else if(C.rising(p.pick,lastPad.pick))collectHeld();
  lastPad=p;
  if(studyDialog.open)drawStudy();
  return;
 }
 // A separate camera keeps the player's walking pose and field of view intact.
 if(chariotRide?.active){
  requestAnimationFrame(frame);
  const dt=Math.min((time-lastTime)/1000||0,.05);lastTime=time;
  chariotRide.update(dt,C.input(connectedPad(),pickButton),width/height);
  if(chariotRide.active){
   renderer.setRenderTarget(null);renderer.setViewport(0,0,width,height);
   if(testRun||playtest)renderer.info.reset();
   renderer.render(chariotRide.world,chariotRide.view);
   deviceCheck.frame(performance.now(),chariotRide.activity);
  }
  return;
 }
 // Keep inactive exhibits, collection and workshop animations out of
 // the throwing loop. The game keeps handling pause, replay and exit.
 if(outdoorGames?.playingRange){
  requestAnimationFrame(frame);
  const dt=Math.min((time-lastTime)/1000||0,.05);lastTime=time;
  outdoorGames.update(dt,{outside:true,paused:!!document.querySelector('dialog[open]')});
  outdoorGames.updateCamera(camera);
  const runner=outdoorGames.movement;
  if(runner&&desktop)desktop.runCourse(outdoorGames,tombAudio,dt);
  else if(runner)tombAudio.update({x:runner.x,z:runner.z,grounded:runner.grounded,crouched:runner.crouched,
   active:!document.querySelector('dialog[open]'),stepLength:runner.motion?.stride});
  render();return;
 }
 exteriorLink?.update();const nearBurial=exteriorLink?.canOpen()?areas.active==='outside'&&exteriorLink.nearBurial(player.x,player.z):areas.active==='burial'&&exteriorLink?.nearBurial(player.x,player.z);burialLayers.update(false,false);if(time-lastReadout>300){$('position-readout').textContent='Position '+player.x.toFixed(2)+', '+player.z.toFixed(2)+' · floor '+foot.toFixed(2)+' · height '+jumpState.height.toFixed(2)+' · '+(crouched?'crouched':'standing')+' · '+mode;lastReadout=time;}requestAnimationFrame(frame);const dt=Math.min((time-lastTime)/1000||0,.05);lastTime=time;const movementStart={x:player.x,z:player.z};burialFinds?.update(dt,suspended||!!document.querySelector('dialog[open]'));chariotPhysics?.update(dt,areas.active!=='antechamber'||suspended||collection.busy||!!document.querySelector('dialog[open]'));outdoorGames?.update(dt,{outside:started&&areas.active==='outside',paused:!!document.querySelector('dialog[open]')});chariotWorkshop?.update(dt,{outside:areas.active==='outside',paused:suspended||collection.busy||!!document.querySelector('dialog[open]')});for(const exhibit of exhibits){if(exhibit.inactive)continue;exhibit.cabinet?.update(time,dt);exhibit.canopic?.update(time,dt);}
 const pad=connectedPad();
 let p=controllerInput(pad);
 if($('senet-game-dialog').open||document.getElementById('burial-opening-dialog')?.open)p={};if(started&&!dialogue?.active&&C.rising(p.help,lastPad.help))toggleHelp();currentPrecision=p.precision;if(started&&!suspended&&collection.busy&&C.rising(p.pick,lastPad.pick))collection.interact();if(started&&!suspended&&!collection.busy){if(held){held.group.rotation.y+=((p.turn||0)+(p.spinRight?1:0)-(p.spinLeft?1:0))*dt*1.5;held.group.rotation.x+=p.look*dt;}else{yaw-=p.turn*dt*1.8;pitch=Math.max(-1.5,Math.min(1.3,pitch-p.look*dt*1.3));}if(keys.has('ArrowLeft'))yaw+=dt*1.5;if(keys.has('ArrowRight'))yaw-=dt*1.5;if(keys.has('ArrowUp'))pitch=Math.min(1.3,pitch+dt);if(keys.has('ArrowDown'))pitch=Math.max(-1.5,pitch-dt);const mouseForward=C.mouseWalk(drag,time,!!held,mode);if(mouseForward)drag.walked=true;let side=p.side+(keys.has('d')?1:0)-(keys.has('a')?1:0)+touch.right-touch.left,forward=p.forward+(keys.has('w')?1:0)-(keys.has('s')?1:0)+touch.forward-touch.backward+mouseForward;sprint=C.forwardSprint(sprint,forward,time,currentPrecision||crouched||!!held||!!mouseForward);currentRunning=!currentPrecision&&!crouched&&!held&&!mouseForward&&forward>.2&&(sprint.boost||keys.has('Shift'));const movementLabel=currentPrecision?'Precision walk':currentRunning?'Running · release Shift / forward to walk':'Hold Shift or double-tap forward to run';if($('movement-status').textContent!==movementLabel)$('movement-status').textContent=movementLabel;let moveYaw=yaw;if(mode==='cardboard'&&sensorEnabled&&sensorSeen){updateCamera();moveYaw=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').y}const old=yaw;yaw=moveYaw;updateStance(dt);move(side,forward,dt);yaw=old;if(travel)return;if(!held&&C.rising(p.jump,lastPad.jump))jump();updateJump(dt);runMotion=C.locomotionStep(runMotion,dt,{distance:Math.hypot(player.x-movementStart.x,player.z-movementStart.z),running:currentRunning,grounded:jumpState.grounded,crouched,enabled:started&&!suspended&&!collection.busy,immersive:mode==='cardboard',reducedMotion:reduceRunMotion.matches,holding:!!held});updateCamera();scene.updateMatrixWorld();if(time-lastSelection>=graphics.settings.selectionInterval){select();lastSelection=time;}if(C.rising(p.pick,lastPad.pick))primaryAction();if(held&&C.rising(p.putBack,lastPad.putBack))putBack();if(C.rising(p.home,lastPad.home))startOutside();if(C.rising(p.recenter,lastPad.recenter))recenter();if(C.rising(p.resetObject,lastPad.resetObject))putBack();if(C.rising(p.previous,lastPad.previous))cycleContents(-1);if(C.rising(p.next,lastPad.next))cycleContents(1);if(C.rising(p.inspect,lastPad.inspect))pickup();}else{resetSprint();updateCamera();}lastPad=p;if(held)constrainInspection();
 if(dialogue?.active){dialogue.update(dt,p);lastPad=p;render();return;}
 const course=outdoorGames?.movement;
 if(course)tombAudio.update({x:course.x,z:course.z,grounded:course.grounded,crouched:course.crouched,active:!document.querySelector('dialog[open]'),stepLength:course.motion?.stride});
 else tombAudio.update({x:player.x,z:player.z,grounded:jumpState.grounded,crouched,active:started&&!suspended&&!outdoorGames?.active,stepLength:runMotion.stride});
 desktop?.update(dt,{x:player.x,z:player.z,feet:foot,height:bodyHeight,grounded:jumpState.grounded,crouched,yaw,
  started:started&&!burialOpening.active&&!collection.thirdPerson&&!outdoorGames?.active,
  paused:suspended||collection.busy,running:runMotion.running,playbackRate:runMotion.playbackRate});
 collection.update(dt,{near:nearBurial,enabled:started&&!held&&!outdoorGames?.active,paused:suspended});burialOpening.update(dt);
 if(collection.busy){
  const reveal=collection.state==='reveal';
  $('pick').disabled=!reveal;
  if(reveal&&$('pick-label').textContent!=='Reveal item'){
   $('pick-label').textContent='Reveal item';
   label('Press E to reveal the item');
  }
 }else if(collection.stage>=8&&nearBurial&&!held){const item=collection.aimedItem;if(item){$('pick').disabled=false;$('pick-label').textContent='Inspect';label(labelFor(item)+' · click / E / A to inspect');}}updateCompactHud(pad);if(!$('field-notebook').open&&!document.getElementById('burial-opening-dialog')?.open)render();}
 function setGraphics(value){
  graphics.set(value);
  // Apply quality changes to the cached area, too, before the next crossing.
  const inactive=interior.parent?exteriorLink?.outdoors:interior;
  if(inactive)graphics.prepare(inactive);
  for(const group of Object.values(areas.groups))if(!group.parent)graphics.prepare(group);
  resize();
 }
 $('graphics-quality').onchange=e=>{recoveryScale=false;setGraphics(e.target.value);detail.clear();};
 window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,200));
 window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||(e.target.tagName==='BUTTON'&&e.key===' ')))return;if(e.key==='?'&&!e.repeat&&!travel&&!collection.busy){e.preventDefault();toggleHelp();return;}const k=e.key.length===1?e.key.toLowerCase():e.key;if(['w','a','s','d','e','q','r','c','z','x','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','l',' ','Shift'].includes(k)){e.preventDefault();if(!started||suspended||travel)return;lastInput='keyboard';keys.add(k);if(k===' '){if(!e.repeat)jump();return}if(!e.repeat){if(k==='l')cycleFlashlight();if(k==='e')primaryAction();if(k==='c')toggleCrouch();if(k==='q')putBack();if(k==='z'&&held)held.group.rotation.y-=Math.PI/6;if(k==='x'&&held)held.group.rotation.y+=Math.PI/6;if(k==='r')startOutside()}}});
 window.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys.delete(k);});
 function clearInput(){viewerHud?.clear();resetSprint();keys.clear();Object.keys(touch).forEach(k=>touch[k]=0);lastPad={};drag=null;}
 // Backgrounding and graphics loss can swallow keyup and pointerup.
 function pauseControls(){
  clearInput();
  outdoorGames?.pause?.();
  if(chariotRide?.active)chariotRide.pause?.();
 }
 window.addEventListener('blur',clearInput);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseControls();});
 function lookBy(dx,dy){
  if(!held){
   yaw-=dx*.004;pitch=Math.max(-1.5,Math.min(1.3,pitch-dy*.004));
   return;
  }
  const turn=dx*.008,tilt=dy*.008;
  if(held.cabinet?.rotate(turn,tilt)){
   held.clipQuaternion=null;
   return;
  }
  held.group.rotation.y+=turn;
  held.group.rotation.x+=tilt;
 }
 const inspectionMatrix=new T.Matrix4(),inspectionCorner=new T.Vector3();
 function constrainInspection(delta=0){if(!held)return null;if(!held.clipQuaternion||!held.clipQuaternion.equals(held.group.quaternion)){camera.updateMatrixWorld(true);let front=-Infinity;held.model.traverse(o=>{if(!o.isMesh||!o.geometry)return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const box=g.boundingBox;if(!box||box.isEmpty())return;inspectionMatrix.copy(camera.matrixWorldInverse).multiply(o.matrixWorld);for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z]){inspectionCorner.set(x,y,z).applyMatrix4(inspectionMatrix);front=Math.max(front,inspectionCorner.z);}});held.clipMin=C.inspectionClearance(Number.isFinite(front)?front-held.group.position.z:.5,camera.near);held.clipQuaternion=held.group.quaternion.clone();}const distance=C.inspectionDistance(-held.group.position.z,delta,held.clipMin);held.group.position.z=-distance;return{distance,atLimit:distance<=held.clipMin+.001};}
 function resetMouseView(){if(held){positionHeld();toast('Artifact view reset.');}else{if(mode==='cardboard')viewerFit.set({...fitSettings,fov:85});else{landscapeFov=72;camera.fov=landscapeFov;camera.updateProjectionMatrix();}recenter();toast('View size reset and recentered.');}}
 function releaseMouse(){if(document.pointerLockElement===canvas)document.exitPointerLock?.();}
 let mouseLockPending=false;
 $('canopic-return').onclick=()=>putBack();
 $('view-settings').addEventListener('click',event=>{if(event.target.closest('button'))$('help').close();},true);
 $('mouse-look').onclick=async()=>{if(document.pointerLockElement===canvas){releaseMouse();return}if(mouseLockPending)return;if(!canvas.requestPointerLock){toast('Drag the scene to look. Left-click picks up; right-click jumps or returns a held artifact.');canvas.focus();return}mouseLockPending=true;try{await canvas.requestPointerLock();}catch{toast('Mouse capture unavailable. Drag the scene to look instead.');}finally{mouseLockPending=false;canvas.focus({preventScroll:true});}};
 document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===canvas;drag=null;$('mouse-look').textContent=locked?'Release mouse (Esc)':'Mouse look';$('mouse-look').setAttribute('aria-pressed',String(locked));if(locked)toast('Move the mouse to look · left-click pick up · right-click jump / return · Esc frees the cursor.');else clearInput();});
 document.addEventListener('pointerlockerror',()=>{mouseLockPending=false;toast('Drag the scene to look instead. Left-click picks up; right-click jumps or returns a held artifact.');});
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&started&&!suspended&&!viewerFit.open){if(drag&&Math.hypot(e.movementX,e.movementY)>0)drag.moved=true;if(!held||drag?.button===0||drag?.button===1)lookBy(e.movementX,e.movementY);};});
 let drag=null;
 canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()});
 canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)return;if(viewerHud.wheel(e))return;if(!started||suspended)return;e.preventDefault();lastInput='mouse';
  if(studyDialog.open&&(drag?.button===2||(e.buttons&2))){
   if(drag)drag.moved=true;
   panStudy(-C.wheelPixels(e.deltaY,e.deltaMode,study.stage.clientHeight));
   return;
  }
  if(held?.cabinet?.zoom(C.wheelPixels(e.deltaY,e.deltaMode,innerHeight))){held.clipQuaternion=null;return;}if(held){const result=constrainInspection(C.wheelPixels(e.deltaY,e.deltaMode,innerHeight));if(studyDialog.open)return;toast(result.atLimit?'Closest view · stopped before the surface':'Artifact zoom: '+(1.03/result.distance).toFixed(1)+'× · drag to turn or tilt');return;}
  if(mode==='cardboard')viewerFit.set(C.viewerWheel(fitSettings,'fov',e.deltaY,e.deltaMode,innerHeight));else{landscapeFov=C.viewerWheel({fov:landscapeFov},'fov',e.deltaY,e.deltaMode,innerHeight).fov;camera.fov=landscapeFov;camera.updateProjectionMatrix();}
  toast('View size: '+Math.round(camera.fov)+'° · wheel click resets');
 },{passive:false});
 canvas.addEventListener('pointerdown',e=>{if(viewerHud.pointerDown(e))return;if(!started||suspended||![0,1,2].includes(e.button))return;lastInput='mouse';canvas.focus({preventScroll:true});e.preventDefault();if(e.button===1&&!held){resetMouseView();return}drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,since:performance.now(),walkEligible:mode==='cardboard'&&!held&&e.button===0,walked:false,moved:false,button:e.button};if(document.pointerLockElement!==canvas)try{canvas.setPointerCapture?.(e.pointerId);}catch{}});
 canvas.addEventListener('click',e=>{if(viewerHud.click(e))e.preventDefault();});
 canvas.addEventListener('pointermove',e=>{if(viewerHud.pointerMove(e))return;if(!drag||drag.id!==e.pointerId||document.pointerLockElement===canvas)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
  if(drag.moved&&studyDialog.open&&drag.button===2)panStudy(dy);
  else if(drag.moved&&(!held||C.mouseRotationAllowed(drag.button,e.pointerType)))lookBy(dx,dy);
  drag.x=e.clientX;drag.y=e.clientY;
 });
 canvas.addEventListener('pointerup',e=>{if(viewerHud.pointerUp(e))return;if(!drag||drag.id!==e.pointerId)return;const action=C.mouseReleaseAction(drag,performance.now(),!!held);drag=null;if(action==='pick'){const rect=canvas.getBoundingClientRect();pickup(document.pointerLockElement===canvas?null:new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1));}else if(action==='return')putBack();else if(action==='jump')jump();});canvas.addEventListener('pointercancel',e=>{viewerHud.pointerUp(e,true);drag=null;});canvas.addEventListener('lostpointercapture',e=>{viewerHud.pointerUp(e,true);drag=null;});
 document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();touch[b.dataset.move]=1;b.setPointerCapture(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>touch[b.dataset.move]=0)});
 const boardIframe=$('senet-game-frame'),senetProblem=$('senet-problem');
 function checkSenetTable(){
  if(!boardIframe.getAttribute('src'))return;
  // Missing scripts leave the frame without a status. A slow model,
  // by contrast, has a live table waiting for its first load.
  const state=boardIframe.contentDocument?.documentElement?.dataset.senetState;
  const failed=state!=='loading'&&state!=='ready';
  senetProblem.hidden=!failed;
  if(failed&&$('senet-game-dialog').open)$('senet-retry').focus({preventScroll:true});
 }
 boardIframe.addEventListener('load',checkSenetTable);
 boardIframe.addEventListener('senet-failed',checkSenetTable);
 function loadSenetTable(count){
  senetProblem.hidden=true;
  boardIframe.dataset.players=String(count);
  boardIframe.src='senet-table.html?embedded=tomb&throws=weighted&v=keeper-1-restore-sfx-fit2-seats2-cache1&players='+count;
 }
 $('senet-retry').onclick=()=>loadSenetTable(boardIframe.dataset.players);
 async function openSenetGame(players=2){
  if(!collection.collected.includes('senet')){toast('Collect the Senet board to set up the outdoor table.');return;}
  if(collection.busy||outdoorGames?.active||$('senet-game-dialog').open)return;
  if(mode==='cardboard')await setMode('landscape');
  clearInput();releaseMouse();suspended=true;
  boardIframe.dataset.graphics=limitTextures()?'low':'standard';
  const count=players===1?1:2;
  if(!boardIframe.getAttribute('src')||boardIframe.dataset.players!==String(count)||!senetProblem.hidden)loadSenetTable(count);
  $('senet-game-dialog').showModal();
 }
 $('senet-game-open').onclick=openSenetGame;$('senet-game-held').onclick=openSenetGame;$('senet-game-close').onclick=()=>$('senet-game-dialog').close();
 $('senet-game-dialog').addEventListener('close',()=>{suspended=false;clearInput();lastPad={};canvas.focus({preventScroll:true});});
 window.addEventListener('message',event=>{if(event.origin===location.origin&&event.source===$('senet-game-frame').contentWindow&&event.data?.type==='field-lab-senet-close'&&$('senet-game-dialog').open)$('senet-game-dialog').close();});
 $('access-ramps').onchange=e=>{rampsEnabled=e.target.checked;accessRamps.forEach(r=>r.visible=rampsEnabled);buildCollision();toast('Access ramps '+(rampsEnabled?'enabled':'disabled')+'.');};$('start-landscape').onclick=()=>setMode('landscape');$('exit-cardboard').onclick=()=>setMode('landscape');$('recenter').onclick=recenter;$('vr-recenter').onclick=recenter;document.querySelectorAll('.vr-hints-toggle').forEach(b=>b.onclick=()=>screenTools.toggleVrHints());$('home').onclick=()=>startOutside();$('jump').onclick=jump;$('pick').onclick=primaryAction;$('collect-held').onclick=collectHeld;$('put-back').onclick=putBack;$('spin-left').onclick=()=>{if(held)held.group.rotation.y-=Math.PI/6};$('spin-right').onclick=()=>{if(held)held.group.rotation.y+=Math.PI/6};$('help-button').onclick=()=>toggleHelp();$('close-help').onclick=()=>$('help').close();
 $('play-help').onclick=()=>{if(!travel&&!collection.busy&&!document.querySelector('dialog[open]'))toggleHelp();};
 $('audio-sources').addEventListener('toggle',event=>{
  const list=event.currentTarget,panel=$('help');
  if(!list.open||!panel.open)return;
  const summary=list.querySelector('summary');
  if(list.querySelector('a').getBoundingClientRect().bottom>panel.getBoundingClientRect().bottom||
     summary.getBoundingClientRect().top<panel.querySelector('.controls-top').getBoundingClientRect().bottom){
   summary.scrollIntoView({block:'start'});
  }
 });
 $('help').addEventListener('close',()=>{
  if(learning)$('mapping-status').textContent='';
  learning=false;suspended=false;
  // The same Minus press may still be down when the close event is delivered.
  lastPad=C.input(connectedPad(),pickButton);
  // At the welcome screen, Shift+Tab from this button reaches Start.
  const destination=started?canvas:$('help-button');
  destination.focus({preventScroll:true});
 });
 $('pick-mapping').onchange=e=>mapPickButton(Number(e.target.value),true);
 $('learn-button').onclick=()=>{
  learning=true;
  releaseBeforeLearning=!!connectedPad()?.buttons.some(b=>b?.pressed);
  $('mapping-status').textContent='Release all buttons, then press the button you want to use for Pick up.';
 };

 function applyFit(settings){fitSettings=settings;window.TombMac?.syncFit(settings);lensMat.uniforms.strength.value=settings.lens;lensMat.uniforms.swap.value=settings.swap;lensMat.uniforms.verticalShift.value=settings.vertical;lensMat.uniforms.horizontalShift.value=settings.horizontal;lensMat.uniforms.verticalBalance.value=settings.balance;stereo.eyeSep=settings.eye;if(mode==='cardboard'){camera.fov=settings.fov;camera.updateProjectionMatrix();}}
 document.querySelectorAll('[data-mouse-jump]').forEach(b=>b.onclick=()=>{lastInput='mouse';jump();canvas.focus({preventScroll:true});});
 const viewerHud=window.TombViewerHUD.create({THREE:T,canvas,settings:()=>fitSettings,active:()=>mode==='cardboard',adjustWheel:(e,key)=>viewerFit.wheel(e,key),move:(direction,value)=>{touch[direction]=value;}});lensMat.uniforms.hudImage.value=viewerHud.texture;
 const viewerFit=window.TombViewer.create({change:applyFit,test:value=>{lensMat.uniforms.fitTest.value=value==='dots'?1:value==='edges'?2:0;},pause:()=>{suspended=true;clearInput();releaseMouse();},resume:()=>{suspended=false;lastPad={};},recenter,focus:()=>canvas.focus({preventScroll:true})});
 const screenTools=window.TombInterface.create({focus:()=>canvas.focus({preventScroll:true}),pause:()=>{suspended=true;clearInput();releaseMouse();},resume:()=>{suspended=viewerFit.open;lastPad={};},message:toast});
 const desktop=window.TombMac?.mount({T,scene,camera,renderer,graphics,firstSettings,
  toggleCrouch,setMode,viewerFit,settings:()=>fitSettings,
  visitRoom(name){
   if(name==='treasury'&&!shrineComplete()){
    toast('Open and record the four shrines outside to enter the Treasury.');return;
   }
   transition(name,()=>arriveRoom(name));
  }
 });
 // Some classroom filters block even the local audio script. Let the
 // valley, notebook, Senet and the courses use the same silent controls.
 function silentEffects(button){
  const noop=()=>{};
  const settings=document.createElement('button');
  settings.id='effects-settings';settings.type='button';
  $('tomb-audio-settings')?.append(settings);
  for(const control of [button,settings]){
   control.textContent=control===button?'Effects off':'Effects unavailable';
   control.title='Reload to try sound effects again';
   control.disabled=true;control.setAttribute('aria-pressed','false');
  }
  return {enabled:false,play:()=>noop,cue:noop,stop:noop,unlock:noop,warm:noop,
   gallop:noop,spin:noop,update:noop,potImpact:noop,stickClatter:noop};
 }
 const tombAudio=window.TombAudio?.create({button:$('tomb-sound')})??silentEffects($('tomb-sound'));
 window.TombEffects=tombAudio;
 const recordNote=event=>{
  if(event.target.matches('#book-observation,#layer-observation,#shrine-observation')&&event.target.value.trim())tombAudio.cue('pencil');
 };
 document.addEventListener('change',recordNote);
 // Keep the portrait and table in their existing documents. Attach sounds
 // to the active book only and never create an audio context per page turn.
 $('pixel-book-frame').addEventListener('load',event=>{
  const doc=event.target.contentDocument;if(!doc)return;
  doc.addEventListener('change',recordNote);
  doc.addEventListener('book-page-turn',()=>tombAudio.cue('page'));
  doc.addEventListener('click',e=>{
   if(e.target.closest('#catalog-previous,#catalog-next'))tombAudio.cue('page');
   else if(e.target.closest('[data-equip]'))tombAudio.cue('jewel');
   else if(e.target.closest('.inspect-choice'))tombAudio.cue('lift');
   else if(e.target.closest('.find-photos button')&&doc.querySelector('.find-photo-viewer[open]'))tombAudio.cue('shutter');
  });
 });
 document.addEventListener('click',event=>{
  if(event.target.closest('.find-photos button')&&document.querySelector('.find-photo-viewer[open]'))tombAudio.cue('shutter');
 });
 $('senet-game-dialog').addEventListener('close',()=>tombAudio.stop());
 // Reopen saved models at study quality without loading every detailed
 // mesh and texture when the student presses Continue.
 async function loadSavedDetail(def,model,current,capture){
  if(def.id.startsWith('canopic'))return capture(model);
  const item={def,group:model,model};
  try{
   await walk.inspect?.(item,current);
   if(!current())return;
   if(!walk.hasDetail?.(def.id))await detail.focus(item);
   if(current())capture(model.clone(true));
  }finally{
   item.releaseOriginal?.();
   if(current())detail.clear();
  }
 }
 const notebook=window.TombNotebook.create({THREE:T,renderer,labelFor,coffinStudy:true,loadCoffinMaps:!window.TombMac,loadFindDetail:walk.inspect,loadSavedDetail,canOpen:()=>started&&!travel,canSave:()=>!progressStore||progressStore.current(),stoneStudy:{rotation:[.2,-1.24,0],restore:resize},catalog:[window.ChariotAssembly.record,...defs.filter(e=>e.id!=='nested-coffins-ai'),{id:'stone-sarcophagus',name:'Stone sarcophagus',room:'burial',credit:'akurtulus; Field Lab stone alignment and interior',url:'https://skfb.ly/ouRUN',license:'CC BY 4.0'},...window.TombNotebook.coffins,{id:'mask',name:'Gold funerary mask',room:'burial'},{id:'crook-staff-ai',name:'Crook and flail',room:'burial'},...window.HeadrestCabinet.items.map(e=>({...e,room:'annexe'})),...window.PaintedChestContents.items],onOpen:({study=false}={})=>{
  outdoorGames?.exit();releaseMouse();clearInput();suspended=true;
  if(!$('field-notebook').classList.contains('royal-scene'))tombAudio.cue('page');
  const frame=$('pixel-book-frame');
  if(guided&&window.TombMac&&!study&&!frame.hasAttribute('src')){
   frame.src='paper-inventory/ranger-mac.html?tomb=1&v=royal-3-views13-save1';
  }
  if(!window.TombMac&&!study&&!frame.hasAttribute('src')){
   frame.src=document.documentElement.dataset.guides==='off'
    ?'paper-inventory/finds.html?tomb=1&v=ring-1-views13-save1'
    :'paper-inventory/ranger.html?tomb=1&v=royal-3-views17-save1';
  }
 },onClose:()=>{suspended=false;lastPad={};canvas.focus({preventScroll:true});}});
 // Benchmarks and guided test tours must never overwrite a student's save.
 const progressStore=testRun||playtest?null:window.TombProgress.create({
  ids:notebook.ids,layers:window.BurialLayers.layers,coffins:window.TombCollection.coffins,
  parts:window.ChariotAssembly.parts,rooms:Rooms.labels,warning:toast
 });
 const refreshSave=progressStore&&window.TombProgress.mount(progressStore,notebook.total,Rooms.labels);
 let resumeProgress,savedOutfit=null;
 function saveProgress(){
  if(!progressStore||!started||travel)return;
  // Save the walking pose, never the separate camera for an inspection,
  // ride, game or opening animation. A low doorway uses the room entrance.
  const position=jumpState.grounded&&!crouched?
   [player.x,player.z,foot,yaw,pitch].map(n=>Number(n.toFixed(4))):null;
  progressStore.write({found:collection.collected,room:areas.active,position,
   placed:exteriorLink.canOpen(),stage:collection.stage,fitted:chariotWorkshop?.fitted||[],
   canopic:exhibits.find(e=>e.canopic)?.canopic.openedStage||0,
   equipped:regalia?.outfit||savedOutfit});
 }
 if(progressStore){
  window.addEventListener('pagehide',saveProgress);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveProgress();});
  window.addEventListener('storage',event=>{
   if(event.key!==null&&event.key!==window.TombProgress.key)return;
   if(!started&&!travel)refreshSave();
   else progressStore.current();
  });
  // Periodic checkpoints cover a power loss while walking. Identical
  // snapshots don't write to storage, even if the tab stays open all day.
  setInterval(()=>{if(!document.hidden&&!suspended&&!collection.busy)saveProgress();},5000);
 }
 // A discovery can arrive through normal inspection or an opened coffin.
 // Wait for the previous dialog and any collection animation to finish.
 const regalia=guided?window.RangerRegalia?.create({
  dialog:$('field-notebook'),notebook,onChange:saveProgress,lowGraphics:limitTextures,message:toast,loadEquipment:walk.loadEquipment,
  canShow:()=>!travel&&!suspended&&!held&&!collection.busy&&!document.querySelector('dialog[open]'),
  loadPortrait(){
   const url='paper-inventory/models/explorer.glb';
   return walk.loadPortrait?.(url)??loader.loadAsync(url);
  }
 }):null;
 if(regalia)window.TombBookBridge.regalia=regalia;
 // Fit the stone and lid off-scene before moving them into the outdoor assembly.
 const stoneStage=new T.Group();
 const burialLayers=window.BurialLayers.create({THREE:T,scene:stoneStage,collectionMode:true,onChange:()=>{if(collisionWorld)buildCollision();},message:toast});
 // Retire the teaching-copy controls in the tomb; the standalone test remains available.
 const coffinActivity=null;
 document.body.classList.add('burial-collection');
 const burialOpening=window.BurialWorldOpening.create({THREE:T,scene,camera,clearing:window.TombTransport.clearing,burialLayers,actorProvider:()=>collection.prepareActor(),groundHeight:(x,z)=>exteriorLink?.canOpen()?exteriorLink.height(x,z):0,onStatus:text=>{const el=$('collection-status');if(el)el.textContent=text;},sound:(kind,stage)=>tombAudio.play(kind,stage),pause:()=>{suspended=true;clearInput();releaseMouse();},resume:()=>{suspended=false;clearInput();lastPad={};canvas.focus({preventScroll:true});},onComplete:(point,goal)=>{foot=point.y;player.set(point.x,foot+eyeHeight(),point.z);jumpState={feet:foot,height:0,velocity:0,grounded:true,origin:foot};yaw=Math.atan2(-(goal.x-player.x),-(goal.z-player.z));pitch=Math.atan2(goal.y-player.y,Math.hypot(goal.x-player.x,goal.z-player.z));sensorBase=null;}});
 const collection=window.TombCollection.create({THREE:T,scene,camera,picking,loader:new T.GLTFLoader(),loadExplorer:async()=>{
   const model=await loadOpeningModel();
   regalia?.dress(model.scene);
   return model;
  },burialLayers,notebook,checkpoint:saveProgress,studyWornFinds:true,nameForCard:playLabel,labelFor,onCoffinOpened:(id,options)=>burialFinds?.reveal(id,options)||0,contentsFor:id=>burialFinds?.contentsFor(id)||[],openLayers:index=>burialOpening.open(index),colliders,burialLayersSkipped:()=>!!burialOpening.lastResult?.skipped,groundHeight:(x=exteriorLink?.center.x,z=exteriorLink?.center.z)=>exteriorLink?.canOpen()?exteriorLink.height(x,z):0,openingGate:{canOpen:()=>exteriorLink?.canOpen()||false,canTransport:()=>exteriorLink?.openingGate.canTransport()||false,transport:moveBurialOutside},
  pause:options=>{if(!options?.preserveInspection)putBack();releaseMouse();clearInput();},resume:()=>{clearInput();canvas.focus({preventScroll:true});},
  aimAt:goal=>{yaw=Math.atan2(-(goal.x-player.x),-(goal.z-player.z));updateCamera();pitch=Math.atan2(goal.y-camera.position.y,Math.hypot(goal.x-camera.position.x,goal.z-camera.position.z));sensorBase=null;updateCamera();},
  openEnclosure:()=>aimBurialLayer(),approach:(goal,content)=>{
   const views=[[0,-1.7],[.2,-1.7],[-.2,-1.7],[1.25,-.35]];
   if(content==='innermost-coffin')views.unshift([1.26,.46],[-1.26,.46]);
   for(const [dx,dz] of views){const x=goal.x+dx,z=goal.z+dz,f=resolveFloor(x,z,exteriorLink?.canOpen()?exteriorLink.height(x,z):0);if(Number.isFinite(f)&&collisionWorld.clear(x,z,f,bodyHeight,bodyRadius)){foot=f;player.set(x,f+eyeHeight(),z);jumpState={height:0,velocity:0,grounded:true};updateCamera();break;}}},
  changed:()=>{
   regalia?.sync(collection.collected);
   saveProgress();
   if(regalia&&desktop){
    const body=scene.getObjectByName('Explorer player body');
    if(body?.getObjectByName('mixamorigLeftHand'))regalia.dress(body,true);
   }
   if(collection.collected.some(id=>id.startsWith('chariot-')))document.body.classList.add('has-chariot-part');
   if(areas.active==='outside')preparePractice();for(const e of exhibits)if(e.ready&&e.def.interaction==='burial-layer')e.pickBounds.setFromObject(e.group);if(collisionWorld)buildCollision();},sound:(kind,stage,options)=>tombAudio.play(kind,stage,options),message:toast});
 function containerCollectionUI(){if(held?.canopic)$('canopic-status').textContent=playLabel(held.canopic.selectedName);const h=$('headrest-collect'),c=$('canopic-collect');if(h){const a=held?.cabinet,id=a?.state.selected;h.disabled=!a||(id==='box'?!a.empty:!!a.items.find(i=>i.id===id)?.collected);h.textContent=id&&id!=='box'?'Collect selected item':a?.empty?'Collect empty box':'Collect box · contents first';}if(c){const target=held?.canopic?.collectTarget();c.disabled=!target;c.textContent=target?'Collect '+target.name:'Open the containers to reach their contents first';}}
 for(const [id,panel]of [['headrest-collect','headrest-contents'],['canopic-collect','canopic-contents']]){const button=document.createElement('button');button.id=id;button.type='button';$(panel).append(button);}
 $('headrest-collect').onclick=()=>{const e=held,a=e?.cabinet;if(!a)return;const id=a.state.selected;if(id==='box'){if(a.empty)collection.collectArtifact(e.def,e.def.id==='painted-chest'?a.sourceBox():e.model,()=>{e.group.visible=false;});else toast('Collect every item before collecting its box.');}else{const target=a.inspectTarget();if(target)collection.collectArtifact({...target.def,room:target.def.room||'annexe'},target.group,()=>a.collect(id));}};
 $('canopic-collect').onclick=()=>{const e=held,a=e?.canopic,target=a?.collectTarget();if(!target)return;collection.collectArtifact({id:target.id,name:target.name,room:'treasury'},target.source,()=>{a.collect(target.key);if(a.complete)e.group.visible=false;});};
 containerCollectionUI();
 document.querySelectorAll('[data-headrest]').forEach(b=>b.onclick=()=>chooseHeadrest(b.dataset.headrest));
 if(playtest)renderer.info.autoReset=false;
 const deviceCheck=testRun||(playtest?{
  frame(time,activity){
   if(!started||travel)return;
   const area=activity||outdoorGames?.activity||Rooms.labels[areas.active]||'Tomb';
   playtest.frame(time,studyDialog.open?area+' / study':area,canvas,renderer.info,graphics.settings);
  }
 }:window.TombDeviceCheck.create({canvas,settings:()=>graphics.settings,
  activity:()=>studyDialog.open?'Object study':outdoorGames?.activity||Rooms.labels[areas.active]||'Tomb'}));
 const recoveryPanel=$('graphics-recovery');
 const graphicsRecovery=window.TombGraphicsRecovery.create({canvas,
  pause(){
   const previous=suspended;
   suspended=true;pauseControls();releaseMouse();tombAudio.stop();
   window.TombGraphicsRecovery.release([scene,camera,exteriorLink?.outdoors,interior,
    ...Object.values(areas.groups),held?.group,outdoorGames?.playScene,chariotRide?.world]);
   return previous;
  },
  restore(previous){
   // Ignore inputs begun while the recovery banner covered the scene.
   pauseControls();
   studyStill=false;scene.environment=null;recoveryScale=true;setGraphics('low');suspended=previous;
   lastTime=performance.now();
  },
  show(visible,message){
   // A fixed banner in the page cannot appear above a modal study view.
   const dialog=visible&&document.querySelector('dialog[open]');
   const host=dialog||document.body;
   if(recoveryPanel.parentElement!==host)host.append(recoveryPanel);
   recoveryPanel.hidden=!visible;
   $('graphics-recovery-message').textContent=message;
  }
 });$('graphics-reload').onclick=()=>location.reload();resize();requestAnimationFrame(frame);load();
})();


