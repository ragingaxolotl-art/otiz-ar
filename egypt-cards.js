(function () {
  const params = new URLSearchParams(location.search);
  const four = params.get('layout') !== '1';
  const single = ARTIFACTS.find(item => item.n === Number(params.get('card')));
  const assignment = params.get('set') === 'assignment';
  const requested = (params.get('extras') || '').split(',');
  // Keep the six assignment cards first, then print extras together by category.
  const extras = AR_COLLECTION.categories.flatMap(([, numbers]) => numbers)
    .filter(n => !assignment || requested.includes(String(n)))
    .map(n => ARTIFACTS[n - 1]);
  const cards = single ? [single] : [...ARTIFACTS.filter(item => item.assignmentPhoto), ...extras];
  const label = n => String(n).padStart(2, '0');
  const host = document.getElementById('cards');
  document.body.classList.toggle('four', four);
  const edit = document.getElementById('edit-selection');
  const chosen = assignment && !single ? extras : [];
  edit.href = 'egypt.html' + (chosen.length ? '?extras=' + chosen.map(a => a.n).join(',') : '') + '#egypt-ar';
  document.getElementById('print-cards').textContent = single ? 'Print Egypt card ' + label(single.n)
    : !assignment ? 'Print all ' + cards.length + ' cards'
    : chosen.length ? 'Print ' + cards.length + ' cards' : 'Print six assignment cards';
  const sheets = Math.ceil(cards.length / (four ? 4 : 1));
  document.getElementById('print-size').textContent =
    sheets + (sheets === 1 ? ' sheet' : ' sheets') + ' at actual size (100%). ' +
    (four ? 'Four cards per sheet with 8 cm squares.' : 'One card per sheet with a 16 cm square.') +
    ' Choose one page per sheet in the print dialog.';
  for (const [id, layout] of [['four-layout', '4'], ['one-layout', '1']]) {
    const url = new URL(location.href);
    url.searchParams.set('layout', layout);
    const link = document.getElementById(id);
    link.href = url.href;
    link.setAttribute('aria-current', (four ? layout === '4' : layout === '1') ? 'page' : 'false');
  }

  // A phone cannot follow a file URL or a teacher's localhost address.
  const page = new URL(location.href);
  const local = page.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(page.hostname);
  const scanner = new URL('egypt-scan.html', local ? 'https://ragingaxolotl-art.github.io/otiz-ar/' : page);
  scanner.searchParams.set('marker', four ? '8' : '16');
  scanner.searchParams.set('cards', 'tomb-1');
  const link = document.getElementById('scanner-link');
  link.href = scanner.href;
  link.textContent = scanner.href;
  const qr = qrcode(0, 'M');
  qr.addData(scanner.href);
  qr.make();
  const svg = qr.createSvgTag({cellSize: 4, margin: 16, scalable: true});
  document.getElementById('scanner-qr').innerHTML = svg;

  let sheet;
  cards.forEach((item, i) => {
    const card = document.createElement('section');
    card.className = 'card';
    card.innerHTML = `
      <div class="label">EGYPT / AR FIELD LAB</div>
      <h2>EVIDENCE ${label(item.n)}</h2>
      <img src="assets/markers/${item.n}.png" alt="Tracking square for Egypt evidence ${label(item.n)}">
      <div class="scan-guide">
        <div class="card-qr" role="img" aria-label="QR code to open the Egypt scanner">${svg}</div>
        <p>Scan the QR code to open the Egypt scanner.<br>Point it at the large square above.</p>
      </div>`;
    if (four) {
      if (i % 4 === 0) {
        sheet = document.createElement('div');
        sheet.className = 'sheet';
        host.append(sheet);
      }
      sheet.append(card);
    } else host.append(card);
  });

  for (const a of cards) {
    const item = document.createElement('article');
    item.className = 'key-item';
    const title = document.createElement('h3'), note = document.createElement('p'), links = document.createElement('p');
    title.textContent = label(a.n) + ' · ' + a.name + (a.assignmentPhoto ? ' · Teacher photo ' + a.assignmentPhoto : '');
    note.textContent = a.fact;
    for (const [text, url] of [['Model by ' + a.creator, a.source], ...(a.license ? [['Creative Commons license', a.license]] : []), ['Print this card', 'egypt-cards.html?card=' + a.n]]) {
      const link = document.createElement('a');
      link.textContent = text;
      link.href = url;
      links.append(link);
    }
    item.append(title, note, links);
    document.getElementById('key-list').append(item);
  }
  document.getElementById('print-cards').onclick = () => {
    document.body.classList.remove('print-key');
    window.print();
  };
  document.getElementById('print-key').onclick = () => {
    document.body.classList.add('print-key');
    window.print();
  };
  addEventListener('afterprint', () => document.body.classList.remove('print-key'));
})();
