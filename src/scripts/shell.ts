const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const get = (key: string) => {
  try { return localStorage.getItem(`terminal.${key}`); } catch { return null; }
};
function set(key: string, value: string) {
  try { localStorage.setItem(`terminal.${key}`, value); } catch { /* The preference still applies to this page. */ }
}

const root = document.documentElement;
const widgets = all('[data-enhanced]');
widgets.forEach((element) => { element.hidden = false; });
function syncTheme() {
  const light = root.dataset.theme === 'light';
  all('[data-theme-toggle]').forEach((button) => button.setAttribute('aria-pressed', String(light)));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f5f3ee' : '#171923');
}
syncTheme();

let audio: AudioContext | undefined;
let output: GainNode | undefined;
let lastClick = -Infinity;
let sound = get('sound') === 'on';
function syncSound() {
  all('[data-sound-toggle]').forEach((button) => button.setAttribute('aria-pressed', String(sound)));
  if (output && audio) output.gain.setValueAtTime(sound ? 1 : 0, audio.currentTime);
}
syncSound();
function audioForGesture() {
  if (!audio) {
    audio = new AudioContext();
    output = audio.createGain();
    output.connect(audio.destination);
  }
  return audio;
}

function unlockAudio(event: Event) {
  if (!event.isTrusted || !sound || !window.AudioContext) return;
  try {
    const context = audioForGesture();
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch { /* Audio can be blocked on this device. */ }
}
document.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse') unlockAudio(event);
});
document.addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'mouse') unlockAudio(event);
});
document.addEventListener('keydown', (event) => {
  if (!event.isComposing && !event.repeat && event.key !== 'Escape') unlockAudio(event);
});

function tick(gesture: boolean) {
  if (!sound || performance.now() - lastClick < 100 || !window.AudioContext) return;
  try {
    const context = gesture ? audioForGesture() : audio;
    const target = output;
    if (!context || !target) return;
    if (context.state !== 'running') {
      if (gesture) void context.resume().then(() => tick(false)).catch(() => {});
      return;
    }
    lastClick = performance.now();
    const frames = Math.round(context.sampleRate * .031);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < frames; index += 1) {
      const t = index / frames;
      samples[index] = (Math.random() * 2 - 1) * Math.min(t * 48, 1) * Math.exp(-t * 10) * .045;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(target);
    source.start();
  } catch { /* Audio can be blocked on this device. */ }
}

let active: HTMLDialogElement | undefined;
let invoker: HTMLElement | null = null;
const commands = document.querySelector<HTMLDialogElement>('#commands')!;
const commandQuery = document.querySelector<HTMLInputElement>('#command-query')!;
const search = document.querySelector<HTMLDialogElement>('#search')!;
const query = document.querySelector<HTMLInputElement>('#site-query')!;
const results = search.querySelector<HTMLUListElement>('[data-search-results]')!;
const searchStatus = search.querySelector<HTMLElement>('[data-search-status]')!;
const singleKeys = document.querySelector<HTMLInputElement>('[data-single-keys]')!;
singleKeys.checked = get('singleKeys') === 'on';
singleKeys.addEventListener('change', () => set('singleKeys', singleKeys.checked ? 'on' : 'off'));

interface SearchModule {
  init(): Promise<void>;
  options(options: { baseUrl: string }): Promise<void>;
  search(query: string): Promise<{ results: { data(): Promise<{ url: string; meta: { title: string }; excerpt: string }> }[] }>;
}

let index: Promise<SearchModule> | undefined;
let sequence = 0;
async function loadIndex() {
  const moduleUrl = search.dataset.index!;
  const module: SearchModule = await import(/* @vite-ignore */ moduleUrl);
  await module.options({ baseUrl: search.dataset.base! });
  await module.init();
  return module;
}
function warmSearch() {
  index ??= loadIndex().catch(() => {
    index = undefined;
    throw new Error('Search index unavailable');
  });
  return index;
}

