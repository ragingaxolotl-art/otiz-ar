(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const pair = get('pair'), slider = get('compare'), launch = get('begin');
  const gates = [...document.querySelectorAll('[data-place]')];
  const now = get('now'), then = get('then');
  const gate = { now: now.getAttribute('src'), then: then.getAttribute('src'),
    present: now.alt, past: then.alt, caption: get('landmark').textContent, intro: get('invitation').textContent };
  const tower = { ...gates.find(a => a.dataset.place === 'tower').dataset,
    present: 'An eroded tower mound with a small opening near the ground.',
    past: 'A guard at two doorways beside the rebuilt tower.',
    caption: 'Watch station · Dunhuang',
    intro: 'Find the low opening in the ruin. Travel back, then walk straight through the left door beside the tower to climb the stairs.' };

  function compare() {
    const split = slider.valueAsNumber;
    pair.style.setProperty('--split', split + '%');
    slider.setAttribute('aria-valuetext', split + '% today, ' + (100 - split) + '% Han era');
    const left = pair.clientWidth * split / 100;
    pair.querySelector('.present').hidden = left < 104;
    pair.querySelector('.past').hidden = pair.clientWidth - left < 110;
  }
  slider.addEventListener('input', compare);
  window.addEventListener('resize', compare);
  compare();

  const ordinary = e => !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0;
  function show(place) {
    const scene = place === 'tower' ? tower : gate;
    for (const a of gates) {
      const active = a.dataset.place === place;
      a.setAttribute('aria-pressed', String(active));
      if (active) launch.setAttribute('href', a.getAttribute('href'));
    }
    now.src = scene.now;
    then.src = scene.then;
    now.alt = scene.present;
    then.alt = scene.past;
    get('landmark').textContent = scene.caption;
    get('invitation').textContent = scene.intro;
  }
  for (const a of gates) {
    a.addEventListener('click', e => {
      if (!ordinary(e)) return;
      e.preventDefault();
      show(a.dataset.place);
      history.replaceState(null, '', '#' + a.dataset.place);
    });
    a.addEventListener('keydown', e => {
      if (e.key === ' ') { e.preventDefault(); a.click(); }
    });
  }
  const fromHash = () => show(location.hash === '#tower' ? 'tower' : 'gate');
  if (location.hash === '#tower') fromHash();
  window.addEventListener('hashchange', fromHash);
  get('help').addEventListener('click', () => get('controls').showModal());

  // Only start WebGL on request. Removing the frame frees its models and stops the patrol loop.
  const dialog = get('visit'), world = get('world');
  launch.addEventListener('click', e => {
    if (!ordinary(e) || !dialog.showModal) return;
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.title = '3D walk through Dunhuang';
    frame.allowFullscreen = true;
    frame.src = launch.href;
    frame.addEventListener('load', () => {
      if (dialog.open && frame.isConnected) frame.focus({preventScroll: true});
    });
    dialog.showModal();
    world.replaceChildren(frame);
  });
  get('exit').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    world.replaceChildren();
    launch.focus({preventScroll: true});
  });
})();
