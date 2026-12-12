export type Precision = 'year' | 'month' | 'day' | 'timestamp';

const pattern = /^(\d{4})(?:-(\d{2})(?:-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2}))?)?)?$/;

export function parseDate(value: string) {
  const match = pattern.exec(value);
  if (!match || match[0] !== value) return undefined;
  const [, year, month = '01', day = '01', hour, minute, second, offset] = match;
  const calendar = new Date(`${year}-${month}-${day}T00:00:00Z`);
  if (year === '0000' || !Number.isFinite(+calendar) || calendar.toISOString().slice(0, 10) !== `${year}-${month}-${day}`) return undefined;
  if (offset && offset !== 'Z' && (+offset.slice(1, 3) > 23 || +offset.slice(4) > 59)) return undefined;
  if (hour && (+hour > 23 || +minute > 59 || +second > 59)) return undefined;
  const precision: Precision = hour ? 'timestamp' : value.length === 4 ? 'year' : value.length === 7 ? 'month' : 'day';
  const instant = precision === 'timestamp' ? Date.parse(value) : +calendar;
  if (!Number.isFinite(instant)) return undefined;
  return { precision, instant, year };
}

export function formatDate(value: string, locale = 'en-GB', timezone = 'Europe/Helsinki') {
  const parsed = parseDate(value);
  if (!parsed) throw new Error(`Invalid date: ${value}`);
  const { precision, instant } = parsed;
  if (precision === 'year') return value;
  const dateOptions: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short' };
  if (precision !== 'month') dateOptions.day = 'numeric';
  const date = new Intl.DateTimeFormat(locale, {
    ...dateOptions, timeZone: precision === 'timestamp' ? timezone : 'UTC',
  }).format(instant);
  if (precision !== 'timestamp') return date;
  const time = new Intl.DateTimeFormat(locale, {
    timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
  }).format(instant);
  return `${date} · ${time}`;
}

export function compareDate(a: string, b: string) {
  return parseDate(a)!.instant - parseDate(b)!.instant;
}

export function endsBefore(end: string, start: string) {
  const first = parseDate(start);
  const last = parseDate(end);
  if (!first || !last) return false;
  if (last.precision === 'timestamp') return last.instant < first.instant;
  const boundary = new Date(last.instant);
  if (last.precision === 'year') boundary.setUTCFullYear(boundary.getUTCFullYear() + 1);
  if (last.precision === 'month') boundary.setUTCMonth(boundary.getUTCMonth() + 1);
  if (last.precision === 'day') boundary.setUTCDate(boundary.getUTCDate() + 1);
  return +boundary <= first.instant;
}
