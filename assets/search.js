// The archive is server-rendered. Only full-text matching and the quick
// search dialog depend on the JSON index.
(() => {
  const indexURL = document.currentScript.dataset.index;
  let indexRequest;
  const normalize = text => text.normalize('NFKC').toLowerCase().trim();
  const words = value => normalize(value).split(/\s+/).filter(Boolean);
  function getIndex() {
    if (!indexRequest) {
      indexRequest = fetch(indexURL).then(response => {
        if (!response.ok) throw new Error(response.status);
        return response.json();
      }).then(posts => posts.map(post => ({
        ...post,
        heading: normalize(post.title),
        meta: normalize([post.title, post.subtitle, ...post.tags].join(' ')),
        full: normalize(post.text)
      }))).catch(error => {
        indexRequest = null;
        throw error;
      });
    }
    return indexRequest;
  }

  function filterArchive(form) {
    const search = form.querySelector('#search');
    const select = form.querySelector('#tag');
    const count = document.querySelector('#count');
    const entries = [...document.querySelectorAll('.archive .entry')].map(element => ({
      element,
      tags: JSON.parse(element.dataset.tags),
      text: normalize(element.textContent),
      url: element.querySelector('h2 a').href
    }));
    let message = '';
    function filter() {
      const terms = words(search.value);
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
    getIndex().then(posts => {
      const index = new Map(posts.map(post => [new URL(post.url, location.href).href, post.full]));
      for (const entry of entries) entry.text += ' ' + (index.get(entry.url) || '');
    }).catch(() => {
      message = '（正文暂不可用，仍可搜索标题、摘要和标签）';
    }).finally(filter);
  }

  const filters = document.querySelector('#filters');
  if (filters) filterArchive(filters);
  const dialog = document.querySelector('#quick-search');
  if (!dialog?.showModal) return;
  const opener = document.querySelector('#open-search');
  const field = dialog.querySelector('input');
  const results = dialog.querySelector('ul');
  const status = dialog.querySelector('[role=status]');
  const more = dialog.querySelector('.all-results');
  const archive = more.href;
  let posts;
  function display() {
    const phrase = normalize(field.value);
    const terms = words(phrase);
    const url = new URL(archive);
    if (terms.length) url.searchParams.set('q', field.value.trim());
    more.href = url;
    if (!posts) return;
    const matches = [];
    for (const post of posts) {
      if (!terms.every(term => post.meta.includes(term) || post.full.includes(term))) continue;
      const score = terms.reduce((n, term) => n + (post.heading.includes(term) ? 3 : post.meta.includes(term) ? 1 : 0), 0);
      matches.push({post, score});
    }
    matches.sort((a, b) => b.score - a.score);
    results.replaceChildren();
    status.textContent = !terms.length ? '近期文章' : matches.length
      ? '找到 ' + matches.length + ' 篇相关文章' : '没有找到相关文章，试试其他关键词。';
    for (const {post} of matches.slice(0, 6)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = post.url;
      const summary = document.createElement('span');
      const bodyTerm = terms.find(word => !post.meta.includes(word));
      if (bodyTerm) {
        const match = post.full.includes(phrase) ? phrase : bodyTerm;
        const start = Math.max(0, post.full.indexOf(match) - 12);
        summary.textContent = (start ? '…' : '') + post.text.slice(start, start + 90);
      } else {
        summary.textContent = post.subtitle || post.tags.join(' · ');
      }
      link.append(post.title, summary);
      item.append(link);
      results.append(item);
    }
  }
  async function open() {
    dialog.showModal();
    field.focus();
    field.select();
    if (!posts) {
      status.textContent = '载入文章…';
      try { posts = await getIndex(); }
      catch {
        status.textContent = '索引暂不可用，请前往文章归档。';
        return;
      }
    }
    display();
  }
  opener.setAttribute('aria-haspopup', 'dialog');
  opener.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    open();
  });
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.defaultPrevented || dialog.open) return;
    if (event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (event.key === '/' && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      open();
    }
  });
  field.addEventListener('input', display);
  dialog.querySelector('form').onsubmit = event => {
    const first = results.querySelector('a');
    if (first) {
      event.preventDefault();
      first.click();
    }
  };
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const focusable = [field, ...results.querySelectorAll('a'), more];
    const current = focusable.indexOf(document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    focusable[(current + delta + focusable.length) % focusable.length].focus();
  });
})();
