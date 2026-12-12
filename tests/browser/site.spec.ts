import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { resolve } from 'node:path';

const production = 'http://localhost:4325';
const demo = 'http://localhost:4326';
const demoBase = 'http://localhost:4327/research-preview';
const productionBase = 'http://localhost:4328/research-preview';
const article = '/articles/evaluation-correctness/';
const routes = ['', 'cv', 'articles', 'publications', 'projects', 'artifacts', 'gallery', 'contact'];
const labels = ['Main', 'CV', 'Articles', 'Publications', 'Projects', 'Artifacts', 'Gallery', 'Contact'];
const screenshots = resolve('test-results/screenshots');

for (const location of [production, productionBase]) {
  test(`production navigation, direct access, assets, and discovery at ${location}`, async ({ page, request }) => {
    const errors: string[] = [];
    const failedRequests: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (!response.ok()) failedRequests.push(response.url());
      expect(new URL(response.url()).origin).toBe(new URL(location).origin);
    });
    for (const [index, section] of routes.entries()) {
      const url = section ? `${location}/${section}/` : `${location}/`;
      expect((await page.goto(url))?.ok()).toBe(true);
      await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link')).toHaveText(labels);
      await expect(page.getByRole('link', { name: labels[index], exact: true }).filter({ visible: true }).first())
        .toHaveAttribute('aria-current', 'page');
      await expect(page.locator('head meta[name="robots"]')).toHaveCount(0);
    }
    expect(failedRequests).toEqual([]);
    expect(errors).toEqual([]);
    expect((await request.get(`${location}${article}`)).status()).toBe(404);
    expect((await request.get(`${location}/articles/homomorphic-encryption/`)).status()).toBe(404);
    expect((await request.get(`${location}/articles/fixture-draft/`)).status()).toBe(404);
    expect((await request.get(`${location}/articles/fixture-future/`)).status()).toBe(404);
    const card = await request.get(`${location}/images/social.png`);
    const png = await card.body();
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
    expect(await (await request.get(`${location}/rss.xml`)).text()).not.toContain('fixture');
    const sitemap = await (await request.get(`${location}/sitemap-0.xml`)).text();
    expect(sitemap).toContain(`hosseinabdinf.github.io${new URL(location).pathname.replace(/\/$/, '')}/cv/`);
    expect(sitemap).not.toContain('404');
    expect(sitemap).not.toContain('fixture');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    const search = page.getByRole('dialog', { name: 'Search the site' });
    await search.getByRole('searchbox').fill('Draftsarsaparilla');
    await expect(search.getByRole('status')).toHaveText('No matching pages.');
    const missing = await page.goto(`${location}/missing/`);
    expect(missing?.status()).toBe(404);
    await page.getByRole('link', { name: 'Return to Main' }).click();
    await expect(page).toHaveURL(`${location}/`);
  });
}

