import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';

for (const name of ['ci', 'deploy']) {
  const path = `.github/workflows/${name}.yml`;
  const document = parseDocument(await readFile(path, 'utf8'));
  if (document.errors.length) throw new Error(`${path}: ${document.errors.join('\n')}`);
  const workflow = document.toJS();
  if (!workflow.on || !workflow.jobs) throw new Error(`${path}: Missing triggers or jobs`);
  if (name === 'deploy' && (workflow.on.pull_request !== undefined || workflow.jobs.deploy?.needs !== 'build')) {
    throw new Error(`${path}: Pages deployment must follow the build and exclude pull request triggers`);
  }
}
