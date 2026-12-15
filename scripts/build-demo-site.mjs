import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, '.demo-site');

await rm(output, { recursive: true, force: true });
await mkdir(resolve(output, 'assets'), { recursive: true });
await cp(resolve(root, 'prototype'), output, { recursive: true });
await copyFile(
  resolve(root, 'retl-exact-layout-request.png'),
  resolve(output, 'assets', 'retl-exact-layout-request.png')
);

const pages = ['index.html', 'portal.html', 'teacher-dashboard.html', 'admin-dashboard.html'];
for (const page of pages) {
  const path = resolve(output, page);
  const source = await readFile(path, 'utf8');
  await writeFile(
    path,
    source
      .replaceAll('../retl-exact-layout-request.png', 'assets/retl-exact-layout-request.png')
      .replaceAll('href="portal.html"', 'href="index.html"')
  );
}

await copyFile(resolve(output, 'portal.html'), resolve(output, 'index.html'));
await rm(resolve(output, 'portal.html'));
console.log(`تم إنشاء معاينة GitHub Pages في ${output}`);
