/* Evidence-based rooms; display coordinates preserve examination space. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EgyptTombPlacements=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const data={
  "revision": "shabti-pair-1",
  "teacherOrder": [
    "throwing-sticks-ai",
    "headrest-ai",
    "fan-ai",
    "senet",
    "painted-chest",
    "chariot-ai"
  ],
  "notice": "Objects rest on the room floor or documented burial support without modern exhibit stands. Room associations follow the cited evidence; exact coordinates and unverified model matches remain approximate.",
  "entries": [
    {"id": "scarab-bracelet", "room": "treasury", "display": {"pos": [-6.5, -8.5], "size": 0.22, "floor": 0, "stand": false}, "note": "Treasury · licensed scarab-bracelet comparison model. Its particular ancient owner, excavation findspot and identification as a Tutankhamun object are unverified. This floor display is an approximate teaching position. Collect it to wear it on the book character’s wrist.", "confidence": "Comparison model; unverified ancient identification and approximate display position", "evidence": ["https://skfb.ly/pxoON"]},
    {"id": "shawabti-nedjem", "room": "treasury", "display": {"pos": [-2.95, -10.2], "size": 0.3, "floor": 0, "stand": false, "yaw": -1.5707963267948966}, "note": "Treasury \u00b7 Shawabti of Nedjem model by The Egypt Centre. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate.", "evidence": ["https://www.griffith.ox.ac.uk/gri/4tutshaw.html", "https://sketchfab.com/3d-models/shabti-of-nedjem-w760-f975e1e56d6744cfb5963367b0160253"], "confidence": "Different-owner comparison; approximate teaching placement"},
    {"id": "shawabti-ramose", "room": "treasury", "display": {"pos": [-2.95, -9.9], "size": 0.3, "floor": 0, "stand": false, "yaw": -1.5707963267948966}, "note": "Treasury \u00b7 Shawabti of Ramose model by Fitzwilliam Museum. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate.", "evidence": ["https://www.griffith.ox.ac.uk/gri/4tutshaw.html", "https://sketchfab.com/3d-models/shabti-of-ramose-37128a12fc4d4c5e842a872f4085664d"], "confidence": "Different-owner comparison; approximate teaching placement"},
    {"id": "shawabti-psamtik", "room": "treasury", "display": {"pos": [-2.95, -9.6], "size": 0.23, "floor": 0, "stand": false, "yaw": -1.5707963267948966}, "note": "Treasury \u00b7 Shawabti of Psamtik model by The Egypt Centre. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate.", "evidence": ["https://www.griffith.ox.ac.uk/gri/4tutshaw.html", "https://sketchfab.com/3d-models/shabti-of-psamtik-hargm3632-932aa55171b04c33ba0e803f555896e4"], "confidence": "Different-owner comparison; approximate teaching placement"},
    {"id": "shawabti-horudja", "room": "treasury", "display": {"pos": [-2.95, -9.3], "size": 0.23, "floor": 0, "stand": false, "yaw": -1.5707963267948966}, "note": "Treasury \u00b7 Shawabti of Horudja model by The Egypt Centre. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate.", "evidence": ["https://www.griffith.ox.ac.uk/gri/4tutshaw.html", "https://sketchfab.com/3d-models/shabti-of-horudja-hargm7373-160c00aa5abb4f8aa1ac6af07796eb53"], "confidence": "Different-owner comparison; approximate teaching placement"},
    {"id": "shawabti-nesi-qa-shu", "room": "treasury", "display": {"pos": [-2.95, -9], "size": 0.23, "floor": 0, "stand": false, "yaw": -1.5707963267948966}, "note": "Treasury \u00b7 Shawabti of Nesi-qa-Shu model by The Watt Institution. A different ancient owner, used as a teaching stand-in for Tutankhamun\u2019s shawabti groups. Shape and inscriptions differ from Tut\u2019s originals; this floor arrangement and display scale are approximate.", "evidence": ["https://www.griffith.ox.ac.uk/gri/4tutshaw.html", "https://sketchfab.com/3d-models/shabti-figure-8161d0bfc36348ecaa5a59fcb38e8644"], "confidence": "Different-owner comparison; approximate teaching placement"},

    {"id": "shabti-nemes-ai", "room": "treasury", "display": {"pos": [-5.9, -8.85], "size": 0.52, "floor": 0, "stand": false, "yaw": 1.5707963267948966}, "evidence": ["https://www-griffith.ames.ox.ac.uk/gri/4tutshaw.html", "https://tutankhamun.griffith.ox.ac.uk/rooms/treasury", "https://www-griffith.ames.ox.ac.uk/gri/carter/330i-c330i-1.html"], "confidence": "Documented object type in room; approximate teaching position and size, exact object match unverified", "note": "Treasury · AI teaching reconstruction of a royal shabti funerary figure. Nemes headcloth, crossed arms, crook and flail identify the intended type. Shabtis were stored in containers in this room and in the Annexe. This accessible floor arrangement is approximate; a specific ancient object, inscription and exact findspot are not established for the generated mesh."},
    {"id": "shabti-khepresh-ai", "room": "treasury", "display": {"pos": [-5.9, -9.2], "size": 0.48, "floor": 0, "stand": false, "yaw": 1.5707963267948966}, "evidence": ["https://www-griffith.ames.ox.ac.uk/gri/4tutshaw.html", "https://tutankhamun.griffith.ox.ac.uk/rooms/treasury", "https://globalegyptianmuseum.org/detail.aspx?id=14815"], "confidence": "Documented object type in room; approximate teaching position and size, exact object match unverified", "note": "Treasury · AI teaching reconstruction of a royal shabti funerary figure. Khepresh (blue) crown, crossed arms, crook and flail identify the intended type. Shabtis were stored in containers in this room and in the Annexe. This accessible floor arrangement is approximate; a specific ancient object, inscription and exact findspot are not established for the generated mesh."},



    {"id": "funerary-bed", "room": "antechamber", "display": {"pos": [1.4, -3.6], "size": 2.2, "floor": 0.6, "stand": false}, "note": "Antechamber · earlier licensed funerary-bed study by Ioan / ioancroitor, retained separately from the cow-headed couch. The creator notes incorrect leg count; this is an approximate teaching model and floor position.", "confidence": "Earlier licensed comparison; approximate teaching scale and position", "evidence": ["https://sketchfab.com/3d-models/funerary-bed-of-tutankamon-9e5f87248ca940e98c9053c84b8b8b60"]},
    {"id": "funerary-bed-ai", "room": "antechamber", "comparison": "73", "display": {"pos": [3.4, -3.5], "size": 2.2, "floor": 0.6, "stand": false}, "note": "Antechamber \u00b7 teacher-supplied Meshy cow-headed funerary couch, used as an approximate comparison for Carter 73. Horned sun disks and bovine heads identify the intended type; animal bodies, surface decoration, base and dimensions remain approximate.", "confidence": "Approximate teaching model and position", "evidence": ["https://www.griffith.ox.ac.uk/gri/carter/073.html"]},
    {"id": "diadem-ai", "room": "burial", "display": {"pos": [-2.25, -3.15], "size": 0.22, "floor": 0, "baseY": 0.65, "stand": false}, "note": "Burial chamber \u00b7 Meshy teaching comparison for the royal diadem (Carter 256,4,o), originally worn on the king\u2019s head. Displayed beside the coffin assemblage for inspection; geometry, display size and position are approximate.", "confidence": "Teaching comparison; approximate position and model fidelity", "evidence": ["https://www.griffith.ox.ac.uk/gri/carter/256-4-o.html"]},
    {"id": "ankhesenamun-chest", "room": "treasury", "display": {"pos": [-6.1, -9.95], "floor": 0, "size": 0.95, "stand": false, "yaw": 0}, "confidence": "Approximate visual stand-in; different original object", "evidence": ["https://skfb.ly/oLPyn", "https://www.griffith.ox.ac.uk/gri/carter/burton/p1083.jpg"], "note": "Treasury teaching stand-in for a pale arched-lid storage chest; original model depicts a different chest associated with the Antechamber. Approximate size and position, not an identified Treasury find."},
    {
      "id": "burial-shrine-207-ai",
      "room": "burial",
      "comparison": "207",
      "display": {
        "pos": [
          -3.3765,
          -3.3678
        ],
        "floor": 0,
        "size": 5.265,
        "displayDimensions": [
          3.63,
          2.98,
          5.265
        ],
        "yaw": 3.141592653589793,
        "stand": false,
        "interaction": "burial-layer"
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/207.html",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/207-c207-01.html",
        "https://www.griffith.ox.ac.uk/learning/look/burial-chamber-plan.html"
      ],
      "confidence": "Documented nesting order; approximate model fit and shared display center",
      "note": "Burial chamber · Carter 207, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."
    },
    {
      "id": "burial-shrine-237-ai",
      "room": "burial",
      "comparison": "237",
      "display": {
        "pos": [
          -3.3765,
          -3.3678
        ],
        "floor": 0,
        "size": 4.03,
        "displayDimensions": [
          2.75,
          2.35,
          4.03
        ],
        "yaw": 3.141592653589793,
        "stand": false,
        "interaction": "burial-layer"
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/237.html",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/237-c237-01.html",
        "https://www.griffith.ox.ac.uk/learning/look/burial-chamber-plan.html"
      ],
      "confidence": "Documented nesting order; approximate model fit and shared display center",
      "note": "Burial chamber · Carter 237, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."
    },
    {
      "id": "burial-shrine-238-ai",
      "room": "burial",
      "comparison": "238",
      "display": {
        "pos": [
          -3.3765,
          -3.3678
        ],
        "floor": 0,
        "size": 3.565,
        "displayDimensions": [
          2.29,
          2.08,
          3.565
        ],
        "yaw": 3.141592653589793,
        "stand": false,
        "interaction": "burial-layer"
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/238.html",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/238-c238-01.html",
        "https://www.griffith.ox.ac.uk/learning/look/burial-chamber-plan.html"
      ],
      "confidence": "Documented nesting order; approximate model fit and shared display center",
      "note": "Burial chamber · Carter 238, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."
    },
    {
      "id": "burial-shrine-239-ai",
      "room": "burial",
      "comparison": "239",
      "display": {
        "pos": [
          -3.3765,
          -3.3678
        ],
        "floor": 0,
        "size": 3.09,
        "displayDimensions": [
          1.81,
          1.92,
          3.09
        ],
        "yaw": 3.141592653589793,
        "stand": false,
        "interaction": "burial-layer"
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/239.html",
        "https://www.griffith.ox.ac.uk/gri/4tutshr23.html",
        "https://www.griffith.ox.ac.uk/learning/look/burial-chamber-plan.html"
      ],
      "confidence": "Documented nesting order; approximate model fit and shared display center",
      "note": "Burial chamber · Carter 239, nested around the sarcophagus and three coffins. Meshy teaching reconstruction; decoration, hidden surfaces and exact fit are approximate."
    },
    {
      "id": "nested-coffins-ai",
      "room": "burial",
      "comparison": "253–255",
      "display": {
        "pos": [
          -3.3765,
          -3.3678
        ],
        "size": 2.24,
        "yaw": 3.141592653589793,
        "floor": 0,
        "baseY": 0.64,
        "depthScale": 0.6636799694,
        "restRotation": [
          -1.5707963267948966,
          0,
          0
        ],
        "stand": false,
        "interaction": "burial-layer"
      },
      "evidence": [
        "https://www.griffith.ox.ac.uk/gri/carter/250-299.html",
        "https://www.griffith.ox.ac.uk/learning/look/burial-chamber-plan.html"
      ],
      "confidence": "Documented nesting order; approximate reconstructed fit",
      "note": "Burial chamber · the existing three-coffin teaching assembly, Carter 253–255, inside the stone sarcophagus with its head west. Includes the wrapped teaching mummy, mask, crook and flail. The old souvenir coffin replica has been removed from this game."
    },
    {
      "id": "painted-chest",
      "room": "antechamber",
      "comparison": "21",
      "display": {
        "pos": [
          -0.65,
          -6.1
        ],
        "size": 0.61,
        "floor": 0.6,
        "stand": false
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/021-c021-1.html"
      ],
      "confidence": "Documented near guardian 22; approximate display coordinate",
      "note": "Antechamber · painted chest, Carter 21, close to the nemes guardian (Carter 22). Carter recorded its north–south orientation and believed ancient robbers had displaced it; the displayed coordinate is approximate."
    },
    {
      "id": "guardian-khat-ai",
      "room": "antechamber",
      "display": {
        "pos": [
          -0.65,
          -3.4
        ],
        "size": 1.9,
        "floor": 0.6,
        "stand": false,
        "yaw": 3.141592653589793
      },
      "evidence": [
        "https://gem.eg/en/collection/artefacts/guardian-statue-with-khat-headdress",
        "https://www.griffith.ox.ac.uk/discoveringTut/burton5/burtoncolour.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Antechamber · AI comparison for Tutankhamun’s guardian statue with khat headdress, mace and staff. The original pair flanked the sealed burial-chamber doorway. This companion faces the nemes guardian near the burial entrance; coordinates are approximate teaching positions. The generated all-gold finish differs from the originals’ black-and-gold surfaces; exact catalog match is unverified."
    },
    {
      "id": "guardian-statue-ai",
      "room": "antechamber",
      "display": {
        "pos": [
          -0.65,
          -5.3
        ],
        "size": 1.9,
        "floor": 0.6,
        "stand": false,
        "yaw": 0
      },
      "evidence": [
        "https://gem.eg/en/collection/artefacts/guardian-statue-with-nemes-headcloth",
        "https://www.griffith.ox.ac.uk/discoveringTut/burton5/burtoncolour.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Antechamber · AI comparison for Tutankhamun’s guardian (ka) statue with nemes headcloth, mace and staff. The original pair flanked the sealed burial-chamber doorway. Shown near the burial entrance at an approximate teaching position; this generated mesh is not a verified catalog match and its all-gold finish differs from the originals’ black-and-gold surfaces."
    },
    {
      "id": "throwing-sticks-ai",
      "room": "annexe",
      "display": {
        "pos": [
          6.5,
          -1
        ],
        "size": 0.65,
        "floor": -0.34,
        "stand": false,
        "restRotation": [
          1.5707963267948966,
          0,
          0
        ]
      },
      "evidence": [
        "https://tutankhamun.griffith.ox.ac.uk/journals-and-diaries/taa-i2428-51-6th-season/taa-i2439",
        "https://tutankhamun.griffith.ox.ac.uk/rooms/annexe"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Annexe · AI teaching copy near the weapons group. Carter recorded throw sticks below the doorway; this pair has no verified object-number match. Shown on the floor near the documented group; exact position is approximate."
    },
    {
      "id": "headrest-ai",
      "room": "annexe",
      "display": {
        "pos": [
          4.4,
          -0.4
        ],
        "size": 0.3,
        "floor": -0.34,
        "stand": false
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/403c-c403c-1.html",
        "https://tutankhamun.griffith.ox.ac.uk/journals-and-diaries/taa-i2428-51-6th-season/taa-i2439"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Annexe · AI comparison for the Shu-and-lions headrest, Carter 403c. The original was in a cabinet containing four headrests. Shown on the Annexe floor at the cabinet group; the original was inside a cabinet, which is not reconstructed.",
      "comparison": "403c"
    },
    {
      "id": "fan-ai",
      "room": "burial",
      "display": {
        "pos": [
          -1.95,
          -2.3
        ],
        "size": 0.95,
        "floor": 0,
        "stand": false,
        "restRotation": [
          1.5707963267948966,
          0,
          0
        ]
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/245-c245-1.html",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/245-c245-2.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Burial chamber · AI comparison for decorated fan 245, recorded on the south side between the two inner shrines, feathers east. Shown at floor level near the recorded southern group; missing feathers, shrines and exact geometry are not reconstructed.",
      "comparison": "245"
    },
    {
      "id": "senet",
      "room": "annexe",
      "display": {
        "pos": [
          5.1,
          -1.2
        ],
        "size": 0.5,
        "floor": -0.34,
        "stand": false
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/345-c345-01.html",
        "https://tutankhamun.griffith.ox.ac.uk/rooms/annexe"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Annexe · generic box geometry with a teaching surface redrawn after Carter 345 card 05. Tutankhamun’s game-box and separated parts were found in this room. Markings follow the recorded board, but box shape, side inscriptions and wood palette remain generic; floor position is approximate.",
      "comparison": "345"
    },
    {
      "id": "chariot-ai",
      "room": "antechamber",
      "display": {
        "pos": [
          5.9,
          -4.4
        ],
        "size": 1.1,
        "floor": 0.6,
        "stand": false
      },
      "evidence": [
        "https://www.griffith.ox.ac.uk/discoveringTut/burton5/burtoncolour.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Antechamber · teacher-supplied golden chariot in the equipment area. In the game its six teaching parts are collected separately and assembled at the outdoor workshop. Exact ancient chariot identity, part positions, details and assembly joints are unverified."
    },
    {
      "id": "lotus-ai",
      "room": "burial",
      "display": {
        "pos": [
          -4.55,
          -5.3
        ],
        "size": 0.7,
        "floor": 0,
        "stand": false
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/210-c210-1.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Burial chamber · AI perfume-vessel comparison for Carter 210, recorded inside the outer shrine before the next shrine’s north door. Exact model match is unverified; its gold-toned texture differs from calcite. Shown on the floor; exact position is approximate.",
      "comparison": "210"
    },
    {
      "id": "sandals-ai",
      "room": "burial",
      "display": {
        "pos": [
          -2.65,
          -3.37
        ],
        "size": 0.4,
        "floor": 0,
        "stand": false,
        "baseY": 0.64
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/250-299.html",
        "https://tutankhamun.griffith.ox.ac.uk/stories/unwrapping-tutankhamuns-mummified-body-november-1925"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Burial chamber · AI golden-footwear study. Gold funerary sandals were on the mummy’s feet inside the coffins. This exposed teaching copy is not a verified match to those sandals or a separate floor find. Displayed with the coffin assemblage rather than as a separate floor find; body and wrappings are not reconstructed."
    },
    {
      "id": "model-boat-ai",
      "room": "treasury",
      "display": {
        "pos": [-6.4, -8.1],
        "size": 0.7,
        "floor": 0,
        "stand": false
      },
      "evidence": [
        "https://www.griffith.ox.ac.uk/discoveringTut/burton5/burtoncolour.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Treasury · AI model-boat comparison near the southern group. Boats are documented in this room, including Burton photograph 1097b. Exact boat identity is unverified; floor coordinate is approximate."
    },
    {
      "id": "model-boat-2-ai",
      "room": "treasury",
      "display": {
        "pos": [
          -3.9,
          -9.1
        ],
        "size": 0.7,
        "floor": 0,
        "stand": false
      },
      "evidence": [
        "https://www.griffith.ox.ac.uk/discoveringTut/burton5/burtoncolour.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Treasury · second AI model-boat comparison, retained separately. Boats are documented in this room and also in the Annexe. No specific Carter number or exact findspot is assigned to this mesh; floor position is approximate."
    },
    {
      "id": "crook-staff-ai",
      "room": "burial",
      "display": {
        "pos": [
          -3.05,
          -3.37
        ],
        "size": 0.9,
        "floor": 0,
        "stand": false,
        "name": "Crook and flail · AI reconstruction",
        "baseY": 0.64,
        "restRotation": [
          1.5707963267948966,
          0,
          0
        ]
      },
      "evidence": [
        "https://tutankhamun.griffith.ox.ac.uk/sites/default/files/2026-03/Carter_The_Tomb_of_Tut.ankh_.amen_Volume_II.pdf"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Burial chamber · AI crook-and-flail comparison. Carter described a crook and flail held by the gold hands on the mummy’s wrappings. This is a separate teaching copy; exact dimensions and object match are unverified. Displayed with the coffin assemblage rather than as a separate floor find; body and wrappings are not reconstructed."
    },
    {
      "id": "pectoral-ai",
      "room": "treasury",
      "display": {
        "pos": [
          -6.25,
          -8.4
        ],
        "size": 0.3,
        "floor": 0,
        "stand": false,
        "restRotation": [
          1.5707963267948966,
          0,
          0
        ]
      },
      "evidence": [
        "https://www.griffith.ox.ac.uk/discoveringTut/burton5/burtoncolour.html",
        "https://www.globalegyptianmuseum.org/detail.aspx?id=14836"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Treasury · alternate AI pectoral study beside the jewellery collection. Pectorals are documented in Treasury containers, but this mesh has no secure catalog match; this is a teaching placement, not a claimed findspot."
    },
    {
      "id": "shield-ai",
      "room": "annexe",
      "display": {
        "pos": [
          6.6,
          0.55
        ],
        "size": 0.7,
        "floor": -0.34,
        "stand": false,
        "restRotation": [
          1.5707963267948966,
          0,
          0
        ]
      },
      "evidence": [
        "https://tutankhamun.griffith.ox.ac.uk/object-records/379",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/488b-c488b.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Annexe · AI ceremonial-shield comparison in the weapons room. Shields 379 and 488b belong to the Annexe group. This mesh’s exact catalog match is unverified; floor position is approximate."
    },
    {
      "id": "shield-2-ai",
      "room": "annexe",
      "display": {
        "pos": [
          3.5,
          0.55
        ],
        "size": 0.7,
        "floor": -0.34,
        "stand": false,
        "restRotation": [
          1.5707963267948966,
          0,
          0
        ]
      },
      "evidence": [
        "https://tutankhamun.griffith.ox.ac.uk/object-records/379",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/488b-c488b.html"
      ],
      "confidence": "Documented comparison/type room; approximate teaching position",
      "note": "Annexe · AI ceremonial-shield comparison in the weapons room. Shields 379 and 488b belong to the Annexe group. This mesh’s exact catalog match is unverified; floor position is approximate."
    },
    {
      "id": "canopic",
      "room": "treasury",
      "comparison": "266 / 266a / 266b",
      "display": {
        "pos": [
          -4.509,
          -10.124
        ],
        "size": 1.98,
        "floor": 0,
        "stand": false,
        "yaw": 0
      },
      "evidence": [
        "https://www-griffith.ames.ox.ac.uk/gri/carter/266-c266-01.html",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/266-p1144.html",
        "https://www-griffith.ames.ox.ac.uk/gri/carter/266-p1169.html"
      ],
      "confidence": "Documented east-wall centre and nesting; fitted to this room’s geometry with approximate generated face details",
      "note": "Treasury · nested canopy (266), bottomless wooden shrine (266a) and calcite canopic chest (266b), at the centre of the east wall behind Anubis. The lid starts fitted to the box; pick up to lift each enclosure and the stone lid. Carter/Burton photographs guide the group; model surfaces and exact fit remain approximate."
    }
  ]
};
 function apply(defs){
  const byId=new Map(data.entries.map(p=>[p.id,p]));
  for(const d of defs){const p=byId.get(d.id);if(p)Object.assign(d,p.display,{note:p.note,placement:p});}
  const rank=new Map(data.teacherOrder.map((id,i)=>[id,i]));
  defs.sort((a,b)=>(rank.get(a.id)??100)-(rank.get(b.id)??100));
  return defs;
 }
 return {...data,apply};
});
