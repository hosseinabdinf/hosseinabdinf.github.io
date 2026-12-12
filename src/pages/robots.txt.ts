import type { APIRoute } from 'astro';
import { isDemo } from '../lib/content';
import { canonical } from '../lib/urls';

export const GET: APIRoute = ({ site }) => new Response(
  isDemo() ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${canonical('/sitemap-index.xml', site!)}\n`,
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
