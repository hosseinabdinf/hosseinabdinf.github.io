const safeSegment = /^[a-zA-Z0-9._~-]+$/;

export function safeLocalPath(path: string) {
  return path.startsWith('/') && !path.startsWith('//') && path
    .split('/').slice(1).every((part, index, parts) =>
      (!part && index === parts.length - 1) || (safeSegment.test(part) && part !== '.' && part !== '..'));
}

export function safeHttps(value: string) {
  try {
    const url = new URL(value);
    return value.startsWith('https://') && !/[\s\\]/u.test(value) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function withBase(path: string, base: string) {
  const prefix = base.replace(/\/$/, '');
  const absolutePath = path.startsWith('/') ? path : `/${path}`;
  return `${prefix}${absolutePath}`;
}
