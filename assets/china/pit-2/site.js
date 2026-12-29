// Shared across the museum, the photograph guide and the individual model views.
window.PitSite=(()=>{
  const base=new URL('.',document.currentScript.src);
  const files={"dig":["dig-1d3c1bc592848ade.bin","dig-bb75f80048733655.bin","dig-8c151ea002baa264.bin"],"photos-0":["photos-0-fef50dea866cddde.bin","photos-0-39ea30e483cc084c.bin"],"photos-1":["photos-1-6503b7f720f1f745.bin","photos-1-818a8866d52697da.bin"],"photos-2":["photos-2-34d170071db7deed.bin","photos-2-3b93699ded48e4a5.bin"],"photos-3":["photos-3-c4342e2d1489d4ee.bin"],"photos-4":["photos-4-3d3da8e535fd939e.bin"],"photos-5":["photos-5-ee512b8328c91c5a.bin","photos-5-7191a5fcfebb096c.bin"],"photos-6":["photos-6-d6a4d3f5cb803c7d.bin","photos-6-f51a5c9abe30755e.bin"],"photos-7":["photos-7-08e01b8ee9bf7a38.bin"],"photos-8":["photos-8-0bf1d3294089ee05.bin"],"photos-9":["photos-9-827571ef3abbd36b.bin","photos-9-2916b71451fa8fa3.bin"],"photos-10":["photos-10-e3d90fdfa963a7e7.bin"],"thumbs":["thumbs-546ec59d51b6e5d4.bin"],"ranks":["ranks-c1f48e1a258a87de.bin","ranks-cda94acbaf96e2ae.bin","ranks-7966e0506a1449ef.bin","ranks-95dded15557eeb81.bin","ranks-94a3cc7728a2625c.bin"],"panels":["panels-add4245a3cdf7bca.bin","panels-a06557ab85839a5d.bin"],"refs":["refs-881d3017b694c3dc.bin","refs-8e66d26c921deb76.bin"],"c24":["c24-fa0799e16587fe4c.bin"],"c25":["c25-134e91589fb1e4fd.bin"],"c26":["c26-3742cd468b0adfc0.bin"],"c27":["c27-d468c343017640da.bin"],"c28":["c28-c475fb9f8a082cbf.bin","c28-d682f36975123ddc.bin"],"c29":["c29-7a356e4ba834f581.bin"],"c30":["c30-3cdccdd032a0bb42.bin"],"c32":["c32-9f535f88bee16fb6.bin","c32-c8bd187fdaa8c072.bin"],"c33":["c33-658f685d827ae8fe.bin"],"c34":["c34-ab9e413e35942f5d.bin","c34-28a7e23a376b626e.bin"],"c35":["c35-1bd76c8a0da7fbdd.bin"],"c36":["c36-0d80b43e9f690ae9.bin"]};
  const cache=new Map();
  function data(key){
    if(!cache.has(key)){
      cache.set(key,(async()=>{
        const pieces=await Promise.all(files[key].map(async file=>{
          const r=await fetch(new URL(file,base));
          if(!r.ok)throw Error('Missing gallery file '+file+' ('+r.status+')');
          return r.arrayBuffer();
        }));
        const decoded=new Blob(pieces).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(decoded).json();
      })().catch(e=>{cache.delete(key);throw e}));
    }
    return cache.get(key);
  }
  const photo=async k=>(await data('photos-'+Math.floor(k/16)))[k%16];
  async function picture(img,k){
    img.dataset.source=String(k);
    const src=await photo(k);
    if(img.dataset.source===String(k))img.src=src;
  }
  function fail(e){
    console.error(e);
    const el=document.getElementById('loading')||document.getElementById('tip')||document.getElementById('status');
    if(el){el.hidden=false;el.textContent='Could not load the gallery. Refresh to try again.'}
  }
  async function walk(){
    const focus=/^#displays-(\d+)$/.exec(location.hash);
    if(focus&&files['c'+focus[1]])data('c'+focus[1]).catch(console.warn);
    const [army,images,dig,refs]=await Promise.all(['ranks','panels','dig','refs'].map(data));
    window.pitTwoRanks=army;
    window.pitDisplayPhotos=images;
    for(const p of Object.values(images))p.path=p.src;
    window.pitDigPhotos=dig;
    window.pitCaseAssets.references=refs;
  }
  return {data,walk,photo,picture,fail};
})();
