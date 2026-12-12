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
function selectView(view) {
  for (const b of $$('[data-view]')) {
    const active = b.dataset.view === view;
    b.setAttribute('aria-pressed', String(active));
    $('#' + b.dataset.view).hidden = !active;
  }
}
choices('[data-view]', b => selectView(b.dataset.view));
const screenShot = $('.screen img');
choices('#screens button', btn => {
  selectView('inspect');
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
$('#jump').onclick = $('.hotkey').onclick = jump;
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

// A deterministic Plan → Build → Review exercise. The data stays in this page.
(() => {
  const trails=[
    {name:'Juniper Ridge',visitors:46,distance:2.8,climb:180},
    {name:'Moonrise Pass',visitors:7,distance:8.6,climb:640},
    {name:'North Shore',visitors:23,distance:5.2,climb:40},
    {name:'Wildflower Loop',visitors:15,distance:1.9,climb:75}
  ];
  const fields = {
    visitors:['visitors per day','daily visitor counts','visitors'],
    distance:['kilometres','trail lengths','km'],
    climb:['metres of ascent','elevation gains','m ascent']
  };
  const button=$('#build'), process=$('#process'), patch=$('#changes');
  let metric='visitors',stage=0,timer;
  const results=$('.trails');
  const rows=trails.map(t => {
    const row=document.createElement('div');
    row.innerHTML='<small></small><span>'+t.name+'</span><b></b>';
    results.append(row);
    return row;
  });
  function order(sorted) {
    const before=rows.map(row=>row.getBoundingClientRect().top);
    const list=sorted?[...trails].sort((a,b)=>a[metric]-b[metric]):trails;
    list.forEach((trail,i)=>{
      const row=rows[trails.indexOf(trail)];
      row.firstChild.textContent='0'+(i+1);
      row.lastChild.textContent=trail[metric]+' '+fields[metric][2];
      results.append(row);
    });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    rows.forEach((row,i)=>{
      const from=before[i]-row.getBoundingClientRect().top;
      if(from) row.animate([{transform:'translateY('+from+'px)'},{transform:'none'}],
        {duration:560,easing:'cubic-bezier(.22,.75,.24,1)'});
    });
  }
  function update(next) {
    clearTimeout(timer);
    stage=next;
    const [unit,criteria]=fields[metric];
    const messages=[
      'I’ll sort a copy by '+unit+', lowest first. The original list stays available if you change your mind.',
      'Reading trails.ts and comparing '+criteria+'…',
      'Preview ready. Check the new order on the right, then keep the change or try another sort.',
      'Change kept in this demo. All four trails are still here. Undo to restore their original order.'
    ];
    const previous='  return trails;';
    const replacement='  return trails.toSorted((a, b) =>\n    a.'+metric+' - b.'+metric+'\n  );';
    const body=stage===2?'<span class="minus">−'+previous+'</span><span class="added">+'+
      replacement.split('\n').join('\n+')+'</span>':(stage===3?replacement:previous)+'\n';
    patch.innerHTML='function routes(trails) {\n'+body+'}';
    process.textContent=messages[stage];
    $('#review-state').textContent=['Original','Reading…','−1   +3','Saved in demo'][stage];
    $('.author small').textContent=['Plan','Build','Review','Complete'][stage];
    button.firstChild.textContent=['Build change ','Building… ','Keep change ','Undo change '][stage];
    button.disabled=stage===1;
    button.querySelector('svg').style.rotate=stage===3?'180deg':'0deg';
    order(stage>=2);
    if(stage===1)timer=setTimeout(()=>update(2),850);
  }
  choices('.prompts button', b=>{metric=b.dataset.sort;update(0);});
  button.onclick=()=>update((stage+1)%4);
  $('#reset-demo').onclick=()=>$('.prompts button').click();
  update(0);
})();

// Draw the actual frequency bands of the instrumental as it plays.
(() => {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.width=1200;canvas.height=675;
  $('.record').prepend(canvas);
  const ctx=canvas.getContext('2d');
  let audio,analyser,bins,frame;
  function draw(){
    if (music.paused) return;
    analyser.getByteFrequencyData(bins);
    ctx.clearRect(0,0,1200,675);
    const gradient=ctx.createLinearGradient(0,0,1200,0);
    gradient.addColorStop(0,'#ff632d00');
    gradient.addColorStop(.15,'#ff9e72');
    gradient.addColorStop(.5,'#fffcf3');
    gradient.addColorStop(.85,'#c1d5f6');
    gradient.addColorStop(1,'#ffdfb500');
    ctx.fillStyle=gradient;
    for(let i=0;i<120;i++){
      const j=Math.abs(60-i);
      const sample=bins[1+Math.round(j*j/19)];
      const height=2+Math.pow(sample/255,2)*306;
      ctx.fillRect(i*10,246-height*.5,4,height);
    }
    frame=requestAnimationFrame(draw);
  }
  music.addEventListener('play',()=>{
    if (!window.AudioContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if(!audio){
      audio=new AudioContext();
      const track=audio.createMediaElementSource(music);
      analyser=audio.createAnalyser();
      analyser.fftSize=4096;
      analyser.smoothingTimeConstant=.86;
      track.connect(analyser);
      track.connect(audio.destination);
      bins=new Uint8Array(analyser.frequencyBinCount);
    }
    audio.resume();
    cancelAnimationFrame(frame);
    draw();
  });
  music.addEventListener('pause',()=>cancelAnimationFrame(frame));
})();
