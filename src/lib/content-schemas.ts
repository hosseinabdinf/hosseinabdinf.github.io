import { z } from 'astro/zod';
import { categories } from './collections';
import { endsBefore, parseDate } from './dates';
import { safeHttps, safeLocalPath } from './paths';
import { site } from '../config/site';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const date = z.string().refine((value) => parseDate(value) !== undefined, 'Use a real date or offset-aware ISO timestamp');
const cvDate = date.refine((value) => parseDate(value)?.precision !== 'timestamp', 'Use year, month, or day precision');
const url = z.string().refine((value) => safeLocalPath(value) || safeHttps(value), 'Use a safe site path or HTTPS URL');
const image = z.object({
  src: url.refine((value) => safeLocalPath(value) || (safeHttps(value) && site.allowedImageHosts.includes(new URL(value).hostname)), 'Image host must be explicitly permitted'),
  alt: text,
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
}).strict().refine(({ width, height }) => Boolean(width) === Boolean(height), 'Provide both image dimensions');
const related = z.array(z.string().regex(/^(articles|publications|projects|artifacts|gallery)\/[a-z0-9]+(?:-[a-z0-9]+)*$/)).default([]);
const draft = z.boolean().default(true);
const doi = z.string().regex(/^10\.\d{4,9}\/[\S]+$/).optional();
const common = {
  title: text, slug, summary: text, date, updatedAt: date.optional(),
  tags: z.array(text).default([]), cover: image.optional(), draft, related,
};

function validUpdate<T extends { date: string; updatedAt?: string }>(data: T) {
  return data.updatedAt === undefined || !endsBefore(data.updatedAt, data.date);
}
const updateIssue = { message: 'updatedAt must be on or after date', path: ['updatedAt'] };

export const contentSchemas = {
  about: z.object({
    name: text, role: text, affiliation: text, headline: text,
    researchInterests: z.array(text), portrait: image.optional(), updatedAt: date.optional(),
  }).strict(),
  contact: z.object({
    title: text, updatedAt: date.optional(),
  }).strict(),
  articles: z.object(common).strict().refine(validUpdate, updateIssue),
  publications: z.object({
    ...common,
    authors: z.array(text).min(1),
    venue: text,
    type: z.enum(['conference', 'journal', 'workshop', 'preprint', 'thesis', 'book-chapter', 'other']),
    status: z.enum(['preprint', 'submitted', 'accepted', 'published', 'withdrawn', 'other']),
    doi, eprint: url.optional(), paperUrl: url.optional(), publisherUrl: url.optional(),
    codeUrl: url.optional(), slidesUrl: url.optional(), bibtex: z.string().min(1).optional(),
    featured: z.boolean().default(false),
  }).strict().refine(validUpdate, updateIssue),
  projects: z.object({
    ...common,
    status: z.enum(['active', 'planned', 'completed', 'archived']),
    technologies: z.array(text).default([]),
    repoUrl: url.optional(), demoUrl: url.optional(), docsUrl: url.optional(),
  }).strict().refine(validUpdate, updateIssue),
  artifacts: z.object({
    ...common, kind: z.enum(['software', 'dataset', 'benchmark', 'reproducibility-package',
      'implementation', 'slides', 'poster', 'supplementary-material', 'other']),
    version: text.optional(), license: text.optional(), doi, repoUrl: url.optional(),
    downloadUrl: url.optional(), checksum: z.string().regex(/^sha256:[a-f0-9]{64}$/i).optional(),
    availability: z.enum(['public', 'restricted', 'unavailable']).optional(),
  }).strict().refine(validUpdate, updateIssue),
  cv: z.object({
    title: text, slug, category: z.enum(Object.keys(categories) as [keyof typeof categories, ...(keyof typeof categories)[]]),
    start: cvDate, end: cvDate.optional(), ongoing: z.boolean().default(false),
    organization: text.optional(), location: text.optional(), url: url.optional(), related, draft,
  }).strict().superRefine((entry, context) => {
    if (entry.end && (entry.ongoing || endsBefore(entry.end, entry.start))) {
      context.addIssue({ code: 'custom', path: ['end'], message: 'End cannot precede start or coexist with ongoing' });
    }
  }),
  gallery: z.object({
    ...common, category: z.enum(['conference', 'research', 'travel', 'personal']).optional(),
    images: z.array(image.safeExtend({ caption: text.optional(), credit: text.optional(), date: cvDate.optional() })).min(1),
  }).strict().refine(validUpdate, updateIssue),
};
