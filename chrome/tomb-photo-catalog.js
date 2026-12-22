// Numbers are Harry Burton photograph IDs (not Carter object numbers).
// "room" gives excavation context without claiming a precise findspot.
// "compare" marks other examples when the teaching model's identity is uncertain.
(function(root){
 'use strict';
 const base=new URL('../assets/egypt/find-photos/',document.currentScript.src);
 const commons={
  guardians: ["Harry Burton","Public domain","Tutankhamun_tomb_photographs_4_280.jpg"],
  outer: ["Ovedc","CC BY-SA 4.0","By_ovedc_-_Egyptian_Museum_(Cairo)_-_189.jpg"],
  bed: ["Ovedc","CC BY-SA 4.0","By_ovedc_-_Egyptian_Museum_(Cairo)_-_233.jpg"],
  doorway: ["Harry Burton","Public domain","Tutankhamun_tomb_photographs_2_007.jpg"],
  couches: ["Harry Burton","Public domain","Tutankhamun_tomb_photographs_2_009.jpg"],
  canopy: ["Richard Mortel","CC BY 2.0","Canopic_shrine_of_Tutankhamun,_1333-1323_BCE;_Egyptian_Museum,_Cairo_(2).jpg"],
  heads: ["Panegyrics of Granovetter from Toronto, Ontario, Canada","CC BY-SA 2.0","26334_exquisitely_modelled_canopic_jars_in_pink_calcite_(51456606320).jpg"],
  chest: ["Ovedc","CC BY-SA 4.0","By_ovedc_-_Egyptian_Museum_(Cairo)_-_223.jpg"],
  jackal: ["Hotepibre","CC BY-SA 2.5","Anubi.jpg"],
  treasury: ["Harry Burton","Public domain","Anubis-shrine_(cropped).jpg"],
  figures: ["Ovedc","CC BY-SA 4.0","By_ovedc_-_Egyptian_Museum_(Cairo)_-_248.jpg"],
  scarab: ["Jon Bodsworth","Free use","Hidden_treasures_19.jpg"],
  diadem: ["Paul Appleyard","CC BY-SA 2.0","Gold_Diadem_or_Crown_of_Tutankhamun.jpg"],
  excavation: ["Wide World","Public domain","Howard_Carter_opening_mummy_of_King_Tut_cph.3b08637.jpg"],
  shield: ["Siren-Com","CC BY-SA 4.0","Bouclier_Tout%C3%A2nkamon.jpg"],
  regalia: ["Bill Abbott","CC BY-SA 2.0","King_Tutankhamun%27s_tomb_goods_flail_and_crook_DSC_0971_(45709470971).jpg"],
  lions: ["Bill Abbott","CC BY-SA 2.0","King_Tutankhamun%27s_tomb_goods_shield_with_image_of_the_King_threatening_lions_DSC_0944_(30769015407).jpg"],
  trumpet: ["Suaudeau","CC BY-SA 4.0","Trompette_d%27argent_et_sa_sourdine_en_bois_du_tombeau_de_Tout%C3%A2nkhamon_2.jpg"],
  bell: ["Suaudeau","CC BY-SA 4.0","Trompette_d%27argent_et_sa_sourdine_en_bois_du_tombeau_de_Tout%C3%A2nkhamon.jpg"],
 };
 const museum={
  gem0: ["https://cdn.gem.eg/media/5424/golden-mask.jpeg?rnd=134056037130000000&ver=2025.10.27.02", "https://gem.eg/en/collection/artefacts/the-golden-burial-mask-of-tutankhamun"],
  gem2: ["https://cdn.gem.eg/media/4641/gem4573-golden-throne.jpeg?rnd=134050849760000000&ver=2025.10.27.02", "https://gem.eg/en/collection/artefacts/golden-throne"],
  gem8: ["https://cdn.gem.eg/media/4740/lions-headrest.jpeg?anchor=center&mode=crop&width=830&height=576&rnd=134049961450000000&ver=2025.10.27.02", "https://gem.eg/en/collection/artefacts/lions-headrest"],
  gem9: ["https://cdn.gem.eg/media/4731/outer-coffin.jpeg?anchor=center&mode=crop&width=830&height=576&rnd=134049938390000000&ver=2025.10.27.02", "https://gem.eg/en/collection/artefacts/outer-coffin"],
 };
 function photo(key){
  if(commons[key]){
   const [author,license,file]=commons[key];
   const url='https://commons.wikimedia.org/wiki/File:'+file;
   const historic=license==='Public domain';
   return {src:new URL(key+'.webp',base).href,url,credit:author+' · Wikimedia Commons',license,
    label:historic?'Excavation photo':'Museum photo'};
  }
  if(museum[key]){
   const [src,url]=museum[key];
   return {src,url,credit:'Grand Egyptian Museum',label:'Museum photo'};
  }
  const src='https://www.griffith.ox.ac.uk/gri/carter/burton/p'+key+'.jpg';
  return {src,url:src,credit:'Harry Burton '+key+' · © Griffith Institute, University of Oxford',label:'Archive photo'};
 }
 const catalog={};
 function add(ids,views){
  const pictures=views.split(' ').map(view=>{
   const [key,type]=view.split('/');
   const image=photo(key);
   if(type==='room')image.label='Room view';
   if(type==='tomb')image.label='In the tomb';
   if(type==='compare')image.label='For comparison';
   return image;
  });
  for(const id of ids.split(' '))catalog[id]=pictures;
 }

 // Antechamber and entrance
 add('guardian-statue-ai','doorway/tomb 0493/tomb guardians/tomb 0491/tomb');
 add('guardian-khat-ai','guardians/tomb 0652 0654 doorway/tomb');
 add('painted-chest','0078 doorway/tomb 0080 0085');
 add('sandals-decorated-user','0268/compare 0267/compare 0085 doorway/room');
 add('sandals-beaded-user','0272/compare 1102/compare 0030/room doorway/room');
 add('sandals-strapped-user','0270/compare 1102/compare 1478/compare doorway/room');
 add('carter-50-chest-user','0108 couches/tomb 0109 0110');
 add('ankhesenamun-chest','1167/compare 1091/compare 1168/compare doorway/room');
 add('throne','gem2 0032/tomb 0154 0157');
 add('funerary-bed','bed/compare couches/room 0512/compare 0166/compare');
 add('funerary-bed-ai','0011/tomb 0514 0513 0019/tomb');
 add('mannequin','0325 0043/tomb 0326 0036/tomb');
 add('lotus-head','0479a 0480 1879');
 add('chariot-ai chariot-basket','0035/tomb 0517/compare 0520/compare 0012/tomb');
 add('chariot-left-wheel chariot-right-wheel','0558/compare 0041/tomb 0037/tomb 0012/tomb');

 // Burial chamber
 add('burial-shrine-207-ai','outer 0602/tomb 0591/tomb 0605/tomb');
 add('burial-shrine-237-ai','0625/tomb 0626/tomb 0628/tomb 0591/room');
 add('burial-shrine-238-ai','0632/tomb 0642/tomb 0633a 0633b');
 add('burial-shrine-239-ai','0638/tomb 0640/tomb 0641/tomb 1723');
 add('stone-sarcophagus','0645/tomb 0647/tomb 0644/tomb 0706/tomb');
 add('outer-coffin-ai','gem9 0705/tomb 0707/tomb 0709');
 add('middle-coffin-ai','0718/tomb 0717/tomb 0724/tomb 0726/tomb');
 add('inner-coffin-ai','0731/tomb 0770/tomb 0743 1855');
 add('mask','gem0 0744/tomb 0754 0759');
 add('crook-staff-ai','regalia/compare 0744/tomb 0707/compare 0658/compare');
 add('diadem-ai','diadem 0825 0827 excavation/room');
 add('dagger','0869 0870 1610 excavation/room');
 add('sandals-ai','1478 1556 excavation/room');
 add('silver-trumpet silver-trumpet-core','trumpet 0700 bell 0591/room');
 add('lotus-ai','0667 0591/tomb 0669 0670');
 add('fan-ai','0698 0598/tomb 0598a/tomb 0699');

 // Treasury
 add('cow-head-264-user','1084 1083/tomb 1878 1175/tomb');
 add('anubis-replica','jackal treasury/tomb 1111 1117');
 add('canopic','canopy treasury/tomb 1144 1145');
 add('canopic-wood','1149 1152/tomb 1153/tomb canopy/compare');
 add('canopic-chest','chest 1155 1158/tomb 1159');
 add('canopic-heads','heads 1157 1159 chest');
 add('scarab-bracelet','1185/compare 1182/compare 1890/compare treasury/room');
 add('scarab-ring-ai','0860/compare 0861/compare 0862/compare excavation/room');
 add('scarab-pectoral pectoral-ai','scarab/compare 1131/compare 1136/compare treasury/room');
 add('model-boat-ai','1075/compare 1172/tomb 1077/compare 1097/tomb');
 add('model-boat-2-ai','1070/compare 1097/tomb 1078/compare 1172/tomb');
 add('shabti-nemes-ai shabti-khepresh-ai','figures/compare 0300/compare 1046/compare treasury/room');
 add('shawabti-nedjem shawabti-ramose shawabti-psamtik shawabti-horudja shawabti-nesi-qa-shu',
     'figures/compare 1212/compare 0298/compare treasury/room');

 // Annexe
 add('senet','1248 1229/room 1251 1249');
 add('throwing-sticks-ai','1193/compare 1225/room 1195/compare 1488/compare');
 add('shield-ai','lions/compare 1226/room 1513/compare shield/compare');
 add('shield-2-ai','shield/compare 1225/room lions/compare 1513/compare');
 add('headrest-cabinet','1307 1587 1672/room 1702');
 add('headrest-ai','gem8 1236 1237 1587');
 add('headrest-blue','1565 0200a 1587 1672/room');
 add('headrest-azure','1092a 1535 1728 1587');
 add('headrest-folding','1239 1703 1704 1587');
 // If the school's filter blocks the archive, use credited local context
 // photographs. Never label a room view as the individual artifact.
 root.TombPhotoContext=id=>{
  if(/^(model-boat|shawabti|shabti|canopic|cow-head|scarab|pectoral|anubis)/.test(id))
   return {...photo('treasury'),label:'Room view'};
  if(/^(chariot|funerary-bed|throne|mannequin|lotus-head|painted-chest|guardian)/.test(id))
   return {...photo('couches'),label:'Room view'};
  return {...photo('excavation'),label:'Excavation context'};
 };
 root.TombPhotoCatalog=catalog;
})(window);
