const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
test('the published Anubis pieces reconstruct the exact uploaded GLB',async()=>{
 const window={},root=path.resolve(__dirname,'..'),base='https://preview.example/';
 const fetch=async url=>{const bytes=fs.readFileSync(path.join(root,new URL(url).pathname));return{ok:true,json:async()=>JSON.parse(bytes),arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};};
 vm.runInNewContext(fs.readFileSync(path.join(root,'artifact-model-loader.js'),'utf8'),{window,document:{baseURI:base},fetch,URL,Uint8Array});
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/egypt/models/anubis-user/model.parts.json')));let parsed=false;
 const result=await window.ArtifactModelLoader.load({parse(bytes,base,resolve){parsed=true;assert.equal(new DataView(bytes).getUint32(0,true),0x46546c67);resolve(crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex'));}},'assets/egypt/models/anubis-user/model.parts.json');assert(parsed);assert.equal(result,manifest.sha256);
});
test('ordinary models retain the existing loader path',async()=>{
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../artifact-model-loader.js'),'utf8'),{window});const asset={scene:'original'};assert.equal(await window.ArtifactModelLoader.load({loadAsync:url=>{assert.equal(url,'model.glb?v=1');return asset;}},'model.glb?v=1'),asset);
});
