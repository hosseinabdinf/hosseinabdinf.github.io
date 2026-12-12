export const detailCollections = ['articles', 'publications', 'projects', 'artifacts', 'gallery'] as const;
export type DetailCollection = typeof detailCollections[number];
export const categories = {
  education: 'Education', employment: 'Employment', research: 'Research',
  publication: 'Publication', award: 'Award', conference: 'Conference',
  teaching: 'Teaching', grant: 'Grant', service: 'Service', other: 'Other',
};
export const labels = {
  articles: 'Articles', publications: 'Publications', projects: 'Projects',
  artifacts: 'Artifacts', gallery: 'Gallery', cv: 'CV',
};
export const descriptions = {
  articles: 'Research notes, tutorials, and essays on applied cryptography.',
  publications: 'Papers, preprints, and other research outputs.',
  projects: 'Software and research projects in applied cryptography.',
  artifacts: 'Implementations, benchmarks, and resources for reproducing research.',
  gallery: 'Photographs from conferences and research events.',
};
export const emptyStates = {
  articles: 'Research notes will appear here when published.',
  publications: 'Publication records will appear here when available.',
  projects: 'Public project records will appear here when available.',
  artifacts: 'Release and reproducibility records will appear here when available.',
  gallery: 'Public photo albums will appear here when available.',
};
