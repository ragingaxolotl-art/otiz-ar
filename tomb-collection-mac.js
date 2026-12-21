/* Both editions share the opening sequence. Mac uses the full Adventurer rig. */
(function(root){
 'use strict';
 const commonJS=typeof module==='object'&&module.exports;
 const shared=commonJS?require('./tomb-collection.js'):root.TombCollection;
 const explorerUrl='assets/characters/adventurer-opening/model.parts.json';
 const api={...shared,explorerUrl,create(options){
  if(options.loadExplorer)return shared.create(options);
  const {loader}=options;
  const loadExplorer=()=>root.ArtifactModelLoader
   ?root.ArtifactModelLoader.load(loader,explorerUrl)
   :loader.loadAsync('outputs/adventurer-hands-remade/adventurer-hands-rigged.glb?v=face-20261129');
  return shared.create({...options,loadExplorer});
 }};
 if(commonJS)module.exports=api;
 else root.TombCollection=api;
})(typeof window==='object'?window:globalThis);
