'use strict';
// Hearth Atelier Showcase — Interactive Application Layer.
// Zero dependencies, zero build step. Every widget reflects real Hearth Atelier architecture and measurements.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isSimple = () => document.documentElement.dataset.mode === 'simple';
const isLight = () => document.documentElement.dataset.theme === 'light';
const both = (simple, dev) => `<span class="m-simple">${simple}</span><span class="m-dev">${dev}</span>`;

/* ── 1. Mode (Simple / Developer) & Theme (Obsidian / Paper) ─────────────── */
const MODE_KEY = 'hearth-atelier.mode';
const THEME_KEY = 'hearth-atelier.theme';

function setMode(mode) {
  document.documentElement.dataset.mode = mode;
  for (const b of $$('[data-set-mode]')) {
    const on = b.dataset.setMode === mode;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  try { localStorage.setItem(MODE_KEY, mode); } catch { /* noop */ }
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  for (const b of $$('[data-set-theme]')) {
    const on = b.dataset.setTheme === theme;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* noop */ }
  document.dispatchEvent(new CustomEvent('hearth:theme', { detail: theme }));
}

const toggleMode = () => setMode(isSimple() ? 'developer' : 'simple');
const toggleTheme = () => setTheme(isLight() ? 'dark' : 'light');

try {
  const sm = localStorage.getItem(MODE_KEY);
  setMode(sm === 'simple' || sm === 'developer' ? sm : 'developer');
  const st = localStorage.getItem(THEME_KEY);
  setTheme(st === 'light' || st === 'dark' ? st : 'dark');
} catch {
  setMode('developer');
  setTheme('dark');
}

for (const b of $$('[data-set-mode]')) b.addEventListener('click', () => setMode(b.dataset.setMode));
for (const b of $$('[data-toggle-mode]')) b.addEventListener('click', toggleMode);
for (const b of $$('[data-set-theme]')) b.addEventListener('click', () => setTheme(b.dataset.setTheme));
for (const b of $$('[data-toggle-theme]')) b.addEventListener('click', toggleTheme);

/* ── 2. Left Chapter Spine ───────────────────────────────────────────────── */
const chapters = $$('main section[data-chapter]');
const spine = $('.spine');
if (spine && chapters.length) {
  spine.innerHTML = `<span class="spine-count">${chapters.length} chapters</span><span class="spine-line"></span><span class="spine-progress"></span><span class="spine-dot"></span>`
    + chapters.map((c) => `<a href="#${c.id}"><i></i><span>${c.dataset.chapter}</span></a>`).join('');
  const spineLinks = $$('a', spine);
  const placeSpine = () => {
    const span = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    chapters.forEach((c, i) => { spineLinks[i].style.top = `${Math.min(100, (c.offsetTop / span) * 100)}%`; });
  };
  const followSpine = () => {
    const span = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const share = Math.min(1, Math.max(0, scrollY / span));
    $('.spine-progress', spine).style.height = `${share * 100}%`;
    $('.spine-dot', spine).style.top = `${share * 100}%`;
    let current = 0;
    chapters.forEach((c, i) => { if (c.offsetTop <= scrollY + innerHeight * 0.38) current = i; });
    spineLinks.forEach((a, i) => a.classList.toggle('is-current', i === current));
  };
  addEventListener('scroll', followSpine, { passive: true });
  addEventListener('resize', () => { placeSpine(); followSpine(); });
  addEventListener('load', () => { placeSpine(); followSpine(); });
  placeSpine();
  followSpine();
}

/* ── 3. Reveal on Scroll ─────────────────────────────────────────────────── */
const revealer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-in');
      revealer.unobserve(entry.target);
      entry.target.dispatchEvent(new Event('revealed'));
    }
  }
}, { threshold: 0.06 });
for (const el of $$('.reveal')) revealer.observe(el);

