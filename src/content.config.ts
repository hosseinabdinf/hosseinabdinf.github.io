import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { contentSchemas } from './lib/content-schemas';

const fixtureMode = process.env.DEMO_CONTENT === '1';
const loader = (folder: string) => glob({
  pattern: '**/*.md',
  base: fixtureMode && !['about', 'contact'].includes(folder)
    ? `./tests/fixtures/content/${folder}`
    : `./src/content/${folder}`,
  generateId: ({ entry }) => entry.replace(/\.md$/, ''),
});

export const collections = {
  about: defineCollection({ loader: loader('about'), schema: contentSchemas.about }),
  contact: defineCollection({ loader: loader('contact'), schema: contentSchemas.contact }),
  articles: defineCollection({ loader: loader('articles'), schema: contentSchemas.articles }),
  publications: defineCollection({ loader: loader('publications'), schema: contentSchemas.publications }),
  projects: defineCollection({ loader: loader('projects'), schema: contentSchemas.projects }),
  artifacts: defineCollection({ loader: loader('artifacts'), schema: contentSchemas.artifacts }),
  cv: defineCollection({ loader: loader('cv'), schema: contentSchemas.cv }),
  gallery: defineCollection({ loader: loader('gallery'), schema: contentSchemas.gallery }),
};
