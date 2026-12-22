import { runSummary, checklistLines, traceLines, traceData } from './tomb-incidents.mjs?v=editions-1';
// Everything is generated locally. Each PDF page pairs one screenshot with its note.
import { reading, graphicsLine, overview, diagnostics, issueSummary, noteDigest } from './tomb-metrics.mjs?v=2';
const recipient = 'guardh@danbury.k12.ct.us';
const maxPart = 10 * 1024 * 1024;

function wrap(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.trim().split(/\n/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      if (line && ctx.measureText(line + ' ' + word).width > width) {
        lines.push(line);
        line = '';
      }
      if (line) line += ' ';
      for (const letter of word) {
        if (ctx.measureText(line + letter).width > width) {
          lines.push(line);
          line = '';
        }
        line += letter;
      }
    }
    lines.push(line);
  }
  return lines;
}

function reviewLabel(shot){
  return [shot.auto?.failed?'Automated check failed':'',shot.flagged?'Flagged for follow-up':
    shot.approvedTogether?'Approved in bulk':shot.reviewed?'Reviewed':'Awaiting review'].filter(Boolean).join(' · ');
}
async function makePage(shot, index, total, date) {
  const image = await createImageBitmap(shot.blob);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = '25px sans-serif';
  ctx.font = font;
  const lines = wrap(ctx, shot.note.replace(/\n{3,}/g, '\n\n') || 'No note added.', 1420);
  const scale = Math.min(1440/image.width, 950/image.height);
  const h = Math.round(image.height * scale), w = Math.round(image.width * scale);
  canvas.width = 1520;
  const extra=shot.auto?76:38;
  canvas.height = 344 + h + lines.length * 34 + extra;
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#0c3039';
  ctx.fillRect(0,0,canvas.width,120);
  ctx.fillStyle = '#ffd18a';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('TUTANKHAMUN’S TOMB   /   CHROMEBOOK PLAYTEST',40,40);
  ctx.textAlign = 'right';
  ctx.fillText(date,1480,40);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Screenshot ' + (index+1) + ' of ' + total,1480,91);
  ctx.textAlign = 'left';
  ctx.font = '34px Georgia, serif';
  ctx.fillText(shot.time + '   /   ' + (shot.auto?'Step '+shot.auto.step+' · '+shot.auto.title:shot.place + (shot.trigger && shot.trigger!=='Screenshot'?' · '+shot.trigger:'')),40,91,1160);
  ctx.drawImage(image,(canvas.width - w)/2,140,w,h);
  image.close();
  ctx.fillStyle = '#1e4a52';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(reading(shot.metrics),40,h+182,1430);
  ctx.font = '23px sans-serif';
  ctx.fillText(graphicsLine(shot.metrics),40,h+217,1430);
  ctx.fillText(shot.details || '',40,h+251,1435);
  ctx.fillStyle=shot.flagged||shot.auto?.failed?'#993524':'#0c3039';
  ctx.font='bold 22px sans-serif';
  ctx.fillText((shot.auto?shot.place+' · ':'')+reviewLabel(shot),40,h+291,1430);
  if(shot.auto){
    ctx.fillStyle='#1e4a52';
    ctx.font='23px sans-serif';
    ctx.fillText(shot.auto.prompt,40,h+325,1430);
  }
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('PLAYTEST NOTES',40,h+297+extra);
  ctx.fillStyle = '#172327';
  ctx.font = font;
  lines.forEach((line,i) => ctx.fillText(line,40,h+336+extra+i*34));
  return encodePage(canvas);
}

async function performancePage(summary, date, duration) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const rows = summary.areas;
  canvas.width = 1520;
  canvas.height = 675 + rows.length * 55;
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#0c3039';
  ctx.fillRect(0,0,canvas.width,135);
  ctx.fillStyle = '#ffd18a';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('TUTANKHAMUN’S TOMB   /   CHROMEBOOK PLAYTEST',40,42);
  ctx.fillStyle = 'white';
  ctx.font = '42px Georgia, serif';
  ctx.fillText('Game performance',40,100);
  ctx.font = '24px sans-serif';
  ctx.fillText(date+'   /   '+duration+' elapsed',980,98,490);
  ctx.fillStyle = '#123c45';
  ctx.font = 'bold 31px sans-serif';
  overview(summary).forEach((line,i) => {
    ctx.fillText(line,40,196+i*45,1435);
    ctx.font = '26px sans-serif';
  });
  const cells = [52,440,585,720,895,1070,1220,1355];
  function tableRow(y,values,heading) {
    ctx.fillStyle = heading ? '#164850' : '#e6efe9';
    ctx.fillRect(40,y,1440,51);
    ctx.fillStyle = heading ? 'white' : '#123c45';
    ctx.font = (heading?'bold ':'')+'23px sans-serif';
    values.forEach((value,i) => ctx.fillText(value,cells[i],y+34,(cells[i+1]||1480)-cells[i]-12));
  }
  tableRow(380,['Area or activity','Seconds','Avg FPS','Over 50 ms','Over 100 ms','P95 ms','Max ms','Draws'],true);
  let y = 435;
  for (const r of rows) {
    tableRow(y,[r.name,r.seconds,r.fps,r.slow,r.stalls,r.p95,r.worst,r.draws]);
    y+=55;
  }
  ctx.fillStyle = '#123c45';
  ctx.font = '24px sans-serif';
  ctx.fillText('Peak workload   /   '+summary.triangles.toLocaleString()+' triangles · '+summary.draws+' draw calls · '+summary.textures+' textures · '+summary.geometries+' geometries',40,y+49,1435);
  ctx.fillText('FPS counts completed 3D renders. Screenshot notes, hidden tabs, book pages and room loads are excluded.',40,y+94,1435);
  ctx.fillText('P95 is the frame gap that 95% of measured gaps stayed at or below. Draws shows peak draw calls per frame.',40,y+135,1435);
  ctx.fillText('Each screenshot shows up to five seconds of recent play. Sharing a tab can affect performance.',40,y+176,1435);
  return encodePage(canvas);
}