/* ── 4. Studio Tab Controller (shared with HearthRail & Palette) ─────────── */
function activateStudio(id, scrollInto = false) {
  for (const tab of $$('[data-studio-tab]')) {
    tab.setAttribute('aria-selected', String(tab.dataset.studioTab === id));
  }
  for (const panel of $$('[data-studio-panel]')) {
    panel.classList.toggle('is-active', panel.dataset.studioPanel === id);
  }
  document.dispatchEvent(new CustomEvent('hearth:studio', { detail: id }));
  if (scrollInto) {
    $('#studios')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
}
for (const tab of $$('[data-studio-tab]')) {
  tab.addEventListener('click', () => activateStudio(tab.dataset.studioTab));
}

/* ── 5. Hearth Atelier Interactive macOS Window ──────────────────────────── */
const VIEW_TITLES = {
  code: 'Code · Uploads over 10 MB fail',
  days: 'Days · Saturday, 28 November 2026',
  models: 'Models & Hardware · Apple M5 Max (128 GB)',
  profile: 'Profile · 1,428 Local Replies Recorded',
};

function switchAtelierView(view) {
  for (const btn of $$('[data-rail]')) btn.classList.toggle('is-active', btn.dataset.rail === view);
  for (const pane of $$('[data-view]')) pane.classList.toggle('is-active', pane.dataset.view === view);
  const label = $('[data-atelier-view-label]');
  if (label && VIEW_TITLES[view]) label.textContent = VIEW_TITLES[view];
  if (view === 'profile') replayProfileCalendar();
}

for (const btn of $$('[data-rail]')) {
  btn.addEventListener('click', () => switchAtelierView(btn.dataset.rail));
}
for (const btn of $$('[data-rail-studio]')) {
  btn.addEventListener('click', () => activateStudio(btn.dataset.railStudio, true));
}

// Workbench Inspector toggle + tabs
const inspBtn = $('[data-toggle-inspector]');
const codeLayout = $('[data-code-layout]');
if (inspBtn && codeLayout) {
  inspBtn.addEventListener('click', () => {
    const next = inspBtn.getAttribute('aria-pressed') !== 'true';
    inspBtn.setAttribute('aria-pressed', String(next));
    codeLayout.classList.toggle('no-inspector', !next);
  });
}
for (const tab of $$('[data-insp-tab]')) {
  tab.addEventListener('click', () => {
    const id = tab.dataset.inspTab;
    for (const t of $$('[data-insp-tab]')) t.setAttribute('aria-selected', String(t.dataset.inspTab === id));
    for (const p of $$('[data-insp-pane]')) p.classList.toggle('is-active', p.dataset.inspPane === id);
  });
}
// Populate 1px-per-16-tokens Context Map (256 cells = 64k budget, 66 cells cached, 4 fresh)
const ctxMap = $('[data-ctx-map]');
if (ctxMap) {
  ctxMap.innerHTML = Array.from({ length: 160 }, (_, i) => {
    const bg = i < 64 ? 'var(--ink-3)' : i < 68 ? 'var(--ember-accent)' : 'var(--raised-2)';
    const op = i < 64 ? '0.62' : '1';
    return `<i style="background:${bg};opacity:${op}"></i>`;
  }).join('');
}
$('[data-insp-review]')?.addEventListener('click', (e) => {
  e.target.textContent = '✓ Reviewed';
  e.target.disabled = true;
});
$('[data-insp-revert]')?.addEventListener('click', (e) => {
  e.target.textContent = '↺ Snapshot ready';
});

// Live Chat Turn Demo inside Atelier Code View
const DEMO = {
  request: 'Uploads over 10 MB fail with a 413. Find why and fix the retry loop.',
  steps: [
    { glyph: 'read', verb: 'Read', detail: 'src/upload.ts', meta: '0.20 ms', dev: 'lines 1–120', doing: 'Reading src/upload.ts' },
    { glyph: 'search', verb: 'Searched', detail: '"413" in src', meta: '2 files', dev: '96% cached', doing: 'Searching for “413”' },
    { glyph: 'edit', verb: 'Edited', detail: 'src/upload.ts', meta: '<em class="add">+12</em> <em class="del">−3</em>', dev: '98.4% cached', doing: 'Changing src/upload.ts' },
    { glyph: 'run', verb: 'Ran', detail: 'bun test upload', meta: '2.1s', dev: 'exit 0', doing: 'Running upload tests' },
  ],
  answer: 'The retry loop retried every failure including HTTP 413, so uploads over 10 MB looped until timeout. Uploads now chunk at 5 MB, halve once on 413, and retry only transient network errors with backoff. All 14 upload tests pass.',
};
const demo = {
  thread: $('[data-demo-thread]'),
  status: $('[data-demo-status]'),
  composer: $('[data-demo-composer]'),
  meta: $('[data-demo-meta]'),
  scroll: $('#demo .page-scroll'),
};
let demoRun = 0, demoClock = 0;
const ARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V11a9 9 0 0 1 18 0v10h-4V11a5 5 0 0 0-10 0v10Z"/></svg>';

async function playDemo() {
  const id = ++demoRun;
  clearInterval(demoClock);
  const wait = async (ms) => { await sleep(reduced ? 0 : ms); if (id !== demoRun) throw new Error('replaced'); };
  const follow = () => { demo.scroll.scrollTop = demo.scroll.scrollHeight; };
  try {
    demo.thread.innerHTML = '';
    demo.status.innerHTML = '';
    demo.meta.textContent = 'Started 2:14 AM · 0 requests · local model';
    demo.composer.innerHTML = '<span class="ph">Message Hearth — Enter sends, ⌘↩ queues</span>';
    await wait(350);

    demo.composer.innerHTML = '<span data-typed></span><span class="cursor"></span>';
    const typed = $('[data-typed]', demo.composer);
    for (const ch of DEMO.request) {
      typed.textContent += ch;
      await wait(12 + Math.random() * 14);
    }
    await wait(320);

    demo.composer.innerHTML = '<span class="ph">Steer this task (Esc stops in 3 ms)</span>';
    demo.thread.insertAdjacentHTML('beforeend', `<div class="slip">${DEMO.request}</div>`);
    demo.meta.textContent = 'Started 2:14 AM · 1 request · local model';
    const started = Date.now();
    const tick = () => {
      demo.status.innerHTML = `<i></i><span>Working</span><span class="dim tabular">· ${Math.round((Date.now() - started) / 1000)}s</span>`;
    };
    tick();
    demoClock = setInterval(tick, 1000);

    const reply = document.createElement('div');
    reply.className = 'reply';
    reply.innerHTML = `<span class="reply-mark">${ARCH}</span><div class="thought">Thinking…</div><p class="activity m-simple" data-activity></p><div class="tools m-dev" data-tools></div>`;
    demo.thread.append(reply);
    follow();
    await wait(750);
    $('.thought', reply).textContent = 'Thought for 3.2s · 0.015 ms handoff';

    const tools = $('[data-tools]', reply);
    const activity = $('[data-activity]', reply);
    for (const step of DEMO.steps) {
      const row = document.createElement('div');
      row.className = 'tool is-running';
      row.innerHTML = `<i class="g g-${step.glyph}"></i><b>${step.verb}</b><code>${step.detail}</code><span class="meta"><span class="m-dev">${step.dev}</span><span data-m></span></span><span class="mark"></span>`;
      tools.append(row);
      activity.textContent = `${step.doing}…`;
      follow();
      await wait(step.glyph === 'run' ? 950 : 620);
      row.classList.remove('is-running');
      $('[data-m]', row).innerHTML = step.meta;
      $('.mark', row).textContent = '✓';
    }
    activity.innerHTML = 'Looked at 2 files, changed 1 and ran 1 command <span>›</span>';

    const answer = document.createElement('p');
    answer.className = 'answer';
    answer.innerHTML = '<span data-words></span><span class="caret"></span>';
    reply.append(answer);
    const words = $('[data-words]', answer);
    for (const word of DEMO.answer.split(' ')) {
      words.textContent += (words.textContent ? ' ' : '') + word;
      follow();
      await wait(24 + Math.random() * 20);
    }
    $('.caret', answer).remove();

    clearInterval(demoClock);
    demo.status.innerHTML = '';
    reply.insertAdjacentHTML('beforeend', `
      <div class="ledger-live m-dev"><span class="strong">Changed 1 file <em class="add">+12</em> <em class="del">−3</em></span><span>Ran 1 command</span><span class="okt">Checks passed</span></div>
      <p class="metrics-live m-dev">qwen3.8-flash · TTFT 0.33s · 98.4% cached · 41 tok/s · 0.20ms read</p>
      <div class="ledger-live m-simple"><span class="strong">Changed 1 file</span><button type="button" class="chip">Review changes</button><button type="button" class="chip">Undo</button></div>
      <p class="done-live m-simple">Done · your turn</p>`);
    demo.meta.textContent = 'Started 2:14 AM · 1 request · 1 file changed';
    demo.composer.innerHTML = '<span class="ph">Message Hearth — Enter sends, ⌘↩ queues</span>';
    await wait(50);
    follow();
  } catch (err) {
    if (err.message !== 'replaced') throw err;
  }
}

const demoWatcher = new IntersectionObserver((entries) => {
  if (entries.some((e) => e.isIntersecting)) {
    demoWatcher.disconnect();
    playDemo();
  }
}, { threshold: 0.35 });
demoWatcher.observe($('#demo'));
$('[data-demo-play]')?.addEventListener('click', () => { switchAtelierView('code'); playDemo(); });

/* ── Days View (24h Clock + Interactive Desk) ────────────────────────────── */
const DAY_PRESETS = {
  0: {
    title: 'Today · Saturday, 28 November',
    facts: '4 chats · 2 film segments · 1 picture · 3h 42m machine work',
    blocks: [
      { left: 37, width: 6, color: 'var(--ember-accent)', title: '09:00 · Code: Refactor auth middleware' },
      { left: 46, width: 9, color: 'var(--chart-m4)', title: '11:05 · Film H3: Paper boat Shot 1 & 2' },
      { left: 58, width: 4, color: 'var(--chart-m5)', title: '13:55 · Pictures: Qwen 2.1 keyframe study' },
      { left: 64, width: 5, color: 'var(--chart-m3)', title: '15:20 · Music: ACE-Step analog tape' },
      { left: 70, width: 4, color: 'var(--ember-accent)', title: '16:50 · Code: Fix 413 retry loop' },
    ],
    hand: 73.6,
  },
  '-1': {
    title: 'Yesterday · Friday, 27 November',
    facts: '7 chats · 1 benchmark run · 3 pictures · 5h 18m machine work',
    blocks: [
      { left: 32, width: 11, color: 'var(--ember-accent)', title: '07:45 · Code: Local inference baseline (#196)' },
      { left: 48, width: 7, color: 'var(--ember-accent)', title: '11:30 · Code: Approval/undo deep pass (#195)' },
      { left: 62, width: 6, color: 'var(--chart-m5)', title: '14:50 · Pictures: Studio plates' },
      { left: 78, width: 9, color: 'var(--ember-accent)', title: '18:45 · Code: GPU-composited motion (#193)' },
    ],
    hand: null,
  },
};

function renderDayClock(offset) {
  const data = DAY_PRESETS[offset] ?? DAY_PRESETS[0];
  const h3 = $('.days-head h3');
  const p = $('.days-head .days-facts');
  const track = $('[data-day-clock]');
  if (h3) h3.textContent = data.title;
  if (p) p.textContent = data.facts;
  if (track) {
    track.innerHTML = data.blocks.map((b) => `<span class="dc-block" style="left:${b.left}%;width:${b.width}%;background:${b.color}" title="${b.title}"></span>`).join('')
      + (data.hand ? `<span class="dc-hand" style="left:${data.hand}%" title="Now · 17:40"></span>` : '');
  }
  for (const btn of $$('[data-day-step]')) {
    btn.classList.toggle('chip-solid', btn.dataset.dayStep === String(offset));
  }
}
renderDayClock(0);
for (const btn of $$('[data-day-step]')) {
  btn.addEventListener('click', () => renderDayClock(btn.dataset.dayStep));
}

(function desk() {
  const root = $('[data-desk]');
  if (!root) return;
  const lists = {
    needs: $('[data-group="needs"] ul', root),
    working: $('[data-group="working"] ul', root),
    changed: $('[data-group="changed"] ul', root),
  };
  let spare = [
    { title: 'Bump dependencies', note: 'Needs approval: bun update', action: 'Approve', files: 2, add: 18, del: 18 },
    { title: 'Film Shot 3 pre-render gate', note: 'Approve 8-bit final take', action: 'Start', files: 1, add: 1, del: 0 },
  ];
  const count = () => {
    for (const ul of Object.values(lists)) {
      $('em', ul.parentElement).textContent = ul.children.length ? String(ul.children.length) : '';
    }
    const badge = $('[data-rail-needs]');
    if (badge) {
      badge.textContent = String(lists.needs.children.length);
      badge.style.display = lists.needs.children.length ? '' : 'none';
    }
  };
  function row(item, group) {
    const li = document.createElement('li');
    li.className = 'desk-row';
    if (group === 'needs') {
      li.innerHTML = `<b><span class="sq${item.failed ? ' red' : ''}"></span>${item.title}</b><small>${item.note}</small><button type="button" class="chip">${item.action}</button>`;
    } else if (group === 'working') {
      li.innerHTML = `<b><span class="live"></span>${item.title}</b><small data-t>Working · 0s</small>`;
    } else {
      li.innerHTML = `<b>${item.title}</b><small>${item.files} file${item.files === 1 ? '' : 's'} changed · <em class="add">+${item.add}</em> <em class="del">−${item.del}</em></small><button type="button" class="chip">Review</button>`;
    }
    lists[group].prepend(li);
    count();
    if (group === 'needs') {
      $('button', li).addEventListener('click', () => {
        li.remove();
        count();
        work(item, 3);
        if (!lists.needs.children.length && spare.length) {
          const next = spare.shift();
          setTimeout(() => row(next, 'needs'), 3500);
        }
      });
    }
    if (group === 'changed') {
      $('button', li).addEventListener('click', (e) => {
        e.target.textContent = 'Reviewed';
        e.target.disabled = true;
        li.style.opacity = '0.5';
      });
    }
    return li;
  }
  async function work(item, seconds = 3) {
    const li = row(item, 'working');
    for (let t = 1; t <= seconds; t++) {
      await sleep(950);
      $('[data-t]', li).textContent = `Working · ${t}s`;
    }
    li.remove();
    const done = row(item, 'changed');
    const r = done.getBoundingClientRect();
    window.FX?.burst(r.right - 30, r.top + 16, 14, 0.7);
  }
  row({ title: 'Fix flaky upload test', note: 'Interrupted: server restarted', action: 'Continue', failed: true, files: 1, add: 6, del: 2 }, 'needs');
  row({ title: 'Rename config keys', note: 'Needs approval: mv config/*.json', action: 'Approve', files: 3, add: 24, del: 24 }, 'needs');
  row({ title: 'Uploads over 10 MB fail', files: 1, add: 12, del: 3 }, 'changed');
  row({ title: 'Docs pass for API v4', files: 3, add: 42, del: 11 }, 'working');
})();

/* ── Models Switchboard View ─────────────────────────────────────────────── */
const SWITCH_MODELS = [
  { id: 'flash', name: 'Qwen3.8-Flash-Next · Q5_K_M', detail: '102 GB · Slot Hibernation SHA-256 · llama.cpp', on: true, heavy: true },
  { id: 'qwen4b', name: 'ollama/qwen3:4b · Thinking', detail: '2.5 GB · 32K ctx · 68.8 tok/s · Ollama', on: false, heavy: false },
  { id: 'inkling', name: 'Inkling 2 Mini 26B · Q6_K', detail: '24.1 GB · 256K ctx · DSpark draft · Hub', on: false, heavy: true },
  { id: 'h3', name: 'MiniMax H3 · FL2VA / Ref2VA', detail: '37.3 GB DiT · MLX a8g32 · 70 GiB guard', on: false, heavy: true },
  { id: 'qwenimg', name: 'Qwen Image 2.1 UC · BF16', detail: '30.2 GiB · MLX + Native Metal', on: false, heavy: true },
  { id: 'acestep', name: 'ACE-Step 1.5 XL SFT + 4B Planner', detail: '27.9 GiB · 48 kHz f32 stereo WAV', on: false, heavy: true },
];

function renderSwitchboard() {
  const box = $('[data-switchboard]');
  if (!box) return;
  box.innerHTML = SWITCH_MODELS.map((m) => `
    <div class="sw-card${m.on ? ' is-on' : ''}">
      <div><b>${m.name}</b><small>${m.detail}</small></div>
      <button type="button" class="chip${m.on ? ' chip-solid' : ''}" data-sw-toggle="${m.id}">${m.on ? 'Loaded' : 'Start'}</button>
    </div>`).join('');
  for (const btn of $$('[data-sw-toggle]', box)) {
    btn.addEventListener('click', () => {
      const target = SWITCH_MODELS.find((m) => m.id === btn.dataset.swToggle);
      if (!target) return;
      if (!target.on && target.heavy) {
        for (const other of SWITCH_MODELS) if (other.heavy) other.on = false;
      }
      target.on = !target.on;
      renderSwitchboard();
    });
  }
}
renderSwitchboard();
$('[data-models-all-off]')?.addEventListener('click', () => {
  for (const m of SWITCH_MODELS) m.on = false;
  renderSwitchboard();
});

/* ── Profile Calm Calendar Replay ────────────────────────────────────────── */
const calBox = $('[data-profile-cal]');
const CAL_LEVELS = Array.from({ length: 120 }, (_, i) => {
  const wave = Math.sin(i * 0.37) * 0.5 + Math.cos(i * 0.19) * 0.5 + (i > 95 ? 0.5 : 0);
  return wave > 0.72 ? 4 : wave > 0.32 ? 3 : wave > -0.1 ? 2 : wave > -0.45 ? 1 : 0;
});
function buildProfileCal(fillAll = true) {
  if (!calBox) return;
  const tones = ['var(--page)', 'var(--raised-2)', 'rgba(240,140,75,0.28)', 'rgba(240,140,75,0.58)', 'var(--ember-accent)'];
  calBox.innerHTML = CAL_LEVELS.map((lvl, i) => `<span class="cal-cell" data-lvl="${lvl}" style="background:${fillAll ? tones[lvl] : 'var(--page)'}" title="Day ${i + 1}"></span>`).join('');
}
function replayProfileCalendar() {
  if (!calBox) return;
  const tones = ['var(--page)', 'var(--raised-2)', 'rgba(240,140,75,0.28)', 'rgba(240,140,75,0.58)', 'var(--ember-accent)'];
  buildProfileCal(false);
  $$('.cal-cell', calBox).forEach((cell, i) => {
    setTimeout(() => { cell.style.background = tones[Number(cell.dataset.lvl)]; }, reduced ? 0 : i * 14);
  });
}
buildProfileCal(true);
$('[data-profile-replay]')?.addEventListener('click', replayProfileCalendar);

/* ── 6. FIVE STUDIOS + ACADEMY INTERACTIVE INSTRUMENTS ───────────────────── */

// 6A. FILM & VIDEO (MiniMax H3 animated cinema preview)
(function filmStudio() {
  const canvas = $('[data-film-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const hudShot = $('[data-film-hud-shot]');
  const hudTc = $('[data-film-hud-tc]');
  const caption = $('[data-film-caption]');
  const SHOTS = [
    { label: 'SHOT 01 · T2VA (124 f)', caption: 'Shot 1 (T2VA): Rain puddle & red paper boat · 24 fps, 32 kHz stereo rain ambience · FFV1 lossless capture + 39-frame tail.' },
    { label: 'SHOT 02 · CONTINUE K=22', caption: 'Shot 2 (Continue): Conditions cleanly on Shot 1’s lossless tail.mkv & 36 kept audio latents · 8 ms equal-gain declick join.' },
    { label: 'SHOT 03 · SOURCE-LOCK MATTE', caption: 'Shot 3 (Compositor): Apple Vision subject matte copies interior pixels byte-for-byte while H3 relights the dusk sky outside.' },
  ];
  let activeShot = 0;
  for (const btn of $$('[data-shot]')) {
    btn.addEventListener('click', () => {
      activeShot = Number(btn.dataset.shot);
      for (const b of $$('[data-shot]')) b.classList.toggle('is-active', Number(b.dataset.shot) === activeShot);
      hudShot.textContent = SHOTS[activeShot].label;
      caption.textContent = SHOTS[activeShot].caption;
    });
  }
  let f = 0;
  function drawFilm() {
    if ($('[data-studio-panel="film"]').classList.contains('is-active')) {
      f += reduced ? 0 : 1;
      const w = canvas.width, h = canvas.height;
      const t = f / 24;
      // Sky / backdrop gradient per shot
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (activeShot === 0) { bg.addColorStop(0, '#101218'); bg.addColorStop(1, '#1c1816'); }
      else if (activeShot === 1) { bg.addColorStop(0, '#161210'); bg.addColorStop(1, '#261b12'); }
      else { bg.addColorStop(0, '#181426'); bg.addColorStop(0.6, '#36211e'); bg.addColorStop(1, '#121216'); }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Rain ripples & puddle reflections
      for (let i = 0; i < 6; i++) {
        const phase = (t * 0.5 + i * 0.37) % 1;
        const rx = ((i * 113 + 70) % (w - 80)) + 40;
        const ry = h * 0.56 + ((i * 41) % 70);
        ctx.strokeStyle = `rgba(240, 140, 75, ${(1 - phase) * 0.38})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(rx, ry, phase * 48, phase * 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Streetlamp reflection glow on Shot 2
      if (activeShot >= 1) {
        const gx = w * 0.76, gy = h * 0.24;
        const lamp = ctx.createRadialGradient(gx, gy, 2, gx, gy, 140);
        lamp.addColorStop(0, 'rgba(245, 185, 89, 0.72)');
        lamp.addColorStop(0.4, 'rgba(240, 140, 75, 0.22)');
        lamp.addColorStop(1, 'rgba(240, 140, 75, 0)');
        ctx.fillStyle = lamp;
        ctx.fillRect(0, 0, w, h);
      }

      // Stylized origami red paper boat drifting smoothly across puddle
      const bx = ((t * 28 + activeShot * 150) % (w + 120)) - 60;
      const by = h * 0.62 + Math.sin(t * 2.2) * 3.5;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.sin(t * 1.8) * 0.04);
      ctx.fillStyle = '#d95341';
      ctx.beginPath();
      ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(22, 16); ctx.lineTo(-22, 16); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2725e';
      ctx.beginPath();
      ctx.moveTo(-18, 0); ctx.lineTo(0, -26); ctx.lineTo(18, 0); ctx.closePath();
      ctx.fill();
      // Source-lock Vision matte outline on Shot 3
      if (activeShot === 2) {
        ctx.strokeStyle = '#65cf95';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(-40, -32, 80, 54);
        ctx.setLineDash([]);
      }
      ctx.restore();

      // Synchronized 32 kHz stereo waveform strip along bottom
      ctx.strokeStyle = 'rgba(245, 185, 89, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x < w; x += 4) {
        const amp = (Math.sin(x * 0.05 + t * 4) * 0.5 + Math.cos(x * 0.13 - t * 3) * 0.5) * 9;
        const y = h - 42 + amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const frames = f % 360;
      const sec = Math.floor(frames / 24);
      const fr = frames % 24;
      hudTc.textContent = `00:00:${String(sec + activeShot * 5).padStart(2, '0')}:${String(fr).padStart(2, '0')} · 24 fps · 32 kHz`;
    }
    requestAnimationFrame(drawFilm);
  }
  requestAnimationFrame(drawFilm);
})();

// 6B. PICTURES (Qwen Image 2.1 BF16 Euler step refinement canvas)
(function pictureStudio() {
  const canvas = $('[data-pic-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const stepsRange = $('[data-pic-steps]');
  const stepsVal = $('[data-pic-steps-val]');
  const badge = $('[data-pic-badge]');
  const facts = $('[data-pic-facts]');
  const PLATES = [
    { name: 'Obsidian Study', seed: 42819, colors: ['#0e0e14', '#292226', '#f08c4b', '#f5b959'] },
    { name: 'Ember Kiln', seed: 88310, colors: ['#120c0a', '#4a1d12', '#f08c4b', '#fff0cc'] },
    { name: 'Rain & Brass', seed: 19204, colors: ['#0c1218', '#1f3648', '#7eaaff', '#e2b48a'] },
    { name: 'Paper Lantern', seed: 60421, colors: ['#181410', '#4f3622', '#f5b959', '#e4e3de'] },
  ];
  let plateIdx = 0;
  let model = 'uc';

  function drawPlate() {
    const steps = Number(stepsRange.value);
    const p = PLATES[plateIdx];
    const w = canvas.width, h = canvas.height;
    const clarity = Math.min(1, (steps - 2) / 30);

    // Architectural gradient + sunlit geometric study
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, p.colors[0]);
    bg.addColorStop(0.55, p.colors[1]);
    bg.addColorStop(1, p.colors[0]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Luminous arch + warm studio key light
    const glowG = ctx.createRadialGradient(w * 0.5, h * 0.56, 8, w * 0.5, h * 0.56, 170);
    glowG.addColorStop(0, p.colors[3]);
    glowG.addColorStop(0.35, p.colors[2]);
    glowG.addColorStop(1, 'transparent');
    ctx.fillStyle = glowG;
    ctx.fillRect(0, 0, w, h);

    // Sculptural hearth-arch silhouette & architectural columns
    ctx.fillStyle = 'rgba(11, 11, 13, 0.72)';
    ctx.fillRect(w * 0.14, h * 0.22, w * 0.12, h * 0.78);
    ctx.fillRect(w * 0.74, h * 0.22, w * 0.12, h * 0.78);
    ctx.strokeStyle = p.colors[3];
    ctx.globalAlpha = 0.25 + clarity * 0.6;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.56, 86, Math.PI, 0);
    ctx.lineTo(w * 0.5 + 86, h * 0.92);
    ctx.moveTo(w * 0.5 - 86, h * 0.56);
    ctx.lineTo(w * 0.5 - 86, h * 0.92);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Simulate latent diffusion noise decreasing as Euler steps increase
    const noiseAmt = Math.max(0, 1 - clarity);
    if (noiseAmt > 0.02) {
      const cell = Math.max(3, Math.round(noiseAmt * 18));
      let s = p.seed;
      const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          if (rand() < noiseAmt * 0.75) {
            ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${noiseAmt * 0.18})` : `rgba(0,0,0,${noiseAmt * 0.35})`;
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
    }

    stepsVal.textContent = String(steps);
    badge.textContent = `${model === 'uc' ? 'BF16 MLX' : 'Turbo UC'} · Step ${steps} / ${steps}`;
    facts.textContent = `1536 × 1024 (1.57 MP · full decode) · ${model === 'uc' ? 'Qwen Image 2.1 UC' : 'Qwen Image 2.1 Turbo UC'} · Euler ${steps} steps · Seed ${p.seed}`;
  }

  stepsRange.addEventListener('input', drawPlate);
  for (const btn of $$('[data-pic-model]')) {
    btn.addEventListener('click', () => {
      model = btn.dataset.picModel;
      for (const b of $$('[data-pic-model]')) b.classList.toggle('chip-solid', b.dataset.picModel === model);
      if (model === 'turbo') stepsRange.value = '8'; else stepsRange.value = '32';
      drawPlate();
    });
  }
  for (const btn of $$('[data-plate]')) {
    btn.addEventListener('click', () => {
      plateIdx = Number(btn.dataset.plate);
      for (const b of $$('[data-plate]')) b.classList.toggle('is-active', Number(b.dataset.plate) === plateIdx);
      drawPlate();
    });
  }
  $('[data-pic-to-film]')?.addEventListener('click', () => activateStudio('film'));
  drawPlate();
})();

// 6C. MUSIC (ACE-Step 1.5 interactive waveform + optional Web Audio preview)
(function musicStudio() {
  const canvas = $('[data-wave-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const playBtn = $('[data-music-play]');
  const titleEl = $('[data-music-title]');
  const statusEl = $('[data-music-status]');
  const TRACKS = [
    { name: 'Late Night Hearth — Warm Analog Tape', notes: [146.83, 220.0, 261.63, 329.63, 349.23], seed: 11 },
    { name: 'Glass Rain Strings — 74 BPM', notes: [164.81, 246.94, 293.66, 369.99, 440.0], seed: 29 },
    { name: 'Obsidian Pulse — 118 BPM', notes: [130.81, 196.0, 233.08, 293.66, 392.0], seed: 47 },
  ];
  let trackIdx = 0;
  let progress = 0.28;
  let playing = false;
  let audioCtx = null;
  let timer = 0;

  function peaks(seed) {
    return Array.from({ length: 112 }, (_, i) => {
      const env = Math.sin((i / 112) * Math.PI);
      const v = Math.abs(Math.sin(i * 0.43 + seed) * 0.55 + Math.cos(i * 0.17 + seed * 2) * 0.45);
      return 0.14 + v * env * 0.82;
    });
  }

  function drawWave() {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const arr = peaks(TRACKS[trackIdx].seed);
    const bw = w / arr.length;
    const ember = isLight() ? '#b85012' : '#f08c4b';
    const muted = isLight() ? 'rgba(36,35,32,0.22)' : 'rgba(228,227,222,0.22)';
    arr.forEach((amp, i) => {
      const x = i * bw + 1;
      const bh = amp * (h - 24);
      const y = (h - bh) / 2;
      ctx.fillStyle = i / arr.length <= progress ? ember : muted;
      ctx.fillRect(x, y, Math.max(2, bw - 2), bh);
    });
    // Playhead
    ctx.fillStyle = isLight() ? '#242320' : '#f5b959';
    ctx.fillRect(progress * w, 6, 2, h - 12);
  }

  function stopAudio() {
    playing = false;
    clearInterval(timer);
    playBtn.textContent = '▶ Listen (Web Audio)';
    statusEl.textContent = 'Paused · Click Listen for a gentle synthesized preview, or click the waveform to scrub.';
  }

  function playChordNote(freq) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, audioCtx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + 0.9);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.92);
    } catch { /* audio unavailable */ }
  }

  playBtn.addEventListener('click', () => {
    if (playing) return stopAudio();
    playing = true;
    playBtn.textContent = '❚❚ Stop preview';
    statusEl.textContent = 'Playing gentle Web Audio preview (real Hearth renders 48 kHz float32 stereo WAV locally).';
    let step = 0;
    playChordNote(TRACKS[trackIdx].notes[0]);
    timer = setInterval(() => {
      progress = (progress + 0.015) % 1;
      drawWave();
      step++;
      if (step % 5 === 0) {
        const notes = TRACKS[trackIdx].notes;
        playChordNote(notes[(step / 5) % notes.length]);
      }
    }, 110);
  });

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    progress = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    drawWave();
  });

  for (const btn of $$('[data-track]')) {
    btn.addEventListener('click', () => {
      stopAudio();
      trackIdx = Number(btn.dataset.track);
      for (const b of $$('[data-track]')) b.classList.toggle('chip-solid', Number(b.dataset.track) === trackIdx);
      titleEl.textContent = TRACKS[trackIdx].name;
      progress = 0.22;
      drawWave();
    });
  }
  document.addEventListener('hearth:theme', drawWave);
  drawWave();
})();

