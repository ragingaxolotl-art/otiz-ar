/* Use the Mac assets for the clearing, with the same deferred transfers as
   the room loader. The opening rig is published in byte-exact parts. */
(function(root){
 'use strict';
 root.TombMacExterior={
  clearingFiles(defs,clearingFile){
   const coffins=defs.find(def=>def.id==='nested-coffins-ai');
   return {
    coffins:clearingFile(coffins.src),
    actor:clearingFile(root.TombCollection.explorerUrl)
   };
  }
 };
})(window);
