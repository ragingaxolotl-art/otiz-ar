/* Representative footwear inside Carter 21, guided by his contents card. */
(function(root){'use strict';
 const items=[
  ['sandals-decorated-user','Decorated sandals with captive motifs','ancient'],
  ['sandals-beaded-user','Beaded sandals · comparison','beaded'],
  ['sandals-strapped-user','Gold-coloured strapped sandals · artistic comparison','golden']
 ].map(([id,name,label])=>({id,name,carterNumber:'21',room:'antechamber',file:'assets/egypt/models/sandals-'+label+'-user/model.parts.json',credit:'Teacher-supplied Meshy AI',url:'assets/egypt/models/sandals-'+label+'-user/source.json',license:'User-provided model record',artworkCredit:'Model-rendered pixel thumbnail',note:'Antechamber · representative footwear inside the painted chest, Carter 21. Carter recorded several sandals among garments, a gilded headrest, a glove, necklaces and small beadwork objects. This generated pair illustrates footwear; its exact ancient identity and its position within the box are unverified. The gold-coloured ankle-strapped model is an artistic comparison, distinct from the thin gold funerary sandals found on the mummy’s feet.'}));
 root.PaintedChestContents={items};
})(window);