// 6D. VOICE & TALK (Drama 3 Script Director + Half-Duplex Talk Personas)
(function voiceStudio() {
  const ta = $('[data-voice-textarea]');
  const preview = $('[data-voice-preview]');
  if (!ta || !preview) return;

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function updatePreview() {
    let html = escapeHtml(ta.value);
    html = html.replace(/&lt;\|speaker:(\d+)\|&gt;\s*/g, (_, n) => `<br><strong>Speaker ${Number(n) + 1}:</strong> `);
    html = html.replace(/\[([^\]]+)\]/g, '<span class="v-tag">[$1]</span>');
    html = html.replace(/&lt;whisper&gt;(.*?)&lt;\/whisper&gt;/gi, '<span class="v-whisp">“$1” (whispered)</span>');
    preview.innerHTML = html;
  }
  ta.addEventListener('input', updatePreview);
  updatePreview();

  for (const btn of $$('[data-dir-insert]')) {
    btn.addEventListener('click', () => {
      const pos = ta.selectionStart ?? ta.value.length;
      const ins = btn.dataset.dirInsert;
      ta.value = ta.value.slice(0, pos) + ins + ta.value.slice(ta.selectionEnd ?? pos);
      ta.focus();
      ta.setSelectionRange(pos + ins.length, pos + ins.length);
      updatePreview();
    });
  }
  for (const btn of $$('[data-dir-wrap]')) {
    btn.addEventListener('click', () => {
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? start;
      const sel = ta.value.slice(start, end) || 'quiet aside';
      const wrapped = `<whisper>${sel}</whisper>`;
      ta.value = ta.value.slice(0, start) + wrapped + ta.value.slice(end);
      ta.focus();
      updatePreview();
    });
  }

  for (const btn of $$('[data-voice-sub]')) {
    btn.addEventListener('click', () => {
      const sub = btn.dataset.voiceSub;
      for (const b of $$('[data-voice-sub]')) b.classList.toggle('chip-solid', b.dataset.voiceSub === sub);
      for (const p of $$('[data-voice-panel]')) p.classList.toggle('is-active', p.dataset.voicePanel === sub);
    });
  }

  const PERSONAS = {
    chef: { name: 'The grumpy chef', line: '“You rinsed the risotto rice?! Put the wooden spoon down and toast the arborio dry first.”' },
    detective: { name: 'Night-shift detective', line: '“Twelve thousand tokens cached, zero bytes sent off the machine. Open-and-shut case.”' },
    coach: { name: 'Calm coach', line: '“Let’s isolate one bottleneck at a time. What’s the smallest change we can measure today?”' },
  };
  const ring = $('[data-talk-ring]');
  let talkTimer = 0;
  for (const btn of $$('[data-persona]')) {
    btn.addEventListener('click', () => {
      const p = PERSONAS[btn.dataset.persona];
      for (const b of $$('[data-persona]')) b.classList.toggle('chip-solid', b.dataset.persona === btn.dataset.persona);
      $('[data-talk-name]').textContent = p.name;
      $('[data-talk-line]').textContent = p.line;
    });
  }
  $('[data-talk-sim]')?.addEventListener('click', () => {
    ring?.classList.add('is-speaking');
    clearTimeout(talkTimer);
    talkTimer = setTimeout(() => ring?.classList.remove('is-speaking'), 2800);
  });
  $('[data-talk-stop]')?.addEventListener('click', () => {
    clearTimeout(talkTimer);
    ring?.classList.remove('is-speaking');
  });
})();

