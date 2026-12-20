// Everything is generated locally. Each PDF page pairs one screenshot with its note.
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
  canvas.height = 230 + h + lines.length * 34;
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
  ctx.fillText(shot.time + '   /   ' + shot.place,40,91,1160);
  ctx.drawImage(image,(canvas.width - w)/2,140,w,h);
  image.close();
  ctx.fillStyle = '#1e4a52';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('PLAYTEST NOTES',40,h+183);
  ctx.fillStyle = '#172327';
  ctx.font = font;
  lines.forEach((line,i) => ctx.fillText(line,40,h+222+i*34));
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

async function draft(subject, body, pdf, name) {
  const boundary = crypto.randomUUID();
  return new Blob([[
    'X-Unsent: 1','To: ' + recipient,'Subject: ' + subject,'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="' + boundary + '"','',
    '--' + boundary,'Content-Type: text/plain; charset=utf-8','Content-Transfer-Encoding: base64','',
    await base64(new Blob([body])),'--' + boundary,'Content-Type: application/pdf',
    'Content-Disposition: attachment; filename="' + name + '.pdf"','Content-Transfer-Encoding: base64','',
    await base64(pdf),'--' + boundary + '--',''
  ].join('\r\n')],{type:'message/rfc822'});
}

export async function makeReports(shots, started, duration) {
  const date = new Date(started), stamp = date.toISOString().slice(0,19).replace(/:/g,'-');
  const parts = [[]];
  let bytes = 0;
  for (const [i,shot] of shots.entries()) {
    const page = await makePage(shot,i,shots.length,date.toLocaleString());
    if (bytes && bytes + page.jpeg.size > maxPart) {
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
    const name = 'tomb-playtest-' + stamp + (part ? '-' + (i+1) : '');
    const subject = ('Chromebook tomb playtest - ' + stamp.slice(0,10) + ' ' + part).trim();
    const summary = ['Tutankhamun’s tomb · Chromebook playtest',date.toLocaleString() + ' · ' + duration + ' elapsed',
      'Screenshots ' + (first+1) + '–' + (first+pages.length) + ' of ' + shots.length,
      'See ' + name + '.pdf for the screenshots and notes.'].join('\r\n');
    const notes = shots.slice(first, first + pages.length).map((s,j) =>
      (first+j+1) + '. ' + s.time + ' · ' + s.place + '\r\n' + (s.note || 'No note added.')).join('\r\n\r\n');
    const pdf = makePdf(pages);
    const eml = await draft(subject, summary + '\r\n\r\n' + notes,pdf,name);
    // Do not include private notes or images in the compose URL.
    const params = new URLSearchParams({view:'cm',fs:'1',to:recipient,su:subject,body:summary});
    reports.push({pdf,eml,name,part,gmail:'https://mail.google.com/mail/?' + params});
    first += pages.length;
  }
  return reports;
}
