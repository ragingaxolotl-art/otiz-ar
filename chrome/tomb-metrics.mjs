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
  pause() {
    this.last = null;
    this.recent.length = 0;
  }
  frame(time, area, canvas, info, graphics) {
    const cap = Number.isFinite(graphics.maxFPS) ? graphics.maxFPS+' FPS cap' : 'no game cap';
    const setting = graphics.id+' graphics · '+cap;
    this.settings.add(setting);
    const size = canvas.width+'×'+canvas.height;
    const last = this.last;
    this.last = {time, area, size, setting};
    if (!last || time <= last.time) return;
    const ms = time-last.time;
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
    'Startup '+(s.startup===null?'unavailable':s.startup+' s')+' · '+s.loads.length+' room loads'+
      (s.loads.length?' · slowest '+Math.max(...s.loads.map(load=>load.seconds))+' s':''),
    s.settings.join(' / ')
  ].filter(Boolean);
}