// 6E. REWRITE (Humanizer 12B streaming demo)
(function rewriteStudio() {
  const draftEl = $('[data-rw-draft]');
  const outEl = $('[data-rw-out]');
  const stateEl = $('[data-rw-state]');
  if (!draftEl || !outEl) return;
  const SAMPLES = [
    {
      draft: 'In this particular release we went ahead and made several improvements to the event stream flushing mechanism so that whenever a user presses Stop, the user interface no longer waits around for WebKit to buffer the final bytes before showing feedback.',
      out: 'Pressing Stop now shows feedback in 3 ms. Hearth flushes quiet SSE bursts with comment lines so WebKit delivers the final bytes immediately instead of waiting for the next heartbeat.',
    },
    {
      draft: 'Basically the reason why we decided to implement a unified memory admission ledger is to make sure that if someone starts a heavy video render while a large chat model is already loaded in RAM, the machine does not run out of wired GPU memory and crash.',
      out: 'One cooperative memory ledger guards every chat model and studio worker. Before a heavy render starts, Hearth checks the GPU wired limit so models never fight for RAM or trigger a panic.',
    },
  ];
  let idx = 0, runId = 0;
  async function runRewrite(animate = true) {
    const id = ++runId;
    const s = SAMPLES[idx];
    draftEl.textContent = s.draft;
    if (!animate || reduced) {
      outEl.textContent = s.out;
      stateEl.textContent = 'Checkpointed · Ready';
      return;
    }
    outEl.textContent = '';
    stateEl.textContent = 'Streaming · Checkpoint 2s';
    for (const w of s.out.split(' ')) {
      if (id !== runId) return;
      outEl.textContent += (outEl.textContent ? ' ' : '') + w;
      await sleep(32);
    }
    stateEl.textContent = 'Checkpointed · Ready';
  }
  for (const btn of $$('[data-rw-sample]')) {
    btn.addEventListener('click', () => {
      idx = Number(btn.dataset.rwSample);
      for (const b of $$('[data-rw-sample]')) b.classList.toggle('chip-solid', Number(b.dataset.rwSample) === idx);
      runRewrite(true);
    });
  }
  $('[data-rw-run]')?.addEventListener('click', () => runRewrite(true));
  runRewrite(false);
})();

