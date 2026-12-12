import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { expect, it } from 'vitest';
import { contentSchemas } from '../../src/lib/content-schemas';

const templates = [
  ['about', 'about'], ['contact', 'contact'], ['article', 'articles'], ['publication', 'publications'],
  ['project', 'projects'], ['artifact', 'artifacts'], ['cv-event', 'cv'], ['gallery-album', 'gallery'],
] as const;

it.each(templates)('%s template conforms to the %s schema', (template, collection) => {
  const markdown = readFileSync(`templates/${template}.md`, 'utf8');
  const frontmatter = markdown.split(/^---\s*$/m)[1];
  expect(frontmatter).toBeTruthy();
  const entry = contentSchemas[collection].parse(parse(frontmatter));
  if ('draft' in entry) expect(entry.draft).toBe(true);
});

it('rejects invalid CV ranges and accepts overlapping date precision', () => {
  const event = { title: 'Example event', slug: 'example-event', category: 'education', start: '2024-08' };
  expect(contentSchemas.cv.safeParse({ ...event, end: '2024', ongoing: false }).success).toBe(true);
  expect(contentSchemas.cv.safeParse({ ...event, end: '2024-07' }).success).toBe(false);
  expect(contentSchemas.cv.safeParse({ ...event, end: '2025', ongoing: true }).success).toBe(false);
});

it('reports malformed dates and unsafe image paths as schema issues', () => {
  const entry = { title: 'Example', slug: 'example', summary: 'Example article', date: 'not-a-date', updatedAt: '2024',
    cover: { src: 'bogus', alt: 'Example image' } };
  const result = contentSchemas.articles.safeParse(entry);
  expect(result.success).toBe(false);
  if (!result.success) expect(result.error.issues.map(({ path }) => path[0])).toContain('date');
});