for (const location of [demo, demoBase]) {
  test(`static details, gallery, search, and canonical URLs at ${location}`, async ({ page, request }) => {
    await page.goto(`${location}/`);
    await expect(page.getByText('Local demo · Example records contain fictional data.')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Latest articles' }).locator('li strong')).toHaveText([
      'Homomorphic Encryption', 'Algorithms and notation', 'Homomorphic evaluation and correctness',
    ]);
    await expect(page.getByRole('region', { name: 'Latest publications' }).locator('li')).toHaveCount(1);
    expect((await request.get(`${location}/articles/fixture-draft/`)).status()).toBe(404);
    expect((await request.get(`${location}/articles/fixture-future/`)).status()).toBe(404);

    const beforeSearch: string[] = [];
    page.on('request', (request) => { if (request.url().includes('/pagefind/')) beforeSearch.push(request.url()); });
    expect(beforeSearch).toEqual([]);
    await page.getByRole('button', { name: 'Search', exact: false }).click();
    const search = page.getByRole('dialog', { name: 'Search the site' });
    await expect(search).toBeVisible();
    await search.getByRole('searchbox').fill('Draftsarsaparilla');
    await expect(search.getByRole('status')).toHaveText('No matching pages.');
    await search.getByRole('searchbox').fill('homomorphic evaluation correctness');
    const result = search.getByRole('link', { name: 'Homomorphic evaluation and correctness' }).first();
    await expect(result).toHaveAttribute('href', `${location}${article}`);
    await result.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Homomorphic evaluation and correctness');
    await expect(page.locator('.katex-mathml math')).not.toHaveCount(0);
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.locator('pre code')).toContainText('$c = Enc(pk, m)$');
    const canonical = `https://hosseinabdinf.github.io${new URL(location).pathname.replace(/\/$/, '')}${article}`;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
    await page.getByText('Share this page', { exact: true }).click();
    const reddit = new URL((await page.getByRole('link', { name: 'Reddit' }).getAttribute('href'))!);
    expect(reddit.searchParams.get('url')).toBe(canonical);
    expect(reddit.searchParams.get('title')).toBe('Homomorphic evaluation and correctness');
    await expect(page.getByRole('link', { name: 'Hidden draft fixture' })).toHaveCount(0);

    await page.goto(`${location}/gallery/example-album/`);
    const image = page.getByRole('link', { name: /^Open image:/ }).first();
    await image.click();
    const viewer = page.getByRole('dialog', { name: 'Album viewer' });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole('status')).toHaveText('1 of 2');
    await page.keyboard.press('ArrowRight');
    await expect(viewer.getByRole('status')).toHaveText('2 of 2');
    await page.keyboard.press('Escape');
    await expect(image).toBeFocused();
    await page.goto(`${location}/articles/homomorphic-encryption/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Homomorphic Encryption');
    await expect(page.locator('.katex-display .katex-mathml math')).toHaveCount(7);
    await expect(page.getByRole('heading', { name: 'TFHE', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'References', exact: true })).toBeVisible();
    for (const route of ['/publications/example-paper/', '/projects/example-project/', '/artifacts/example-artifact/']) {
      expect((await page.goto(`${location}${route}`))?.ok()).toBe(true);
      expect((await page.reload())?.ok()).toBe(true);
      const internal = await page.locator('a[href]').evaluateAll((anchors) => [...new Set(
        anchors.map((anchor) => (anchor as HTMLAnchorElement).href).filter((href) =>
          href.startsWith(window.location.origin) && !href.includes('#')),
      )]);
      for (const href of internal) expect((await request.get(href)).ok(), href).toBe(true);
    }
  });
}

test('keyboard preferences, accessible dialogs, and persistent theme', async ({ page }) => {
  await page.goto(`${demo}/`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const theme = page.getByRole('button', { name: 'Light theme' });
  await theme.click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('/');
  await expect(page.getByRole('dialog', { name: 'Search the site' })).toBeHidden();
  const opener = page.getByRole('button', { name: 'Shortcuts' });
  await opener.click();
  await page.getByRole('checkbox', { name: 'Enable single-key shortcuts' }).check();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.keyboard.press('/');
  await expect(page.getByRole('dialog', { name: 'Search the site' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  const commands = page.getByRole('dialog', { name: 'Commands' });
  await commands.getByRole('searchbox').fill('Publications');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${demo}/publications/`);
  await page.getByRole('combobox', { name: 'Type', exact: true }).selectOption('workshop');
  await expect(page.getByRole('link', { name: 'Example paper on ciphertext evaluation' })).toBeVisible();
});

