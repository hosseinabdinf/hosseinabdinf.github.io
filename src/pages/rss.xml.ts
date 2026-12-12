import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { entryPath, isDemo, publicContent } from '../lib/content';
import { parseDate } from '../lib/dates';
import { canonical } from '../lib/urls';

export const GET: APIRoute = async ({ site: origin }) => {
  const { articles } = await publicContent();
  return rss({
    title: `${site.name} · Research articles`,
    description: site.description,
    site: canonical('/', origin!),
    customData: '<language>en-GB</language>',
    items: isDemo() ? [] : articles.flatMap((entry) => {
      const parsed = parseDate(entry.data.date)!;
      return parsed.precision === 'timestamp' ? [{
        title: entry.data.title, description: entry.data.summary,
        pubDate: new Date(parsed.instant), link: canonical(entryPath(entry), origin!), categories: entry.data.tags,
      }] : [];
    }),
  });
};