async function textPages(title, items) {
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  const pages=[];
  canvas.width=1520;
  ctx.font='26px sans-serif';
  const lines=items.flatMap(item=>wrap(ctx,item,1410));
  while (lines.length) {
    const part=lines.splice(0,31);
    canvas.height=Math.max(590,182+42*part.length);
    ctx.fillStyle='#fffaf0';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0c3039';
    ctx.fillRect(0,0,canvas.width,104);
    ctx.fillStyle='#ffd18a';
    ctx.font='40px Georgia,serif';
    ctx.fillText(title+(pages.length?'   /   continued':''),44,66);
    ctx.font='26px sans-serif';
    ctx.fillStyle='#123c45';
    part.forEach((line,i)=>ctx.fillText(line,44,157+42*i));
    pages.push(await encodePage(canvas));
  }
  return pages;
}

async function encodePage(canvas) {
  const jpeg = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',.9));
  if (!jpeg) throw Error('Could not render the report');
  return {jpeg,width:canvas.width,height:canvas.height};
}

// PDF 1.4, one JPEG image per page. All non-image data is ASCII so byte offsets
// are exact, including the cross-reference table at the end of the file.
function makePdf(pages) {
  const chunks = [], offsets = [0];
  let size = 0;
  function add(...parts) {
    for (const part of parts) {
      chunks.push(part);
      size += typeof part === 'string' ? part.length : part.size;
    }
  }
  function object(...parts) {
    const id = offsets.length;
    offsets.push(size);
    add(id + ' 0 obj\n', ...parts, '\nendobj\n');
  }
  add('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  const kids = pages.map((_,i) => (3 + i*3) + ' 0 R').join(' ');
  object('<< /Type /Pages /Count ' + pages.length + ' /Kids [' + kids + '] >>');
  for (const {width,height,jpeg} of pages) {
    const id = offsets.length, w = width / 2, h = height / 2;
    object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h +
      '] /Resources << /XObject << /Shot ' + (id+1) + ' 0 R >> >> /Contents ' + (id+2) + ' 0 R >>');
    object('<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.size + ' >>\nstream\n',jpeg,'\nendstream');
    const draw = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /Shot Do Q\n';
    object('<< /Length ' + draw.length + ' >>\nstream\n' + draw + 'endstream');
  }
  const start = size;
  add('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) add(String(offset).padStart(10,'0') + ' 00000 n \n');
  add('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}

async function base64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer()), lines = [];
  for (let i=0; i<bytes.length; i+=57) {
    lines.push(btoa(String.fromCharCode(...bytes.subarray(i,i+57))));
  }
  return lines.join('\r\n');
}

async function draft(subject, body, pdf, name, data) {
  const boundary = crypto.randomUUID();
  return new Blob([[
    'X-Unsent: 1','To: ' + recipient,'Subject: ' + subject,'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="' + boundary + '"','',
    '--' + boundary,'Content-Type: text/plain; charset=utf-8','Content-Transfer-Encoding: base64','',
    await base64(new Blob([body])),'--' + boundary,'Content-Type: application/pdf',
    'Content-Disposition: attachment; filename="' + name + '.pdf"','Content-Transfer-Encoding: base64','',
    await base64(pdf),
    ...(data?['--' + boundary,'Content-Type: application/json',
      'Content-Disposition: attachment; filename="' + name + '-events.json"','Content-Transfer-Encoding: base64','',
      await base64(data)]:[]),'--' + boundary + '--',''
  ].join('\r\n')],{type:'message/rfc822'});
}

export async function makeReports(shots, started, duration, metrics) {
  const date = new Date(started), stamp = date.toISOString().slice(0,19).replace(/:/g,'-');
  const edition=metrics?.edition==='Non-Ranger'?'Non-Ranger':metrics?.edition==='Ranger'?'Ranger':'';
  const prefix=edition?edition+' · ':'';
  const cover = metrics ? await performancePage(metrics,prefix+date.toLocaleString(),duration) : null;
  const flags = metrics ? issueSummary(metrics) : '';
  const technical = metrics ? diagnostics(metrics) : [];
  const technicalPages = metrics ? await textPages('Technical checks',[flags,'',...technical]) : [];
  const timeline=traceLines(metrics,shots);
  const tasks=checklistLines(metrics?.checklist);
  const automatic=metrics?.mode==='self-test';
  const reviewed=shots.filter(shot=>shot.reviewed).length;
  const followup=automatic?shots.flatMap((s,i)=>s.flagged||s.auto?.failed?['#'+(i+1)+'  '+s.auto.title+' · '+reviewLabel(s)]:[]):[];
  const reviewCount=reviewed+' of '+shots.length+' screenshots reviewed'+(automatic?' · '+followup.length+' for follow-up':'');
  if(automatic)tasks.unshift('Self-test · '+reviewCount,'Screenshot approval leaves game scores and failed checks unchanged.',...followup,'');
  else if(shots.length)tasks.unshift(reviewCount,'');
  const timelinePages=await textPages('Freezes and loading',traceLines(metrics,shots,6));
  const taskPages=await textPages('Playtest checklist',tasks);
  const data=metrics?.incidents?new Blob([JSON.stringify(traceData(metrics,shots,started),null,2)],{type:'application/json'}):null;
  const overhead=[cover,...timelinePages,...taskPages,...technicalPages].reduce((n,p)=>n+(p?.jpeg.size||0),data?.size||0);
  const parts = [[]];
  let bytes = 0;
  for (const [i,shot] of shots.entries()) {
    const page = await makePage(shot,i,shots.length,date.toLocaleString());
    if (bytes && overhead + bytes + page.jpeg.size > maxPart) {
      parts.push([]);
      bytes = 0;
    }
    parts.at(-1).push(page);
    bytes += page.jpeg.size;
  }
  const reports = [];
  let first = 0;
  for (const [i,pages] of parts.entries()) {
    const part = parts.length > 1 ? 'Part ' + (i+1) + ' of ' + parts.length : '';
    const name = 'tomb-playtest-' + (edition?edition.toLowerCase()+'-':'') + stamp + (part ? '-' + (i+1) : '');
    const subject = ((automatic?'Chromebook tomb self-test - ':'Chromebook tomb playtest - ') + (edition?edition+' - ':'') + stamp.slice(0,10) + ' ' + part).trim();
    const selected=shots.slice(first,first+pages.length);
    const digest=noteDigest(selected,first);
    const notePages=await textPages('Corrections and observations',digest);
    const summary = [prefix+'Tutankhamun’s tomb · Chromebook playtest',date.toLocaleString() + ' · ' + duration + ' elapsed',
      ...overview(metrics),flags,runSummary(metrics),...(automatic?['Self-test · '+reviewCount]:shots.length?[reviewCount]:[]),
      !shots.length ? 'No screenshots saved' : 'Screenshots ' + (first+1) + '–' + (first+pages.length) + ' of ' + shots.length,
      'See ' + name + '.pdf for the playtest report.'].join('\r\n');
    const notes = selected.map((s,j) =>
      (first+j+1) + '. ' + s.time + ' · ' + s.place + '\r\n' + [...(s.auto?['Step '+s.auto.step+' · '+s.auto.title+' · '+reviewLabel(s),s.auto.prompt]:[reviewLabel(s)]),reading(s.metrics),graphicsLine(s.metrics),s.details].filter(Boolean).join('\r\n') + '\r\n' + (s.note || 'No note added.')).join('\r\n\r\n');
    const pdf = makePdf([...(cover?[cover]:[]),...notePages,...timelinePages,...taskPages,...technicalPages,...pages]);
    const sections = [summary, digest.length?'Corrections and observations':'', ...digest,
      timeline.length?'Freezes and loading':'',...timeline,tasks.length?'Playtest checklist':'',...tasks,
      technical.length?'Technical checks':'',...technical,notes?'Screenshot notes':'',notes];
    const body=sections.filter(Boolean).join('\r\n');
    const text=new Blob([body],{type:'text/plain;charset=utf-8'});
    const eml = await draft(subject, body,pdf,name,data);
    // Compose URLs have a practical length limit. Include only the excerpts
    // that fit, flag omissions, and keep all notes in the downloadable files.
    const compose = body => 'https://mail.google.com/mail/?' +
      new URLSearchParams({view:'cm',fs:'1',to:recipient,su:subject,body});
    let brief=summary;
    if (digest.length) {
      brief+='\r\n\r\nCorrections and observations';
      for (const [j,line] of digest.entries()) {
        if (compose(brief+'\r\n'+line).length>1850) {
          brief+='\r\n'+(digest.length-j)+' more in the report.';
          break;
        }
        brief+='\r\n'+line;
      }
    }
    reports.push({pdf,eml,text,name,part,gmail:compose(brief)});
    first += pages.length;
  }
  return reports;
}
