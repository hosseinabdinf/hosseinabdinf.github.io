import { compareDate, parseDate } from './dates';

interface Dated {
  data: { slug: string; date: string; draft: boolean; updatedAt?: string };
}

export function isPublic(draft: boolean, date: string, now: number) {
  const parsed = parseDate(date);
  return !draft && parsed !== undefined && parsed.instant <= now;
}

export function slugOrder(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function selectPublic<T extends Dated>(entries: T[], now: number, useUpdated = false) {
  const sortDate = ({ data }: T) => useUpdated ? data.updatedAt ?? data.date : data.date;
  return entries.filter(({ data }) => isPublic(data.draft, data.date, now))
    .sort((a, b) => compareDate(sortDate(b), sortDate(a)) || slugOrder(a.data.slug, b.data.slug));
}