// 6F. HEARTH ACADEMY (Interactive Rectified Flow SVG Lab + Local Tutor)
(function academyStudio() {
  const svg = $('[data-lab-svg]');
  const sInput = $('[data-lab-s]');
  const tInput = $('[data-lab-t]');
  if (!svg || !sInput || !tInput) return;

  const shiftFn = (t, s) => (s * t) / (1 + (s - 1) * t);

  function renderLab() {
    const s = Number(sInput.value);
    const t = Number(tInput.value);
    const tp = shiftFn(t, s);
    $('[data-lab-s-val]').textContent = s.toFixed(1);
    $('[data-lab-t-val]').textContent = t.toFixed(2);
    $('[data-lab-tp-val]').textContent = tp.toFixed(2);

    const pad = { l: 42, r: 18, t: 18, b: 30 };
    const W = 420, H = 200;
    const X = (u) => pad.l + u * (W - pad.l - pad.r);
    const Y = (v) => H - pad.b - v * (H - pad.t - pad.b);

    const pathFor = (sh) => {
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        pts.push(`${i === 0 ? 'M' : 'L'}${X(u).toFixed(1)},${Y(shiftFn(u, sh)).toFixed(1)}`);
      }
      return pts.join(' ');
    };

    const gridColor = isLight() ? 'rgba(36,35,32,0.12)' : 'rgba(240,239,234,0.1)';
    const textColor = isLight() ? '#5d5b56' : '#9a9993';
    const accent = isLight() ? '#b85012' : '#f08c4b';
    const refColor = isLight() ? '#2456c0' : '#7eaaff';

    svg.innerHTML = `
      <line x1="${pad.l}" y1="${Y(0)}" x2="${W - pad.r}" y2="${Y(0)}" stroke="${gridColor}" />
      <line x1="${pad.l}" y1="${Y(0.5)}" x2="${W - pad.r}" y2="${Y(0.5)}" stroke="${gridColor}" stroke-dasharray="3 4" />
      <line x1="${pad.l}" y1="${Y(1)}" x2="${W - pad.r}" y2="${Y(1)}" stroke="${gridColor}" />
      <line x1="${X(0)}" y1="${pad.t}" x2="${X(0)}" y2="${H - pad.b}" stroke="${gridColor}" />
      <path d="${pathFor(1)}" fill="none" stroke="${gridColor}" stroke-width="1.2" stroke-dasharray="4 4" />
      <path d="${pathFor(3)}" fill="none" stroke="${refColor}" stroke-width="1.4" opacity="0.65" />
      <path d="${pathFor(s)}" fill="none" stroke="${accent}" stroke-width="2.4" />
      <line x1="${X(t)}" y1="${Y(0)}" x2="${X(t)}" y2="${Y(tp)}" stroke="${accent}" stroke-dasharray="2 3" opacity="0.7" />
      <line x1="${X(0)}" y1="${Y(tp)}" x2="${X(t)}" y2="${Y(tp)}" stroke="${accent}" stroke-dasharray="2 3" opacity="0.7" />
      <circle cx="${X(t)}" cy="${Y(tp)}" r="5" fill="${accent}" />
      <text x="${X(0.5)}" y="${H - 8}" text-anchor="middle" fill="${textColor}" font-size="10" font-family="JetBrains Mono, monospace">Uniform Euler step t ∈ [0, 1]</text>
      <text x="${X(0.62)}" y="${Y(shiftFn(0.62, 3)) + 15}" fill="${refColor}" font-size="10" font-family="JetBrains Mono, monospace">Audio (s=3)</text>
      <text x="${X(0.22)}" y="${Y(shiftFn(0.22, s)) - 8}" fill="${accent}" font-size="10.5" font-family="JetBrains Mono, monospace">Active (s=${s.toFixed(1)})</text>
    `;
  }
  sInput.addEventListener('input', renderLab);
  tInput.addEventListener('input', renderLab);
  document.addEventListener('hearth:theme', renderLab);
  renderLab();

  const tutorMsg = $('[data-tutor-msg]');
  const TUTOR_ANSWERS = {
    hint: 'Hint: High-resolution video latents carry far more spatial redundancy than 1D stereo audio latents. Think about whether a noisy video frame needs more steps spent deciding global layout (near t = 1) or fine texture (near t = 0).',
    full: 'Because video latents span height × width × frames, global structure collapses rapidly at high noise levels. A larger shift (s = 12) warps the schedule to concentrate Euler evaluations near t′ ≈ 1, stabilizing composition and motion first, while lower-dimensional 32 kHz audio only needs s = 3.',
  };
  for (const btn of $$('[data-tutor-ask]')) {
    btn.addEventListener('click', () => {
      tutorMsg.textContent = TUTOR_ANSWERS[btn.dataset.tutorAsk];
    });
  }
})();

/* ── 7. HEARTH FIRSTS (6 Signature Interactive Instruments) ──────────────── */

// 7.1 Replay
(function replay() {
  const FILES = ['src/upload.ts', 'src/retry.ts', 'src/chunk.ts', 'src/api.ts', 'src/config.ts', 'test/upload.test.ts', 'package.json', 'README.md'];
  const STEPS = [
    { say: both('You asked: “Uploads over 10 MB fail with a 413.”', 'Request 1 · “Uploads over 10 MB fail with a 413…”'), read: [], edit: [] },
    { say: both('It read the upload code.', 'Read src/upload.ts · lines 1–120 · 0.20 ms'), read: ['src/upload.ts'], edit: [] },
    { say: both('It searched for “413” in two files.', 'Searched "413" in src · 2 files'), read: ['src/retry.ts'], edit: [] },
    { say: both('It read the retry helper.', 'Read src/retry.ts · lines 1–60'), read: ['src/retry.ts'], edit: [] },
    { say: both('It read the test suite.', 'Read test/upload.test.ts · lines 1–88'), read: ['test/upload.test.ts'], edit: [] },
    { say: both('It edited src/upload.ts (snapshotted).', 'Edited src/upload.ts · +12 −3 · byte rev verified'), read: [], edit: ['src/upload.ts'] },
    { say: both('It ran the upload tests. 14 passed.', 'Ran bun test upload · 14 pass · 2.1s'), read: [], edit: [] },
    { say: both('It closed the ledger. 1 file changed.', 'Answer · Changed 1 file +12 −3 · checks passed'), read: [], edit: [] },
  ];
  const map = $('[data-filemap]'), range = $('[data-replay-range]'), caption = $('[data-replay-caption]'), play = $('[data-replay-play]');
  if (!map) return;
  map.innerHTML = FILES.map((f) => {
    const [dir, name] = f.includes('/') ? [f.slice(0, f.lastIndexOf('/') + 1), f.slice(f.lastIndexOf('/') + 1)] : ['', f];
    return `<div class="file" data-file="${f}"><small>${dir || '&nbsp;'}</small>${name}</div>`;
  }).join('');
  const show = (i) => {
    const read = new Set(), edit = new Set();
    STEPS.slice(0, i + 1).forEach((s) => { s.read.forEach((f) => read.add(f)); s.edit.forEach((f) => edit.add(f)); });
    const now = new Set([...STEPS[i].read, ...STEPS[i].edit]);
    for (const tile of $$('.file', map)) {
      const f = tile.dataset.file;
      tile.classList.toggle('is-edit', edit.has(f));
      tile.classList.toggle('is-read', read.has(f) && !edit.has(f));
      tile.classList.toggle('is-now', now.has(f));
    }
    caption.innerHTML = `<span class="dim">Step ${i + 1} of ${STEPS.length} · </span>${STEPS[i].say}`;
    range.value = String(i);
  };
  let timer = 0;
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = '▶'; };
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (Number(range.value) >= STEPS.length - 1) show(0);
    play.textContent = '❚❚';
    timer = setInterval(() => {
      const next = Number(range.value) + 1;
      if (next >= STEPS.length) return stop();
      show(next);
    }, 900);
  });
  range.addEventListener('input', () => { stop(); show(Number(range.value)); });
  show(0);
  $('#replay')?.addEventListener('revealed', () => { if (!reduced) play.click(); }, { once: true });
})();