test('theme remains usable when storage is disabled', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
  });
  await page.goto(`${production}/`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('sound persists across reload, resumes after a gesture, and mutes', async ({ page }) => {
  await page.addInitScript(() => {
    const record = window as Window & { playCount?: number };
    record.playCount = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      record.playCount = (record.playCount ?? 0) + 1;
      return start.apply(this, args);
    };
  });
  await page.goto(`${production}/`);
  const sound = page.getByRole('button', { name: 'Sound', exact: true });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'Main', exact: true }).hover();
  const count = () => page.evaluate(() => (window as Window & { playCount?: number }).playCount ?? 0);
  expect(await count()).toBe(0);
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(count).toBeGreaterThan(0);

  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  const navLink = page.getByRole('link', { name: 'Main', exact: true });
  await navLink.hover();
  expect(await count()).toBe(0);
  await page.mouse.click(5, 250);
  await expect.poll(async () => {
    await page.mouse.move(5, 250);
    await navLink.hover();
    return count();
  }).toBeGreaterThan(0);

  await sound.click();
  const muted = await count();
  await page.getByRole('link', { name: 'Main', exact: true }).hover();
  expect(await count()).toBe(muted);
});

test('touch navigation uses the primary links and opens search', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await page.goto(`${production}/`);
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('link', { name: 'Gallery' }).tap();
    await expect(page).toHaveURL(`${production}/gallery/`);
    await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Search', exact: true }).tap();
    await expect(page.getByRole('dialog', { name: 'Search the site' })).toBeVisible();
  } finally { await context.close(); }
});

test('CV timeline filters, deep links, and print', async ({ page }) => {
  await page.goto(`${demo}/cv/#event-example-research`);
  await expect(page.locator('#event-example-research')).toContainText(/Sept? 2024 – Present/);
  await expect(page.locator('#event-example-education')).toContainText('2022 – Jun 2024');
  await page.getByRole('combobox', { name: 'Category' }).selectOption('education');
  await expect(page.locator('#event-example-research')).toBeHidden();
  await expect(page.locator('#event-example-education')).toBeVisible();
  await expect(page.getByRole('link', { name: /CV \(PDF\)/ })).toHaveCount(0);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#event-example-research')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
});

test('core content survives with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`${demoBase}${article}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.katex-display').first()).toBeVisible();
    await page.goto(`${demoBase}/gallery/example-album/`);
    const image = page.getByRole('link', { name: /^Open image:/ }).first();
    await expect(image).toHaveAttribute('href', '/research-preview/images/social.png');
    await image.click();
    await expect(page).toHaveURL(`${demoBase}/images/social.png`);
  } finally { await context.close(); }
});

test('sharing and BibTeX copy show feedback and retain a manual fallback', async ({ page }) => {
  await page.addInitScript(() => {
    let runs = 0;
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async () => { if (runs++ > 0) throw new DOMException('Denied', 'NotAllowedError'); } },
    });
  });
  await page.goto(`${demo}/publications/example-paper/`);
  const download = page.getByRole('link', { name: 'Download BibTeX' });
  await expect(download).toHaveAttribute('download', 'example-paper.bib');
  await expect(page.locator('#bibtex-text')).toContainText('@misc{example2024,');
  await page.getByRole('button', { name: 'Copy BibTeX' }).click();
  await expect(page.getByText('Copied.', { exact: true })).toBeVisible();
  await page.getByText('Share this page', { exact: true }).click();
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByText('Copy unavailable. Use the selected text to copy manually.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Page address' })).toBeFocused();
});

for (const [name, path] of [['main', '/'], ['cv', '/cv/'], ['article', article]]) {
  test(`responsive checks and screenshots for ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${demo}${path}`);
    for (const theme of ['dark', 'light']) {
      if (theme === 'light') await page.getByRole('button', { name: 'Light theme' }).click();
      for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        expect(overflow, `${name} overflow in ${theme} at ${width}px`).toBe(false);
        if (width === 390 || width === 1440) {
          await page.screenshot({ path: resolve(screenshots, `${name}-${theme}-${width}.png`), fullPage: true });
        }
      }
      await page.setViewportSize({ width: 390, height: 844 });
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations).toEqual([]);
    }
    await page.setViewportSize({ width: 640, height: 360 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    expect(errors).toEqual([]);
  });
}
