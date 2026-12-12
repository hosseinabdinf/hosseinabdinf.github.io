import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve } from 'node:path';

const types = {
  article: 'articles', publication: 'publications', project: 'projects',
  artifact: 'artifacts', 'cv-event': 'cv', 'gallery-album': 'gallery',
  about: 'about', contact: 'contact',
};

function localTimestamp(now) {
  const pad = (value) => String(value).padStart(2, '0');
  const offset = -now.getTimezoneOffset();
  const offsetHours = pad(Math.floor(Math.abs(offset) / 60));
  const offsetMinutes = pad(Math.abs(offset) % 60);
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  return `${date}T${time}${offset < 0 ? '-' : '+'}${offsetHours}:${offsetMinutes}`;
}

const [, , type, slug] = process.argv;
if (!Object.hasOwn(types, type) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? '') ||
    (['about', 'contact'].includes(type) && slug !== 'main')) {
  console.error(`Usage: npm run new -- <${Object.keys(types).join('|')}> <lowercase-slug> (use main for about/contact)`);
  process.exitCode = 1;
} else {
  const folder = resolve('src/content', types[type]);
  const source = resolve('templates', `${type}.md`);
  const destination = resolve(folder, `${slug}.md`);
  await mkdir(folder, { recursive: true });
  try {
    if (['about', 'contact'].includes(type)) {
      await copyFile(source, destination, constants.COPYFILE_EXCL);
    } else {
      const template = await readFile(source, 'utf8');
      const timestamp = localTimestamp(new Date());
      const content = template
        .replace(/^slug: "[^"]*"/m, `slug: "${slug}"`)
        .replace(/^date: "[^"]*"/m, `date: "${timestamp}"`)
        .replace(/^start: "[^"]*"/m, `start: "${timestamp.slice(0, 10)}"`);
      await writeFile(destination, content, { flag: 'wx' });
    }
    console.log(`Created ${destination}`);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.error(`File already exists: ${destination}`);
    process.exitCode = 1;
  }
}
