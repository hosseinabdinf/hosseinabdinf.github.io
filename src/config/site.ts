export const site = {
  name: 'Hossein Abdinasibfar',
  terminal: 'CRYPT::TERMINAL',
  description: 'Research in applied cryptography and privacy-preserving computation.',
  locale: 'en-GB',
  timezone: 'Europe/Helsinki',
  authorAliases: ['Hossein Abdinasibfar'],
  repository: 'https://github.com/hosseinabdinf/hosseinabdinf.github.io',
  cvPath: '/cv/hossein-abdinasibfar-cv.pdf',
  email: undefined as string | undefined,
  profiles: [] as { label: string; url: string }[],
  showClock: true,
  allowedImageHosts: [] as string[],
};

export const navigation = [
  { label: 'Main', path: '/' },
  { label: 'CV', path: '/cv/' },
  { label: 'Articles', path: '/articles/' },
  { label: 'Publications', path: '/publications/' },
  { label: 'Projects', path: '/projects/' },
  { label: 'Artifacts', path: '/artifacts/' },
  { label: 'Gallery', path: '/gallery/' },
  { label: 'Contact', path: '/contact/' },
] as const;
