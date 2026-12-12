async function copy(value: string) {
  await navigator.clipboard.writeText(value);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  const element = document.getElementById(button.dataset.copy!);
  const output = [...document.querySelectorAll<HTMLElement>('[data-copy-status]')]
    .find((item) => item.dataset.copyStatus === button.dataset.copy);
  if (!element || !output) continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const value = element instanceof HTMLInputElement ? element.value : element.textContent ?? '';
    try {
      await copy(value);
      output.textContent = 'Copied.';
    } catch {
      element.focus();
      if (element instanceof HTMLInputElement) element.select();
      else {
        const range = document.createRange();
        range.selectNodeContents(element);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
      }
      output.textContent = 'Copy unavailable. Use the selected text to copy manually.';
    }
  });
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-native-share]')) {
  if (typeof navigator.share !== 'function') continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try { await navigator.share({ title: button.dataset.title, url: button.dataset.url }); }
    catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        const status = button.closest('details')?.querySelector('[role="status"]');
        if (status) status.textContent = 'Device sharing is unavailable. Use one of the share links.';
      }
    }
  });
}

for (const block of document.querySelectorAll<HTMLElement>('[data-markdown] pre')) {
  const code = block.querySelector('code');
  if (!code) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy code';
  const status = document.createElement('span');
  status.className = 'meta';
  status.setAttribute('role', 'status');
  button.after(status);
  block.before(button, status);
  button.addEventListener('click', async () => {
    try {
      await copy(code.textContent ?? '');
      status.textContent = ' Copied.';
    } catch {
      status.textContent = ' Copy unavailable. Select the code to copy manually.';
    }
  });
}
