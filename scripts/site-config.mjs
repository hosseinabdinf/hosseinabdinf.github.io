export const origin = process.env.SITE_URL || 'https://hosseinabdinf.github.io';
export const base = (process.env.BASE_PATH || '/').replace(/\/$/, '') || '/';
export const demo = process.env.DEMO_CONTENT === '1';

if (!/^https?:\/\/[^/?#]+\/?$/.test(origin) || new URL(origin).username || new URL(origin).password) {
  throw new Error('SITE_URL must be an HTTP(S) origin without a path. Set BASE_PATH separately.');
}
if (!/^\/(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)?$/.test(base)) {
  throw new Error('BASE_PATH must be "/" or an absolute path of URL-safe segments.');
}