// 7.2 Cache Ribbon
(function ribbon() {
  const box = $('[data-ribbon]'), caption = $('[data-cache-caption]');
  if (!box) return;
  const STEPS = [
    { k: 3.8, c: 0, why: 'first request' }, { k: 6.2, c: 0.96 }, { k: 9.1, c: 0.97 }, { k: 12.4, c: 0.98 },
    { k: 14.8, c: 0.98 }, { k: 16.9, c: 0.984 }, { k: 17.6, c: 0.98 }, { k: 18.4, c: 0.98 },
    { k: 7.3, c: 0.22, why: 'compaction' }, { k: 9.4, c: 0.96 }, { k: 11.2, c: 0.97 }, { k: 13.5, c: 0.984 },
  ];
  const max = Math.max(...STEPS.map((s) => s.k));
  const WHY = {
    'first request': both('first request has nothing cached yet.', 'first request — cold KV prefix.'),
    compaction: both('history was compacted to free context space.', 'compaction rewrote older turns; prefix hash changed.'),
  };
  box.innerHTML = STEPS.map((s, i) => `<button type="button" class="bar${s.why ? ' is-break' : ''}" ${s.why ? `data-break="${s.why}"` : ''} data-i="${i}" aria-label="Step ${i + 1}: ${s.k}k tokens, ${(s.c * 100).toFixed(1)}% cached"><span class="cached" style="height:${s.c * 100}%"></span><span class="fresh" style="height:${(1 - s.c) * 100}%"></span></button>`).join('');
  const describe = (i) => {
    const s = STEPS[i];
    const lead = `<span class="dim">Step ${i + 1} · </span>${s.k.toFixed(1)}k tokens · <b>${(s.c * 100).toFixed(1)}% reused</b>`;
    caption.innerHTML = s.why
      ? `${lead}<br><span class="ember-ink">Cache broke: ${WHY[s.why]}</span>`
      : `${lead}<br><span class="dim">${both('Fast: only new tokens were processed.', 'Prefix hit — 196 ms prefill vs 14.7 s uncached.')}</span>`;
  };
  for (const bar of $$('.bar', box)) {
    bar.addEventListener('pointerenter', () => describe(Number(bar.dataset.i)));
    bar.addEventListener('focus', () => describe(Number(bar.dataset.i)));
  }
  $('#cache')?.addEventListener('revealed', () => {
    $$('.bar', box).forEach((bar, i) => setTimeout(() => { bar.style.height = `${(STEPS[i].k / max) * 100}%`; }, reduced ? 0 : i * 60));
    setTimeout(() => describe(5), reduced ? 0 : 1200);
  }, { once: true });
})();

// 7.3 Blind-Edit Lens
(function lens() {
  const button = $('[data-lens-toggle]'), lensBox = $('[data-lens]');
  if (!button || !lensBox) return;
  const scan = () => { lensBox.classList.remove('scanning'); void lensBox.offsetWidth; lensBox.classList.add('scanning'); };
  $('#lens')?.addEventListener('revealed', () => setTimeout(scan, 350), { once: true });
  button.addEventListener('click', () => {
    scan();
    const on = !lensBox.classList.contains('show');
    lensBox.classList.toggle('show', on);
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Hide what it read' : 'Show what it read';
  });
})();

// 7.4 Try in a Copy First
(function tryInCopy() {
  const log = $('[data-copy-log]'), tryButton = $('[data-copy-try]'), allow = $('[data-copy-allow]'), deny = $('[data-copy-deny]'), stage = $('[data-copy-stage]');
  if (!tryButton || !stage) return;
  const stageTo = () => {
    const box = $('.cs-box', stage).getBoundingClientRect();
    const from = $('.cs-project', stage).getBoundingClientRect();
    stage.style.setProperty('--to', `${box.left - from.left + 14}px`);
  };
  const setStage = (...names) => { stage.classList.remove('is-cloning', 'is-sealed', 'is-running', 'is-done'); stage.classList.add(...names); };
  let busy = false;
  const add = (html, cls = '') => log.insertAdjacentHTML('beforeend', `<li class="${cls}">${html}</li>`);
  tryButton.addEventListener('click', async () => {
    if (busy) return;
    busy = true; tryButton.disabled = true; log.innerHTML = '';
    stageTo(); setStage('is-cloning');
    add(`<span class="k">⧉</span><span>${both('Cloned your project instantly', 'Copy-on-write clone in 0.2 s (1,284 files)')}</span>`);
    await sleep(reduced ? 0 : 950);
    setStage('is-cloning', 'is-sealed');
    add(`<span class="k">◇</span><span>${both('Sealed off: no network, no other apps', 'Host-verified deny-by-default macOS sandbox')}</span>`);
    await sleep(reduced ? 0 : 1050);
    setStage('is-cloning', 'is-sealed', 'is-running');
    add(`<span class="k">›</span><span>${both('Ran in the throwaway copy (3.4 s)', 'Ran <code>npx eslint src --fix</code> · exit 0 · content hash diff')}</span>`);
    await sleep(reduced ? 0 : 1100);
    setStage('is-cloning', 'is-sealed', 'is-done');
    const r = $('.cs-box', stage).getBoundingClientRect();
    window.FX?.burst(r.left + 40, r.bottom - 14, 16, 0.7);
    add(`<span class="k">=</span><span><b>Would change 3 files.</b> Your real project is untouched.<span class="mini-diff">src/upload.ts   <em class="add">+2</em> <em class="del">−2</em>\nsrc/retry.ts    <em class="add">+1</em> <em class="del">−1</em>\nsrc/api.ts      <em class="add">+3</em> <em class="del">−3</em></span></span>`, 'result');
    busy = false;
  });
  const decide = (ok) => {
    log.querySelector('.decision')?.remove();
    add(`<span class="k">${ok ? '✓' : '×'}</span><span class="verdict ${ok ? '' : 'no'}">${ok ? 'Allowed — ran on your project with undo snapshots saved.' : 'Denied — nothing ran on your project.'}</span>`, 'decision');
    tryButton.disabled = false;
  };
  allow.addEventListener('click', () => decide(true));
  deny.addEventListener('click', () => decide(false));
})();

// 7.5 Chat Blame
(function blame() {
  const box = $('[data-blame-lines]'), caption = $('[data-blame-caption]'), reply = $('[data-blame-reply]');
  if (!box) return;
  const REQUESTS = {
    2: { title: 'Uploads over 10 MB fail with a 413', said: 'Uploads now use 5 MB chunks and halve once on HTTP 413 before stopping.' },
    3: { title: 'Only retry network errors', said: 'Retries now stop on permanent 4xx status codes and wait with exponential backoff.' },
  };
  const k = (s) => `<span class="kw">${s}</span>`, s = (t) => `<span class="s">${t}</span>`, n = (t) => `<span class="n">${t}</span>`;
  const LINES = [
    [`${k('import')} { sleep, backoff } ${k('from')} ${s("'./time'")};`, 0],
    [`${k('export const')} MB = ${n('1024')} * ${n('1024')};`, 0],
    [`${k('export const')} DEFAULT_CHUNK = ${n('5')} * MB;`, 2],
    [`${k('export async function')} upload(file: Blob, opts: Options = {}) {`, 0],
    [`  ${k('let')} chunk = opts.chunk ?? DEFAULT_CHUNK;`, 2],
    [`  ${k('for')} (${k('let')} i = ${n('0')}; i &lt; MAX_TRIES; i++) {`, 0],
    [`    ${k('const')} res = ${k('await')} send(file, chunk);`, 0],
    [`    ${k('if')} (res.status === ${n('413')} &amp;&amp; chunk &gt; MB) { chunk /= ${n('2')}; ${k('continue')}; }`, 2],
    [`    ${k('if')} (res.ok || !retryable(res)) ${k('return')} res;`, 3],
    [`    ${k('await')} sleep(backoff(i));`, 3],
    ['  }', 0],
    ['}', 0],
  ];
  box.innerHTML = LINES.map(([code, req], i) => `<div class="eline" data-req="${req}" data-line="${i + 1}"><span class="no">${i + 1}</span><span class="gut">${req ? `<i title="Written by request ${req}"></i>` : ''}</span><span class="code">${code}</span></div>`).join('');
  const light = (req) => { for (const l of $$('.eline', box)) l.classList.toggle('is-lit', !!req && l.dataset.req === String(req)); };
  for (const l of $$('.eline', box)) {
    const req = Number(l.dataset.req);
    if (!req) continue;
    l.addEventListener('pointerenter', () => { caption.innerHTML = `<span class="dim">Line ${l.dataset.line} · </span>written by <b>request ${req}</b> — “${REQUESTS[req].title}”`; light(req); });
    l.addEventListener('pointerleave', () => light(Number(reply.dataset.req) || 0));
    l.addEventListener('click', () => {
      reply.hidden = false;
      reply.dataset.req = String(req);
      reply.innerHTML = `<b>Request ${req}</b> · ${REQUESTS[req].title}<p>${REQUESTS[req].said}</p>`;
      light(req);
    });
  }
})();

// 7.6 Flash Context Hibernation
(function hibernation() {
  const STEPS = [
    { title: 'Active Chat · 58,400 tokens in KV cache', ram: '102.4 / 128 GB GPU', flash: 80, h3: 0, saved: false, disk: 'Slot live in unified RAM · No disk snapshot active' },
    { title: 'Flash Hibernated · Rendering MiniMax H3 Film', ram: '51.2 / 128 GB GPU', flash: 0, h3: 48, saved: true, disk: 'Saved to ~/.hearth/hibernation/ · SHA-256 verified · 58.4k KV preserved' },
    { title: 'Flash Restored · 0 Tokens Reread', ram: '102.4 / 128 GB GPU', flash: 80, h3: 0, saved: true, disk: 'Restored native KV + recurrent checkpoint from disk · Ready for next turn' },
  ];
  const disk = $('[data-hib-disk]');
  for (const btn of $$('[data-hib-step]')) {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.hibStep);
      const st = STEPS[idx];
      for (const b of $$('[data-hib-step]')) b.classList.toggle('chip-solid', Number(b.dataset.hibStep) === idx);
      $('[data-hib-title]').textContent = st.title;
      $('[data-hib-ram]').textContent = st.ram;
      $('[data-hib-flash]').style.width = `${st.flash}%`;
      $('[data-hib-h3]').style.width = `${st.h3}%`;
      $('[data-hib-disk-text]').textContent = st.disk;
      disk?.classList.toggle('is-saved', st.saved);
    });
  }
})();

