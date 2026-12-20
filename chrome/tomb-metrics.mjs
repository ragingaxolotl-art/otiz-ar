// Use game render timestamps, independent of screen refresh and capture rate.
const round = value => Math.round(value * 10) / 10;
const series = () => ({gaps:[], ms:0, slow:0, stalls:0, worst:0, draws:0, triangles:0, textures:0, geometries:0});

function record(row, ms, info) {
  row.gaps.push(ms);
  row.ms += ms;
  if (ms > 50) row.slow++;
  if (ms > 100) row.stalls++;
  row.worst = Math.max(row.worst, ms);
  row.draws = Math.max(row.draws, info.render.calls);
  row.triangles = Math.max(row.triangles, info.render.triangles);
  row.textures = Math.max(row.textures, info.memory.textures);
  row.geometries = Math.max(row.geometries, info.memory.geometries);
}

function summarize({gaps, ...row}) {
  const sorted = [...gaps].sort((a,b) => a-b);
  return {...row, seconds:round(row.ms / 1000), fps:row.ms ? round(1000*gaps.length/row.ms) : null,
    p95:round(sorted[Math.ceil(sorted.length*.95)-1] || 0), worst:round(row.worst)};
}

export class Meter {
  total = series();
  areas = new Map();
  recent = [];
  last = null;
  losses = 0;
  settings = new Set();
  startup = null;
  loads = [];
  events = [];
  omitted = 0;
  errors = 0;
  sizes = new Set();
  worstGaps = [];
  event(at,place,kind,error=false) {
    if (error) this.errors++;
    const known = this.events.find(x=>x.place===place && x.kind===kind);
    if (known) { known.count++; return known; }
    if (this.events.length>=100) { this.omitted++; return null; }
    const item={at,place,kind,count:1};
    this.events.push(item);
    return item;
  }
  pause() {
    this.last = null;
    this.recent.length = 0;
  }
  frame(time, area, canvas, info, graphics, elapsed=0) {
    const cap = Number.isFinite(graphics.maxFPS) ? graphics.maxFPS+' FPS cap' : 'no game cap';
    const setting = graphics.id+' graphics · '+cap;
    this.settings.add(setting);
    const size = canvas.width+'×'+canvas.height;
    this.sizes.add(size);
    const last = this.last;
    this.last = {time, area, size, setting};
    if (!last || time <= last.time) return;
    const ms = time-last.time;
    if (ms>100 && (this.worstGaps.length<8 || ms>this.worstGaps.at(-1).ms)) {
      const at = [Math.floor(elapsed/60000),Math.floor(elapsed/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
      this.worstGaps.push({area,at,ms:round(ms)});
      this.worstGaps.sort((a,b)=>b.ms-a.ms);
      this.worstGaps.length=Math.min(this.worstGaps.length,8);
    }
    record(this.total,ms,info);
    if (!this.areas.has(area)) this.areas.set(area,series());
    record(this.areas.get(area),ms,info);
    if (area !== last.area || setting !== last.setting || size !== last.size) this.recent.length = 0;
    this.recent.push({time,ms,render:{calls:info.render.calls,triangles:info.render.triangles},
      memory:{textures:info.memory.textures,geometries:info.memory.geometries}});
    while (this.recent[0].time < time-5000) this.recent.shift();
  }
  snapshot() {
    if (!this.recent.length) return null;
    const row = series();
    for (const frame of this.recent) record(row,frame.ms,frame);
    return {...this.last,...summarize(row)};
  }
  report() {
    return {...summarize(this.total), settings:[...this.settings], losses:this.losses,
      events:this.events, errors:this.errors, omitted:this.omitted, sizes:[...this.sizes].slice(0,15), worstGaps:this.worstGaps,
      startup:this.startup, loads:this.loads, areas:[...this.areas].map(([name,row])=>({name,...summarize(row)}))};
  }
}

export function reading(s) {
  if (!s) return 'No active 3D sample at this point';
  return s.fps+' FPS over '+(s.seconds || '<0.1')+' s · '+s.slow+' gaps over 50 ms · '+s.stalls+
    ' over 100 ms · longest '+s.worst+' ms';
}
export function graphicsLine(s) {
  return s ? s.size+' · '+s.setting+' · peak '+s.draws+' draw calls · '+s.triangles.toLocaleString()+' triangles' : '';
}
export function overview(s) {
  if (!s) return [];
  return [
    s.fps === null ? 'No active 3D frames measured' : s.fps+' FPS average · '+s.seconds+' s measured · '+s.slow+' gaps over 50 ms · '+s.stalls+' over 100 ms',
    '95th percentile '+s.p95+' ms · longest gap '+s.worst+' ms · '+s.losses+' graphics interruptions',
    'Startup '+(s.startup===null?'unavailable':s.startup+' s')+' · '+s.loads.length+' room load'+(s.loads.length===1?'':'s')+
      (s.loads.length?' · slowest '+Math.max(...s.loads.map(load=>load.seconds))+' s':''),
    s.settings.join(' / ')
  ].filter(Boolean);
}

// Short local excerpts, grouped by repeated wording. Never send notes to a
// summarization service, and keep the originals on the screenshot pages.
export function noteDigest(shots, first = 0) {
  const groups = new Map();
  for (const [i,shot] of shots.entries()) {
    const text = shot.note.trim().replace(/\s+/g,' ');
    if (!text) continue;
    const key = text.toLowerCase();
    if (!groups.has(key)) groups.set(key,{text,ids:[]});
    groups.get(key).ids.push(first+i+1);
  }
  return [...groups.values()].map(({text,ids}) => {
    const excerpt = text.length > 150 ? text.slice(0,147).replace(/\s+\S*$/,'')+'…' : text;
    return '#'+ids.join(', #')+'  '+excerpt;
  });
}

export function diagnostics(m) {
  const items = [
    m.device,
    m.version,
    m.heap ? 'Peak JS heap estimate '+m.heap+' MB (browser estimate, not total memory)' : 'JS heap estimate unavailable',
    m.tasks==null?'Long task timing unavailable':m.tasks+' main-thread tasks over 50 ms · longest '+m.taskMs+' ms',
    m.input==null?'Input timing unavailable':m.input===0?'No measurable input delay reported for events lasting 40 ms or more':'Longest reported input delay '+m.input+' ms (events lasting 40 ms or more)',
    m.slowest ? 'Slowest asset timing '+m.slowest : '',
    m.sizes.length ? 'Render sizes  '+m.sizes.join(', ') : '',
    ...m.loads.map(x=>x.name+'  '+x.seconds+' s'),
    ...m.worstGaps.map(x=>x.at+'  '+x.area+' · '+x.ms+' ms between frames'),
    ...m.events.map(x=>x.at+'  '+x.place+' · '+x.kind+(x.count>1?' (×'+x.count+')':'')),
    m.omitted ? m.omitted+' additional events beyond the detail limit' : ''
  ];
  return items.filter(Boolean);
}

export function issueSummary(m) {
  const lines = [];
  if (m.startup===null) lines.push('startup not confirmed');
  if (m.errors) lines.push(m.errors+(m.errors===1?' error or resource failure':' errors or resource failures'));
  if (m.losses) lines.push(m.losses+' graphics interruptions');
  if (m.stalls) lines.push(m.stalls+(m.stalls===1?' frame gap':' frame gaps')+' over 100 ms');
  if (m.input>=100) lines.push('input delay up to '+m.input+' ms');
  if (m.taskMs>=200) lines.push('main thread busy for '+m.taskMs+' ms');
  if (m.loads.some(x=>x.seconds>=5)) lines.push('room loads of 5 s or longer');
  if (m.startup>=5) lines.push('startup took '+m.startup+' s');
  if (m.areas.some(r=>r.ms>=2000 && r.fps<28)) lines.push('below 28 FPS in '+m.areas.filter(r=>r.ms>=2000 && r.fps<28).map(r=>r.name).join(', '));
  return lines.length ? 'Check '+lines.join(' · ') : 'No automatic flags in the available samples';
}
