import fs from 'node:fs/promises';
import {SENET_LAYOUTS,boardSVG} from '../senet-layouts.mjs';
for(const l of SENET_LAYOUTS)await fs.writeFile(new URL('../assets/egypt/senet-layouts/'+l.id+'.svg',import.meta.url),boardSVG(l,{surface:false}));
await fs.writeFile(new URL('../assets/egypt/senet-layouts/layouts.json',import.meta.url),JSON.stringify(SENET_LAYOUTS,null,2)+'\n');
