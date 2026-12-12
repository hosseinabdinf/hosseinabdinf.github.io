import { describe, expect, it } from 'vitest';
import { formatDate, parseDate } from '../../src/lib/dates';
import { selectPublic } from '../../src/lib/public-content';
import { safeLocalPath, withBase } from '../../src/lib/paths';
import { shareLinks } from '../../src/lib/sharing';

describe('dates', () => {
  it.each(['2025-02-29', '2025-13', '2025-04-31', '2025-01-01T24:00:00Z',
    '2025-01-01T12:00:00', '2025-01-01T12:00:00+02:65', '0000', '2025\n'])('rejects %s', (value) => {
    expect(parseDate(value)).toBeUndefined();
  });

  it('preserves date precision', () => {
    expect(formatDate('2024')).toBe('2024');
    expect(formatDate('2024-12')).toBe('Dec 2024');
    expect(formatDate('2024-02-29')).toBe('29 Feb 2024');
    expect(formatDate('2024-12-31T23:59:59Z')).toMatch(/^1 Jan 2025 · 01:59/);
  });

  it('formats both sides of Helsinki daylight saving transitions', () => {
    expect(formatDate('2025-03-30T00:45:00Z')).toMatch(/^30 Mar 2025 · 02:45 (EET|GMT\+2)$/);
    expect(formatDate('2025-03-30T01:15:00Z')).toMatch(/^30 Mar 2025 · 04:15 (EEST|GMT\+3)$/);
    expect(formatDate('2025-10-26T00:59:00Z')).toMatch(/^26 Oct 2025 · 03:59 (EEST|GMT\+3)$/);
    expect(formatDate('2025-10-26T01:01:00Z')).toMatch(/^26 Oct 2025 · 03:01 (EET|GMT\+2)$/);
  });
});

describe('public records', () => {
  const cutoff = Date.parse('2026-03-15T00:00:00Z');
  const entry = (slug: string, date: string, draft = false, updatedAt?: string) => ({ data: { slug, date, draft, updatedAt } });
  const a = entry('a', '2025-03-30T00:45:00Z');
  const b = entry('b', '2025-03-30T02:45:00+02:00');
  const c = entry('c', '2026-03');
  const d = entry('d', '2024');
  const draft = entry('draft', '2026-03-15', true);
  const future = entry('future', '2026-03-15T00:00:01Z');

  it.each([
    { input: [draft, future], expected: [] },
    { input: [a], expected: [a] },
    { input: [b, a, c], expected: [c, a, b] },
    { input: [future, b, d, draft, a, c], expected: [c, a, b] },
  ])('selects up to three public records in stable order', ({ input, expected }) => {
    expect(selectPublic(input, cutoff).slice(0, 3)).toEqual(expected);
  });

  it('orders projects by known update while gating by the release', () => {
    const updated = entry('updated', '2023', false, '2026-02-04');
    expect(selectPublic([a, updated, future], cutoff, true)).toEqual([updated, a]);
  });
});

it('constructs base-safe paths and encoded shares', () => {
  expect(withBase('/cv/', '/research/')).toBe('/research/cv/');
  expect(withBase('/articles/', '/articles/')).toBe('/articles/articles/');
  expect(safeLocalPath('/images/../config')).toBe(false);
  expect(safeLocalPath('/%2e%2e/config')).toBe(false);
  expect(safeLocalPath('//example.org/a')).toBe(false);
  const address = 'https://example.org/research/a/?a=1&b=2';
  const reddit = shareLinks(address, 'A & B #1').find(({ label }) => label === 'Reddit')!;
  expect(new URL(reddit.href).searchParams.get('url')).toBe(address);
  expect(new URL(reddit.href).searchParams.get('title')).toBe('A & B #1');
});
