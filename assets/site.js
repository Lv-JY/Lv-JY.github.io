const root = document.documentElement;
const theme = document.querySelector('#theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
function setTheme(mode) {
  root.dataset.theme = mode;
  theme.setAttribute('aria-pressed', String(mode === 'dark'));
}
setTheme(root.dataset.theme || (systemTheme.matches ? 'dark' : 'light'));
theme.hidden = false;
let automatic = true;
try { automatic = !localStorage.getItem('ljy-theme'); } catch {}
systemTheme.addEventListener('change', () => {
  if (automatic) setTheme(systemTheme.matches ? 'dark' : 'light');
});
theme.onclick = () => {
  automatic = false;
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('ljy-theme', root.dataset.theme); } catch {}
};

function setupArchive(form) {
  const search = form.querySelector('#search');
  const select = form.querySelector('#tag');
  const count = document.querySelector('#count');
  const entries = [...document.querySelectorAll('.entry')].map(element => ({
    element,
    tags: JSON.parse(element.dataset.tags),
    text: element.textContent.toLowerCase(),
    url: element.querySelector('h3 a').href
  }));
  let message = '';
  function filter() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    let total = 0;
    for (const item of entries) {
      item.element.hidden = Boolean(select.value && !item.tags.includes(select.value))
        || !terms.every(term => item.text.includes(term));
      if (!item.element.hidden) total++;
    }
    count.textContent = (total ? '共 ' + total + ' 篇文章' : '没有找到相关文章，试试其他关键词或重置筛选。') + message;
  }
  function update() {
    const url = new URL(location.href);
    for (const [key, value] of [['q', search.value], ['tag', select.value]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, '', url);
    filter();
  }
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  select.value = params.get('tag') || '';
  if (!select.value) select.selectedIndex = 0;
  form.hidden = false;
  form.oninput = update;
  form.onsubmit = event => event.preventDefault();
  form.onreset = event => {
    event.preventDefault();
    search.value = select.value = '';
    update();
    search.focus();
  };
  if (location.hash === '#search') search.focus({preventScroll:true});
  filter();
  fetch('../search.json').then(response => response.json()).then(posts => {
    const index = new Map(posts.map(post => [new URL(post.url, location.href).href, post.text]));
    for (const entry of entries) entry.text += ' ' + (index.get(entry.url) || '').toLowerCase();
  }).catch(() => {
    message = '（正文索引不可用，当前仅搜索标题、摘要和标签）';
  }).finally(filter);
}

const filters = document.querySelector('#filters');
if (filters) setupArchive(filters);

const headings = document.querySelectorAll('.post .prose h2[id]');
if (headings.length > 1) {
  const toc = document.querySelector('#toc');
  for (const heading of headings) {
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(heading.id);
    link.textContent = heading.textContent;
    toc.append(link);
  }
  toc.closest('aside').hidden = false;
  if (matchMedia('(max-width: 820px)').matches) toc.parentElement.open = false;
}

const worker = document.currentScript.dataset.worker;
if (worker && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(worker).catch(error => console.warn('离线功能不可用', error));
}

const resolution = document.querySelector('#resolution');
if (resolution) {
  const width = document.querySelector('#scratch');
  resolution.disabled = false;
  const calculate = () => { width.value = 3 * Number(resolution.value) / 1920; };
  resolution.addEventListener('change', calculate);
  calculate();
}
