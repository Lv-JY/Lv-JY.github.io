const root = document.documentElement;
const theme = document.querySelector('#theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let automatic = !root.dataset.theme || 'automatic' in root.dataset;
function setTheme(mode) {
  root.dataset.theme = mode;
  theme.setAttribute('aria-pressed', String(mode === 'dark'));
}
setTheme(root.dataset.theme || (systemTheme.matches ? 'dark' : 'light'));
theme.hidden = false;
systemTheme.addEventListener('change', () => {
  if (automatic) setTheme(systemTheme.matches ? 'dark' : 'light');
});
theme.onclick = () => {
  automatic = false;
  delete root.dataset.automatic;
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('ljy-theme', root.dataset.theme); } catch {}
};

function setupContents(headings) {
  const toc = document.querySelector('#toc');
  const narrow = matchMedia('(max-width: 840px)');
  for (const heading of headings) {
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(heading.id);
    link.textContent = heading.textContent;
    toc.append(link);
  }
  toc.closest('aside').hidden = false;
  const details = toc.closest('details');
  details.open = !narrow.matches;
  narrow.addEventListener('change', () => { details.open = !narrow.matches; });
  let current = -1;
  function highlight() {
    let active = 0;
    headings.forEach((heading, index) => {
      if (heading.getBoundingClientRect().top <= 90) active = index;
    });
    if (active === current) return;
    toc.children[current]?.removeAttribute('aria-current');
    toc.children[active].setAttribute('aria-current', 'location');
    current = active;
  }
  highlight();
  window.addEventListener('scroll', highlight, { passive: true });
  window.addEventListener('resize', highlight);
}

const headings = document.querySelectorAll('.post .prose h2[id]');
if (headings.length > 1) setupContents(headings);

if (navigator.clipboard?.writeText) {
  for (const pre of document.querySelectorAll('.post pre')) {
    const code = pre.querySelector('code');
    if (!code) continue;
    const group = document.createElement('div');
    group.className = 'code-block';
    const button = document.createElement('button');
    button.textContent = '复制代码';
    button.setAttribute('aria-live', 'polite');
    pre.before(group);
    group.append(button, pre);
    let timer;
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.innerText);
        button.textContent = '已复制';
      } catch {
        button.textContent = '请手动复制';
      }
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = '复制代码'; }, 2000);
    };
  }
}

const resolution = document.querySelector('#resolution');
if (resolution) {
  const width = document.querySelector('#scratch');
  resolution.disabled = false;
  const calculate = () => { width.value = 3 * Number(resolution.value) / 1920; };
  resolution.addEventListener('change', calculate);
  calculate();
}

const worker = document.currentScript.dataset.worker;
if (worker && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(worker).catch(error => console.warn('离线功能不可用', error));
}
