(() => {
  const main = ARTIFACTS.filter(item => item.assignmentPhoto);
  const extras = ARTIFACTS.filter(item => !item.assignmentPhoto);
  const requested = (new URLSearchParams(location.search).get('extras') || '').split(',');
  const selected = new Set(extras.filter(item => requested.includes(String(item.n))).map(item => item.n));
  const selectAll = document.getElementById('select-all');
  const clear = document.getElementById('clear-extras');
  const print = document.getElementById('print-selection');
  const buttons = new Map();
  const filter = document.getElementById('card-category');
  const list = document.getElementById('extra-cards');
  const groups = [];
  const visibleNumbers = () => groups.filter(group => !group.section.hidden).flatMap(group => group.numbers);
  const shortNames = {
    'anubis-user': 'Anubis study',
    'anubis-replica': 'Anubis replica',
    'lotus-head': 'Lotus head',
    'lotus-ai': 'Perfume jars',
    'scarab-pectoral': 'Winged scarab',
    'guardian-statue-ai': 'Nemes guardian',
    'guardian-khat-ai': 'Khat guardian'
  };

  function tile(item) {
    const card = document.createElement(item.assignmentPhoto ? 'a' : 'button');
    const number = String(item.n).padStart(2, '0');
    const name = shortNames[item.id] || item.name.split(' · ')[0];
    card.className = 'artifact-tile';
    card.title = item.name;
    const index = document.createElement('span');
    index.className = 'tile-number';
    index.textContent = number;
    const image = document.createElement('img');
    image.src = 'assets/egypt/card-previews/' + item.id + '.webp';
    image.alt = '';
    const label = document.createElement('span');
    label.textContent = name;
    card.append(index, image, label);
    if (item.assignmentPhoto) {
      card.href = 'egypt-cards.html?card=' + item.n;
      card.setAttribute('aria-label', 'Preview card ' + number + ' · ' + name);
      const marker = document.createElement('img');
      marker.className = 'tile-marker';
      marker.src = 'assets/markers/' + item.n + '.png';
      marker.alt = '';
      card.append(marker);
    } else {
      card.type = 'button';
      const toggle = document.createElement('span');
      toggle.className = 'tile-toggle';
      toggle.setAttribute('aria-hidden', 'true');
      card.append(toggle);
      buttons.set(item.n, card);
      card.onclick = () => {
        if (selected.has(item.n)) selected.delete(item.n);
        else selected.add(item.n);
        update();
      };
    }
    return card;
  }

  function update() {
    const numbers = [];
    for (const [n, button] of buttons) {
      button.setAttribute('aria-pressed', String(selected.has(n)));
      if (selected.has(n)) numbers.push(n);
    }
    const visible = visibleNumbers();
    selectAll.disabled = visible.every(n => selected.has(n));
    clear.disabled = !visible.some(n => selected.has(n));
    for (const group of groups) {
      const count = group.numbers.filter(n => selected.has(n)).length;
      group.count.textContent = count + ' / ' + group.numbers.length;
    }
    document.getElementById('card-count').textContent =
      main.length + ' assignment cards + ' + selected.size + (selected.size === 1 ? ' extra' : ' extras');
    print.textContent = 'Preview & print ' + (main.length + selected.size) + ' cards';
    print.href = 'egypt-cards.html?set=assignment' + (numbers.length ? '&extras=' + numbers.join(',') : '');

    // Restore choices on Back without changing the other resource links or scroll position.
    const current = new URL(location.href);
    if (numbers.length) current.searchParams.set('extras', numbers.join(','));
    else current.searchParams.delete('extras');
    if (current.protocol !== 'file:' && current.href !== location.href) {
      history.replaceState(history.state, '', current);
    }
  }

  document.getElementById('main-cards').append(...main.map(tile));
  for (const [category, numbers] of AR_COLLECTION.categories) {
    filter.add(new Option(category, category));
    const section = document.createElement('section');
    const heading = document.createElement('h4');
    const count = document.createElement('span');
    const row = document.createElement('div');
    row.className = 'category-cards';
    heading.append(category, count);
    row.append(...numbers.map(n => tile(ARTIFACTS[n - 1])));
    section.append(heading, row);
    list.append(section);
    groups.push({category, numbers, section, count});
  }
  filter.value = '';
  filter.onchange = () => {
    for (const group of groups) group.section.hidden = !!filter.value && group.category !== filter.value;
    list.scrollTop = 0;
    selectAll.textContent = filter.value ? 'Select group' : 'Select all';
    clear.textContent = filter.value ? 'Clear group' : 'Clear';
    update();
  };
  selectAll.onclick = () => {
    visibleNumbers().forEach(n => selected.add(n));
    update();
  };
  clear.onclick = () => {
    visibleNumbers().forEach(n => selected.delete(n));
    update();
  };
  update();
  document.getElementById('picker-fallback').hidden = true;
  document.getElementById('card-picker').hidden = false;
})();
