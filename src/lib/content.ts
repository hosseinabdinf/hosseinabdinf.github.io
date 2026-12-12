import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';
import { detailCollections, type DetailCollection } from './collections';
import { compareDate } from './dates';
import { isPublic, selectPublic, slugOrder } from './public-content';
import { safeLocalPath } from './paths';

export type DetailEntry = CollectionEntry<DetailCollection>;
type Entry = DetailEntry | CollectionEntry<'cv'>;
const now = Date.now();

export function entryPath({ collection, data }: DetailEntry) {
  return `/${collection}/${data.slug}/`;
}

export function hasPublicFile(path: string) {
  if (!safeLocalPath(path)) return false;
  const file = resolve('public', path.slice(1));
  return existsSync(file) && statSync(file).isFile();
}

function validateLocalAsset(path: string, entry: string) {
  if (path.startsWith('/') && !hasPublicFile(path)) throw new Error(`${entry}: Missing public asset ${path}`);
}

async function loadContent() {
  const [articles, publications, projects, artifacts, gallery, cv, about, contact] = await Promise.all([
    getCollection('articles'), getCollection('publications'), getCollection('projects'),
    getCollection('artifacts'), getCollection('gallery'), getCollection('cv'), getCollection('about'), getCollection('contact'),
  ]);
  const raw = { articles, publications, projects, artifacts, gallery, cv };
  const registry = new Set<string>();
  const entries: Entry[] = Object.values(raw).flat();
  for (const entry of entries) {
    const key = `${entry.collection}/${entry.data.slug}`;
    if (registry.has(key)) throw new Error(`${entry.filePath}: Duplicate explicit slug ${key}`);
    registry.add(key);
  }
  for (const entry of entries) {
    const name = entry.filePath ?? `${entry.collection}/${entry.id}`;
    for (const key of entry.data.related) {
      if (!registry.has(key)) throw new Error(`${name}: Unknown related reference ${key}`);
    }
    const date = entry.collection === 'cv' ? entry.data.start : entry.data.date;
    if (!isPublic(entry.data.draft, date, now)) continue;
    if ('cover' in entry.data && entry.data.cover) validateLocalAsset(entry.data.cover.src, name);
    if (entry.collection === 'gallery') {
      for (const image of entry.data.images) validateLocalAsset(image.src, name);
    }
    if (entry.collection === 'artifacts' && entry.data.downloadUrl) validateLocalAsset(entry.data.downloadUrl, name);
    if (entry.collection === 'publications' && entry.data.slidesUrl) validateLocalAsset(entry.data.slidesUrl, name);
  }
  for (const entry of about) {
    if (entry.data.portrait) validateLocalAsset(entry.data.portrait.src, entry.filePath ?? entry.id);
  }
  const datedEntries = entries.filter((entry) => entry.collection !== 'cv' &&
    isPublic(entry.data.draft, entry.data.date, now));
  const lastUpdate = [...datedEntries, ...about, ...contact].flatMap(({ data }) =>
    'updatedAt' in data && data.updatedAt && isPublic(false, data.updatedAt, now) ? [data.updatedAt] : [],
  ).sort((a, b) => compareDate(b, a))[0];
  return {
    articles: selectPublic(articles, now), publications: selectPublic(publications, now),
    projects: selectPublic(projects, now, true), artifacts: selectPublic(artifacts, now),
    gallery: selectPublic(gallery, now), lastUpdate,
    cv: cv.filter(({data}) => isPublic(data.draft, data.start, now)).sort((a, b) =>
      compareDate(b.data.start, a.data.start) || Number(b.data.ongoing) - Number(a.data.ongoing)
      || slugOrder(a.data.slug, b.data.slug)),
  };
}

let snapshot: ReturnType<typeof loadContent> | undefined;
export function publicContent() {
  if (import.meta.env.DEV) return loadContent();
  return snapshot ??= loadContent();
}

export async function pathsFor<T extends DetailCollection>(collection: T) {
  const content = await publicContent();
  return content[collection].map((entry) => ({ params: { slug: entry.data.slug }, props: { entry } }));
}

export async function relatedEntries(references: string[]) {
  const content = await publicContent();
  return references.flatMap((reference) => {
    const [collection, slug] = reference.split('/');
    const key = detailCollections.find((name) => name === collection);
    const entry = key && content[key].find(({ data }) => data.slug === slug);
    return entry ? [entry] : [];
  });
}

export function readingTime(body = '') {
  return Math.max(1, Math.ceil(body.trim().split(/\s+/).length / 220));
}

export function isDemo() {
  return process.env.DEMO_CONTENT === '1';
}
