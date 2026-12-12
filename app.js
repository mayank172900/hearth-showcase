'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const header = $('#header');
const menu = $('.menu');
const nav = $('#navigation');
const anchors = $$('#navigation a');
const sections = anchors.map(a => $(a.hash));
let selected;
function locate() {
  header.classList.toggle('solid', scrollY > 42);
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const active = bottom ? sections.at(-1) :
    sections.filter(s => s.getBoundingClientRect().top < innerHeight * .33).at(-1);
  if (active === selected) return;
  selected = active;
  anchors.forEach((a,i) => {
    if (sections[i] === active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', locate, {passive:true});
window.addEventListener('resize', locate);
locate();

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
$$('summary').forEach(summary => {
  summary.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#plus"/></svg>');
});
let noticeTimeout;
function notify(text) {
  $('#notice').textContent = text;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { $('#notice').textContent = ''; }, 4200);
}

// Decoding before the fade keeps the cabin visible even on a slow connection.
const scenes = ['Blue hour', 'Northern lights', 'First light'];
const pictures = $$('.scenery');
let requested = 0;
async function setLandscape(index) {
  requested = index;
  const image = pictures[index];
  if (!image.src) image.src = image.dataset.src;
  try { await image.decode(); }
  catch {
    if (requested === index) notify('This landscape couldn’t load. Try again when connected.');
    return;
  }
  if (requested !== index) return;
  pictures.forEach((img, i) => img.classList.toggle('active', i === index));
  $('.hero').dataset.scene = index;
  $('#scene').textContent = scenes[index];
}
$$('[data-step]').forEach(b => {
  b.onclick = () => setLandscape((requested + Number(b.dataset.step) + scenes.length) % scenes.length);
  b.onpointerenter = () => {
    const img = pictures[(requested + Number(b.dataset.step) + scenes.length) % scenes.length];
    if (!img.src) img.src = img.dataset.src;
  };
});

const frames = {
  home: 'Hearth’s welcome screen with sample projects and the Studios sidebar.',
  code: 'A sample chat about sorting trails with a TypeScript code example.',
  academy: 'The Academy library with a linear maps lesson and a link to its lab.',
  palette: 'The command palette with a list of destinations and keyboard shortcuts.'
};
function choices(selector, change) {
  const buttons = $$(selector);
  buttons.forEach((btn, i) => {
    btn.onclick = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      change(btn, i);
    };
    btn.onkeydown = e => {
      const step = {ArrowRight:1, ArrowLeft:-1, ArrowUp:-1, ArrowDown:1}[e.key];
      if (!step) return;
      e.preventDefault();
      const next = buttons[(i + step + buttons.length) % buttons.length];
      next.focus();
      next.click();
    };
  });
}
const screenShot = $('.screen img');
choices('#screens button', btn => {
  const id = btn.dataset.screen;
  screenShot.src = 'media/' + id + '.webp';
  screenShot.alt = frames[id];
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    screenShot.animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300});
  }
});
const slider = $('.compare input');
slider.oninput = () => {
  slider.parentNode.style.setProperty('--cut', slider.value + '%');
  slider.setAttribute('aria-valuetext', slider.value + '% autumn, ' + (100-slider.value) + '% winter');
};
const drafts = [$('.paper blockquote').textContent, 'A fox sat by the lake as snow began to fall.',
  'The first flake settled on the fox’s ear. Then the whole lake filled with stars.'];
choices('.paper button', (_, i) => { $('.paper blockquote').textContent = drafts[i]; });

const ambient = new Audio();
ambient.loop = true;
ambient.volume = .42;
const music = $('#music audio');
const clip = $('#video video');
const film = $('#tour video');
const sound = $('#sound');
const media = [ambient, music, clip, film];
const synth = window.speechSynthesis;
let speech;
function stopVoice() {
  if (!speech) return;
  speech.onend = speech.onerror = null;
  synth.cancel();
  speech = null;
  $('#narrate span').textContent = 'Read aloud';
  $('#narrate use').setAttribute('href','#play');
}
function quiet(except) {
  stopVoice();
  media.forEach(el => { if (el !== except) el.pause(); });
}
media.forEach(el => el.addEventListener('play', () => quiet(el)));
for (const event of ['play','pause','ended']) {
  ambient.addEventListener(event, () => {
    sound.setAttribute('aria-pressed', String(!ambient.paused));
    $('#sound span:last-child').textContent = ambient.paused ? 'Sound off' : 'Sound on';
  });
  music.addEventListener(event, () => $('.record').classList.toggle('playing', !music.paused));
}
sound.onclick = () => {
  if (!ambient.src) ambient.src = 'media/lake.m4a';
  if (ambient.paused) ambient.play().catch(() => notify('Music unavailable. Please try again.'));
  else ambient.pause();
};
$('#narrate').onclick = () => {
  if (speech) return stopVoice();
  const voice = synth?.getVoices().find(v => v.localService && /^en[-_]/i.test(v.lang));
  if (!voice) {
    $('#voice-status').textContent = 'This preview needs an English voice installed on your device.';
    return;
  }
  quiet();
  speech = new SpeechSynthesisUtterance($('.script blockquote').textContent);
  speech.voice = voice;
  speech.rate = .9;
  speech.onend = stopVoice;
  speech.onerror = () => {
    $('#voice-status').textContent = 'Local speech playback is unavailable in this browser.';
    stopVoice();
  };
  $('#narrate span').textContent = 'Stop reading';
  $('#narrate use').setAttribute('href','#pause');
  synth.speak(speech);
};
synth?.getVoices();
choices('.tools button', btn => {
  stopVoice();
  clip.pause();
  music.pause();
  if (btn.dataset.tool === 'video') {
    clip.poster = 'media/fox-winter.webp';
    clip.preload = 'metadata';
  }
  if (btn.dataset.tool === 'music') music.preload = 'metadata';
  $$('.example').forEach(panel => { panel.hidden = panel.id !== btn.dataset.tool; });
});

