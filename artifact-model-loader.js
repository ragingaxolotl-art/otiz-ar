/* Large embedded GLBs can be published in byte-exact pieces. */
(function(root){'use strict';root.ArtifactModelLoader={async load(loader,url){
 if(!url.split('?')[0].endsWith('.parts.json'))return loader.loadAsync(url);
 const manifestUrl=new URL(url,document.baseURI),response=await fetch(manifestUrl);if(!response.ok)throw Error('Model manifest unavailable');const manifest=await response.json();
 const chunks=await Promise.all(manifest.parts.map(async part=>{const r=await fetch(new URL(part.file,manifestUrl));if(!r.ok)throw Error('Model part unavailable: '+part.file);const bytes=await r.arrayBuffer();if(bytes.byteLength!==part.bytes)throw Error('Incomplete model part: '+part.file);return bytes;}));
 const bytes=new Uint8Array(manifest.bytes);let offset=0;for(const chunk of chunks){bytes.set(new Uint8Array(chunk),offset);offset+=chunk.byteLength;}if(offset!==manifest.bytes)throw Error('Incomplete model');
 return new Promise((resolve,reject)=>loader.parse(bytes.buffer,'',resolve,reject));
}};})(window);