/* ── 8. APPLE SILICON RAM FIT SIMULATOR (1 square = 1 GB) ────────────────── */
(function ramFitSim() {
  const root = $('[data-ram-sim]');
  if (!root) return;
  const MODELS = {
    qwen4b: { name: 'Qwen3-4B-Thinking (Q4_K_M)', weights: 2.5, mmproj: 0.4, kvPer32k: 1.4, overhead: 1.1 },
    inkling26b: { name: 'Inkling 2 Mini 26B (Q6_K + DSpark)', weights: 23.6, mmproj: 1.1, kvPer32k: 3.2, overhead: 2.4 },
    h3: { name: 'MiniMax H3 Video DiT (a8g32 partition)', weights: 37.3, mmproj: 5.8, kvPer32k: 1.8, overhead: 6.4 },
    flash: { name: 'Qwen3.8-Flash-Next (Q5_K_M)', weights: 96.0, mmproj: 2.8, kvPer32k: 4.5, overhead: 3.5 },
  };
  let macGb = 128;
  let modelId = 'inkling26b';
  let ctx = 131072;
  const mmCheck = $('[data-sim-mmproj]', root);
  const resCheck = $('[data-sim-resident]', root);

  function render() {
    const m = MODELS[modelId];
    const limitGb = Math.round(macGb * 0.75);
    const sysGb = Math.max(6, Math.round(macGb * 0.11));
    const resGb = resCheck.checked ? 18 : 0;
    const weightsGb = m.weights + (mmCheck.checked ? m.mmproj : 0);
    const kvGb = m.kvPer32k * (ctx / 32768);
    const ovGb = m.overhead;
    const neededGb = weightsGb + kvGb + ovGb;
    const totalWired = sysGb + resGb + neededGb;

    const verdictEl = $('[data-sim-verdict]', root);
    const totalsEl = $('[data-sim-totals]', root);
    const detailEl = $('[data-sim-detail]', root);
    verdictEl.classList.remove('is-warn', 'is-fail');

    if (totalWired <= limitGb * 0.85) {
      verdictEl.textContent = 'Fits comfortably';
      detailEl.textContent = `${m.name} at ${(ctx / 1024).toFixed(0)}K context leaves ${(limitGb - totalWired).toFixed(1)} GB GPU headroom under macOS’s ${limitGb} GB wired ceiling.`;
    } else if (totalWired <= limitGb) {
      verdictEl.textContent = 'Tight fit — watch pressure';
      verdictEl.classList.add('is-warn');
      detailEl.textContent = `Fits inside the ${limitGb} GB GPU ceiling with ${(limitGb - totalWired).toFixed(1)} GB left. Hearth’s MemoryLedger will pause studio renders while loaded.`;
    } else if (resGb > 0 && totalWired - resGb <= limitGb) {
      verdictEl.textContent = 'Unload resident model first';
      verdictEl.classList.add('is-warn');
      detailEl.textContent = `Exceeds ${limitGb} GB ceiling by ${(totalWired - limitGb).toFixed(1)} GB while the 18 GB model stays loaded. Click “Turn off idle models” to make room.`;
    } else {
      verdictEl.textContent = 'Exceeds GPU wired limit';
      verdictEl.classList.add('is-fail');
      detailEl.textContent = `Requires ${totalWired.toFixed(1)} GB wired (${neededGb.toFixed(1)} GB model + ${sysGb} GB macOS) vs ${limitGb} GB ceiling. Lower context window or choose a smaller quant.`;
    }

    totalsEl.textContent = `${neededGb.toFixed(1)} GB model · ${limitGb} GB GPU limit`;

    // Stacked bar
    const track = $('[data-sim-track]', root);
    const limitLine = $('[data-sim-limit]', root);
    const pct = (gb) => Math.min(100, (gb / macGb) * 100);
    const overGb = Math.max(0, totalWired - limitGb);
    const fitNeeded = Math.max(0, neededGb - overGb);
    const ratio = neededGb > 0 ? fitNeeded / neededGb : 0;
    track.innerHTML = `
      <div class="fit-seg" style="width:${pct(sysGb)}%;background:var(--ink-4)"></div>
      ${resGb ? `<div class="fit-seg" style="width:${pct(resGb)}%;background:var(--chart-m2)"></div>` : ''}
      <div class="fit-seg" style="width:${pct(weightsGb * ratio)}%;background:var(--ember-accent)"></div>
      <div class="fit-seg" style="width:${pct(kvGb * ratio)}%;background:var(--read)"></div>
      <div class="fit-seg" style="width:${pct(ovGb * ratio)}%;background:var(--chart-m3)"></div>
      ${overGb ? `<div class="fit-seg" style="width:${pct(Math.min(overGb, macGb - limitGb))}%;background:var(--fail)"></div>` : ''}
    `;
    limitLine.style.left = `${Math.min(98, pct(limitGb))}%`;

    // Exact 1-square-per-GB unified memory grid
    const grid = $('[data-sim-grid]', root);
    $('[data-sim-scale]', root).textContent = `${macGb} squares = ${macGb} GB`;
    const cSys = Math.round(sysGb);
    const cRes = Math.round(resGb);
    const cW = Math.round(weightsGb);
    const cKv = Math.round(kvGb);
    const cOv = Math.round(ovGb);
    const cols = macGb <= 32 ? 8 : macGb <= 64 ? 16 : macGb <= 128 ? 16 : 24;
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    let html = '';
    for (let i = 0; i < macGb; i++) {
      let color = 'var(--page)';
      if (i < cSys) color = 'var(--ink-4)';
      else if (i < cSys + cRes) color = 'var(--chart-m2)';
      else if (i < cSys + cRes + cW) color = i >= limitGb ? 'var(--fail)' : 'var(--ember-accent)';
      else if (i < cSys + cRes + cW + cKv) color = i >= limitGb ? 'var(--fail)' : 'var(--read)';
      else if (i < cSys + cRes + cW + cKv + cOv) color = i >= limitGb ? 'var(--fail)' : 'var(--chart-m3)';
      const cls = i >= limitGb ? 'gb-sq is-beyond' : 'gb-sq';
      html += `<span class="${cls}" style="background:${color}"></span>`;
    }
    grid.innerHTML = html;
  }

  for (const btn of $$('[data-mac]', root)) {
    btn.addEventListener('click', () => {
      macGb = Number(btn.dataset.mac);
      for (const b of $$('[data-mac]', root)) b.classList.toggle('chip-solid', Number(b.dataset.mac) === macGb);
      render();
    });
  }
  for (const btn of $$('[data-model]', root)) {
    btn.addEventListener('click', () => {
      modelId = btn.dataset.model;
      for (const b of $$('[data-model]', root)) b.classList.toggle('chip-solid', b.dataset.model === modelId);
      render();
    });
  }
  for (const btn of $$('[data-ctx]', root)) {
    btn.addEventListener('click', () => {
      ctx = Number(btn.dataset.ctx);
      for (const b of $$('[data-ctx]', root)) b.classList.toggle('chip-solid', Number(b.dataset.ctx) === ctx);
      render();
    });
  }
  mmCheck.addEventListener('change', render);
  resCheck.addEventListener('change', render);
  render();
})();

/* ── 9. HEARTH FOR IPHONE INTERACTIVE MOCKUP ─────────────────────────────── */
(function iphoneDemo() {
  for (const tab of $$('[data-ios-tab]')) {
    tab.addEventListener('click', () => {
      const id = tab.dataset.iosTab;
      for (const b of $$('[data-ios-tab]')) b.classList.toggle('is-active', b.dataset.iosTab === id);
      for (const p of $$('[data-ios-pane]')) p.classList.toggle('is-active', p.dataset.iosPane === id);
    });
  }

  const card = $('[data-ios-approval-card]');
  const badge = $('[data-ios-badge]');
  for (const btn of $$('[data-ios-decide]')) {
    btn.addEventListener('click', () => {
      const ok = btn.dataset.iosDecide === 'allow';
      card.innerHTML = `
        <div class="ios-card-top"><span class="${ok ? 'ios-dot-ok' : 'ios-dot-warn'}"></span><strong>${ok ? 'Approved from iPhone' : 'Denied from iPhone'}</strong></div>
        <p class="ios-note" style="margin-top:6px">${ok ? 'Sent over Tailscale to M5 Max · Undo snapshot saved before execution.' : 'Command blocked on Mac · Agent notified to try another path.'}</p>
        <button type="button" class="ios-btn" data-ios-reset style="width:100%">Simulate another approval</button>`;
      card.classList.add('is-quiet');
      if (badge) badge.textContent = '0 pending';
      const r = card.getBoundingClientRect();
      if (ok) window.FX?.burst(r.left + r.width / 2, r.top + 20, 18, 0.8);
      $('[data-ios-reset]', card)?.addEventListener('click', () => { location.hash = '#iphone'; resetApproval(); });
    });
  }
  function resetApproval() {
    card.classList.remove('is-quiet');
    if (badge) badge.textContent = '1 pending';
    card.innerHTML = `
      <div class="ios-card-top"><span class="ios-dot-warn"></span><strong>Rename config keys</strong></div>
      <code class="ios-cmd">mv config/*.json config/legacy/</code>
      <p class="ios-note">uploads-service · Medium risk · Undo snapshot ready</p>
      <div class="ios-btns">
        <button type="button" class="ios-btn" data-ios-decide="deny">Deny</button>
        <button type="button" class="ios-btn is-solid" data-ios-decide="allow">Allow on Mac</button>
      </div>`;
    for (const b of $$('[data-ios-decide]', card)) {
      b.addEventListener('click', () => {
        const ok = b.dataset.iosDecide === 'allow';
        card.innerHTML = `<div class="ios-card-top"><span class="${ok ? 'ios-dot-ok' : 'ios-dot-warn'}"></span><strong>${ok ? 'Approved from iPhone' : 'Denied from iPhone'}</strong></div><p class="ios-note" style="margin-top:6px">${ok ? 'Executed over Tailscale on M5 Max.' : 'Denied on Mac.'}</p><button type="button" class="ios-btn" data-ios-reset style="width:100%">Reset demo</button>`;
        if (badge) badge.textContent = '0 pending';
        $('[data-ios-reset]', card)?.addEventListener('click', resetApproval);
      });
    }
  }

  for (const btn of $$('[data-ios-model-toggle]')) {
    btn.addEventListener('click', () => {
      for (const b of $$('[data-ios-model-toggle]')) {
        const on = b === btn;
        b.classList.toggle('chip-solid', on);
        b.textContent = on ? 'Active' : 'Start';
      }
    });
  }

  const qrSvg = $('[data-ios-qr]');
  let qrSeed = 7317;
  function drawQR() {
    if (!qrSvg) return;
    let s = qrSeed;
    const rand = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
    let rects = '';
    for (let y = 0; y < 11; y++) {
      for (let x = 0; x < 11; x++) {
        const corner = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
        const on = corner ? !((x === 1 && y === 1) || (x === 9 && y === 1) || (x === 1 && y === 9)) : rand() > 0.48;
        if (on) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#111114"/>`;
      }
    }
    qrSvg.innerHTML = rects;
  }
  drawQR();
  $('[data-ios-regen]')?.addEventListener('click', () => {
    qrSeed += 913;
    drawQR();
    $('[data-ios-qr-note]').textContent = 'Rotated! Fresh single-use token · expires in 05:00 · Mac stores SHA-256 hash only.';
  });
})();

