import { withBase } from './paths';

export const local = (path: string) => withBase(path, import.meta.env.BASE_URL);
export const canonical = (path: string, origin: URL) => new URL(local(path), origin).href;
export const link = (path: string) => path.startsWith('/') ? local(path) : path;