function openDialog(id: string) {
  const target = document.getElementById(id);
  if (!(target instanceof HTMLDialogElement) || target.open) return;
  if (active) active.close();
  else invoker = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  active = target;
  target.showModal();
  if (id === 'search') void warmSearch().catch(() => {
    if (search.open && !query.value) searchStatus.textContent = 'Search is available in a built preview.';
  });
}
for (const dialog of [commands, search, document.querySelector<HTMLDialogElement>('#help')!]) {
  dialog.addEventListener('close', () => {
    if (active !== dialog || dialog.open) return;
    active = undefined;
    invoker?.focus();
    invoker = null;
  });
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest<HTMLElement>('a, button');
  if (!control) return;
  if (control.hasAttribute('data-theme-toggle')) {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    set('theme', root.dataset.theme);
    syncTheme();
  }
  if (control.hasAttribute('data-sound-toggle')) {
    sound = !sound;
    set('sound', sound ? 'on' : 'off');
    syncSound();
  }
  if (event.isTrusted) tick(true);
  if (control.dataset.dialog) openDialog(control.dataset.dialog);
  if (control.hasAttribute('data-close')) control.closest('dialog')?.close();
});
document.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover)').matches || !(event.target instanceof Element)) return;
  const button = event.target.closest('.tabs a, button, .action');
  if (button && !(event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) tick(false);
});

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.isComposing || event.repeat || document.querySelector('dialog[open]') ||
      window.getSelection()?.toString()) return;
  if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]')) return;
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openDialog('commands');
  } else if (singleKeys.checked && !event.ctrlKey && !event.metaKey && !event.altKey) {
    if (event.key === '/' || event.key === '?') {
      event.preventDefault();
      openDialog(event.key === '/' ? 'search' : 'help');
    }
  }
});

commandQuery.addEventListener('input', () => {
  let matches = 0;
  const value = commandQuery.value.toLowerCase().trim();
  commands.querySelectorAll<HTMLElement>('[data-command-list] li').forEach((item) => {
    item.hidden = !item.textContent?.toLowerCase().includes(value);
    if (!item.hidden) matches += 1;
  });
  commands.querySelector<HTMLElement>('[data-command-empty]')!.hidden = matches > 0;
});

let searchTimer: ReturnType<typeof setTimeout>;
query.addEventListener('input', () => {
  const request = ++sequence;
  clearTimeout(searchTimer);
  const term = query.value.trim();
  results.replaceChildren();
  searchStatus.textContent = term ? 'Searching…' : 'Enter a search term.';
  if (!term) return;
  searchTimer = setTimeout(async () => {
    try {
      const pagefind = await warmSearch();
      const response = await pagefind.search(term);
      const matches = await Promise.all(response.results.slice(0, 20).map((result) => result.data()));
      if (request !== sequence) return;
      for (const match of matches) {
        const destination = new URL(match.url, location.href);
        if (destination.origin !== location.origin) continue;
        const row = document.createElement('li');
        const anchor = document.createElement('a');
        anchor.href = destination.href;
        anchor.textContent = match.meta.title || destination.pathname;
        const excerpt = document.createElement('p');
        const parsed = new DOMParser().parseFromString(match.excerpt, 'text/html');
        excerpt.textContent = parsed.body.textContent;
        row.append(anchor, excerpt);
        results.append(row);
      }
      searchStatus.textContent = matches.length ? `Showing ${results.children.length} of ${response.results.length} results.` : 'No matching pages.';
    } catch {
      if (request === sequence) searchStatus.textContent = 'Search is unavailable. Try browsing a section from the menu.';
    }
  }, 160);
});

for (const [dialog, input] of [[commands, commandQuery], [search, query]] as const) {
  dialog.addEventListener('keydown', (event) => {
    if (event.isComposing || !['ArrowUp', 'ArrowDown', 'Enter'].includes(event.key)) return;
    const choices = [...dialog.querySelectorAll<HTMLElement>('.command-list li:not([hidden]) :is(a,button)')];
    if (!choices.length) return;
    const current = choices.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Enter' && document.activeElement === input) {
      event.preventDefault();
      choices[0].click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (current < 0 && document.activeElement !== input) return;
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? current + 1 : current - 1;
      if (next < 0) input.focus();
      else choices[next % choices.length].focus();
    }
  });
}

const clock = document.querySelector<HTMLElement>('[data-clock]');
if (clock) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: clock.dataset.zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
  });
  const updateClock = () => { clock.textContent = formatter.format(); };
  updateClock();
  clock.hidden = false;
  setInterval(updateClock, 60_000);
}