/* ── 10. MEASURED NUMBERS TABS & PAIRED LATENCY BARS ─────────────────────── */
(function measuredNumbers() {
  for (const tab of $$('[data-num-tab]')) {
    tab.addEventListener('click', () => {
      const id = tab.dataset.numTab;
      for (const b of $$('[data-num-tab]')) b.setAttribute('aria-selected', String(b.dataset.numTab === id));
      for (const p of $$('[data-num-panel]')) p.classList.toggle('is-active', p.dataset.numPanel === id);
    });
  }

  const LATENCIES = [
    ['Project file read', '250-file TS fixture · retained I/O worker', '25.0 ms', '0.20 ms', '125×', 100, 3],
    ['MiniCPM stream parser', '8,192 deltas · 333 KB streamed reply', '1,867 ms', '7.17 ms', '260×', 100, 2],
    ['SSE reconnect replay', '400 reconnects · 10,000 retained frames', '68.3 ms', '0.29 ms', '240×', 100, 2],
    ['Stop → visible feedback', 'Packaged WKWebView · cold p95 5.4 s → 5 ms', '32.5 ms', '3.0 ms', '11×', 100, 9],
    ['Reply end → Send back', 'SSE comment flush · p95 8.7 s → 36 ms', '332 ms', '18.0 ms', '18×', 100, 6],
    ['WAV waveform peaks', '230 MB stereo WAV first response', '58.7 ms', '0.042 ms', '1,400×', 100, 1.5],
    ['16.9k repeated-prefix prefill', 'ollama/qwen3:4b · 98.4% KV cache reuse', '14.7 s', '196 ms', '75×', 100, 2.5],
  ];
  const box = $('[data-latency-bars]');
  if (!box) return;
  box.innerHTML = LATENCIES.map(([name, note, before, after, mult, bw, aw]) => `
    <div class="lat-row">
      <span class="lat-name">${name}<small>${note}</small></span>
      <span class="lat-track">
        <span class="lat-before" data-w="${bw}"></span>
        <span class="lat-after" data-w="${aw}"></span>
      </span>
      <span class="lat-vals tabular">${before} → <b>${after}</b> <small>(${mult})</small></span>
    </div>`).join('');

  const panel = $('[data-num-panel="latency"]');
  panel?.addEventListener('revealed', () => {
    for (const bar of $$('[data-w]', box)) bar.style.width = `${bar.dataset.w}%`;
  }, { once: true });
})();

/* ── 11. REAL ⌘K COMMAND PALETTE & KEYBOARD SHORTCUTS ────────────────────── */
(function paletteAndKeys() {
  const backdrop = $('[data-palette]');
  const input = $('[data-palette-input]');
  const list = $('[data-palette-list]');
  if (!backdrop || !input || !list) return;

  const ITEMS = [
    { label: 'Switch Obsidian / Warm Paper theme', note: '⌘⇧L', run: () => toggleTheme() },
    { label: 'Switch Simple / Developer mode', note: '⌘⇧M', run: () => toggleMode() },
    { label: 'Atelier · Code workspace', note: '#workspace', run: () => { switchAtelierView('code'); $('#workspace').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); } },
    { label: 'Atelier · Days 24-hour record & Desk', note: '⌘⇧H', run: () => { switchAtelierView('days'); $('#workspace').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); } },
    { label: 'Atelier · Models & Hardware switchboard', note: 'Models', run: () => { switchAtelierView('models'); $('#workspace').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); } },
    { label: 'Atelier · Profile analytics', note: 'Profile', run: () => { switchAtelierView('profile'); $('#workspace').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); } },
    { label: 'Studio · Film & Video (MiniMax H3)', note: '⌘6', run: () => activateStudio('film', true) },
    { label: 'Studio · Pictures (Qwen Image 2.1)', note: '⌘3', run: () => activateStudio('pictures', true) },
    { label: 'Studio · Music (ACE-Step 1.5 XL)', note: '⌘4', run: () => activateStudio('music', true) },
    { label: 'Studio · Voice & Talk (Drama 3)', note: '⌘5', run: () => activateStudio('voice', true) },
    { label: 'Studio · Rewrite (Humanizer 12B)', note: '⌘7', run: () => activateStudio('rewrite', true) },
    { label: 'Hearth Academy · Book, Labs & Local Tutor', note: 'Academy', run: () => activateStudio('academy', true) },
    { label: 'Hearth Firsts · Replay, Cache, Blind-Edit, Hibernation', note: '#firsts', run: () => $('#firsts').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) },
    { label: 'Apple Silicon · Interactive RAM Fit Simulator', note: '#silicon', run: () => $('#silicon').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) },
    { label: 'Hearth for iPhone & Encrypted Sidecar', note: '#iphone', run: () => $('#iphone').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) },
    { label: 'Measured Numbers & Honest Benchmark', note: '#numbers', run: () => $('#numbers').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) },
  ];

  let filtered = ITEMS;
  let sel = 0;

  function renderList() {
    const q = input.value.trim().toLowerCase();
    filtered = q ? ITEMS.filter((it) => `${it.label} ${it.note}`.toLowerCase().includes(q)) : ITEMS;
    sel = Math.min(sel, Math.max(0, filtered.length - 1));
    list.innerHTML = filtered.length
      ? filtered.map((it, i) => `<li class="palette-item${i === sel ? ' is-selected' : ''}" data-pidx="${i}" role="option"><span>${it.label}</span><small>${it.note}</small></li>`).join('')
      : '<li class="palette-item"><span class="dim">No matching destination</span></li>';
    for (const li of $$('[data-pidx]', list)) {
      li.addEventListener('click', () => choose(Number(li.dataset.pidx)));
    }
  }
  function openPalette() {
    backdrop.hidden = false;
    input.value = '';
    sel = 0;
    renderList();
    setTimeout(() => input.focus(), 10);
  }
  function closePalette() {
    backdrop.hidden = true;
  }
  function choose(i) {
    const item = filtered[i];
    closePalette();
    item?.run();
  }

  for (const btn of $$('[data-open-palette]')) btn.addEventListener('click', openPalette);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closePalette(); });
  input.addEventListener('input', () => { sel = 0; renderList(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, filtered.length); renderList(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length); renderList(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
  });

  // Keyboard cards + global shortcuts
  const pressCard = (key) => {
    const card = $(`.key[data-key="${CSS.escape(key)}"]`);
    if (!card) return;
    card.classList.remove('is-pressed');
    void card.offsetWidth;
    card.classList.add('is-pressed');
    const r = card.getBoundingClientRect();
    window.FX?.burst(r.left + 38, r.top + 26, 20, 0.85);
    clearTimeout(card._t);
    card._t = setTimeout(() => card.classList.remove('is-pressed'), 850);
  };

  for (const card of $$('.key')) {
    card.addEventListener('click', () => {
      const k = card.dataset.key;
      pressCard(k);
      if (k === 'k') openPalette();
      if (k === 'M') toggleMode();
      if (k === 'L') toggleTheme();
      if (k === 'H') { switchAtelierView('days'); $('#workspace').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }
    });
  }

  document.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (!backdrop.hidden && e.key === 'Escape') { e.preventDefault(); closePalette(); return; }
    if (mod && !e.shiftKey && key === 'k') { e.preventDefault(); pressCard('k'); backdrop.hidden ? openPalette() : closePalette(); return; }
    if (mod && e.shiftKey && key === 'm') { e.preventDefault(); pressCard('M'); toggleMode(); return; }
    if (mod && e.shiftKey && key === 'l') { e.preventDefault(); pressCard('L'); toggleTheme(); return; }
    if (mod && e.shiftKey && key === 'h') { e.preventDefault(); pressCard('H'); switchAtelierView('days'); $('#workspace').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); return; }
    if (typing) return;
    if (mod && key === '/') { e.preventDefault(); pressCard('/'); $('#keys').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }
    else if (mod && key === '.') { e.preventDefault(); pressCard('.'); }
    else if (e.key === 'Escape') pressCard('.');
    else if (key === 'y' || key === 'n') pressCard('y');
  });
})();