const profiles = {
  // Model weights, cache per 32K tokens and runtime in GB. Illustrative chat presets.
  small: [2.5, 1.4, 1.1],
  mid: [23.6, 3.2, 2.4],
  large: [96, 4.5, 3.5]
};
function estimate() {
  const ram = parseInt($('#ram').value, 10);
  const context = 8 * 2 ** Number($('#context').value);
  const [weights, per32, runtime] = profiles[$('#model').value];
  const cache = per32 * context / 32;
  const system = Math.max(6, ram * .15);
  const total = weights + cache + system + runtime;
  $('#length').textContent = context + 'K tokens';
  $('#context').setAttribute('aria-valuetext', $('#length').textContent);
  $('#verdict').textContent = total > ram ? 'Over capacity' : total > ram * .85 ? 'Tight fit' : 'Room to spare';
  $('#amount').textContent = total.toFixed(1) + ' GB / ' + ram + ' GB';
  const sizes = [weights, cache, system + runtime];
  $$('.meter i').forEach((bar, i) => {
    bar.style.width = sizes[i] * 100 / Math.max(ram, total) + '%';
  });
  $('#breakdown').textContent = 'This example uses ' + weights.toFixed(1) + ' GB for weights, ' +
    cache.toFixed(1) + ' GB for context, ' + runtime.toFixed(1) + ' GB for the runtime and ' +
    system.toFixed(1) + ' GB for macOS and apps.';
}
$$('.calculator input, .calculator select').forEach(field => field.oninput = estimate);
estimate();

$$('[data-open]').forEach(trigger => {
  trigger.onclick = () => {
    const dialog = document.getElementById(trigger.dataset.open);
    if (dialog.id === 'zoom') {
      $('#zoom img').src = screenShot.src;
      $('#zoom img').alt = screenShot.alt;
    }
    dialog.showModal();
    if (dialog.id === 'tour') {
      quiet();
      film.currentTime = 0;
      film.play().catch(() => { /* Native controls remain available for manual play. */ });
    }
  };
});
$$('dialog').forEach(dialog => {
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('.close,a')) dialog.close();
  });
});
$('#tour').onclose = () => film.pause();
document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });

// A small counterpart to the Mac command palette. Ordinary links still work.
const palette = $('#palette');
const search = $('#palette input');
const list = $('#palette .links');
const destinations = [
  ...anchors.map(a => [a.textContent, a.hash]),
  ...$$('#screens button').map(b => ['Workspace / ' + b.firstChild.data, '#workspace', b]),
  ...$$('.tools button').map(b => ['Studios / ' + b.textContent, '#studios', b]),
  ...$$('summary').map(s => [s.textContent, '#faq', s])
];
function results() {
  list.replaceChildren();
  const term = search.value.toLowerCase().trim();
  for (const [name, hash, target] of destinations) {
    if (!name.toLowerCase().includes(term)) continue;
    const link = document.createElement('a');
    link.textContent = name;
    link.href = hash;
    link.onclick = () => {
      if (target?.matches('summary')) target.parentElement.open = true;
      else if (target) target.click();
      palette.close();
      if (target) target.focus({preventScroll:true});
    };
    list.append(link);
  }
  if (!list.firstChild) list.textContent = 'No matches. Try “Code” or “Music”.';
  else list.firstChild.classList.add('current');
}
function jump() {
  if (palette.open) return palette.close();
  if (document.querySelector('dialog[open]')) return;
  search.value = '';
  results();
  palette.showModal();
  search.focus();
}
$('#jump').onclick = jump;
search.oninput = results;
search.onkeydown = e => {
  const link = list.querySelector('.current');
  if (!link) return;
  if (e.key === 'Enter') link.click();
  if (!['ArrowUp','ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const next = e.key === 'ArrowUp' ? link.previousElementSibling || list.lastChild :
    link.nextElementSibling || list.firstChild;
  link.classList.remove('current');
  next.classList.add('current');
  next.scrollIntoView({block:'nearest'});
};
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !e.repeat) {
    e.preventDefault();
    jump();
  }
});
