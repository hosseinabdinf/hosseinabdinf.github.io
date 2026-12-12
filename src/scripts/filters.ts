for (const form of document.querySelectorAll<HTMLFormElement>('[data-filter]')) {
  const container = document.getElementById(form.dataset.filter!);
  if (!container) continue;
  const rows = [...container.querySelectorAll<HTMLElement>('[data-record]')];
  const groups = [...container.querySelectorAll<HTMLElement>('[data-record-group]')];
  const empty = container.querySelector<HTMLElement>('[data-filter-empty]');
  const fields = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-filter-field]')];
  function update() {
    for (const row of rows) {
      row.hidden = fields.some((field) => {
        if (!field.value.trim()) return false;
        const key = field.dataset.filterField!;
        const text = row.dataset[key] || '';
        if (key === 'query') return !text.toLowerCase().includes(field.value.trim().toLowerCase());
        if (key === 'tags') return !(JSON.parse(text || '[]') as string[]).includes(field.value);
        return text !== field.value;
      });
    }
    for (const group of groups) group.hidden = !group.querySelector('[data-record]:not([hidden])');
    if (empty) empty.hidden = rows.some((row) => !row.hidden);
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', (event) => event.preventDefault());
  form.hidden = false;
  update();
}
