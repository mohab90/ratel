import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, '.demo-site');

await rm(output, { recursive: true, force: true });
await mkdir(resolve(output, 'assets'), { recursive: true });
await cp(resolve(root, 'prototype'), output, { recursive: true });
await copyFile(
  resolve(root, 'apps', 'web', 'public', 'retel-logo.jpg'),
  resolve(output, 'assets', 'retel-logo.jpg')
);

const pages = ['index.html', 'v2.html', 'portal.html', 'teacher-dashboard.html', 'admin-dashboard.html'];
for (const page of pages) {
  const path = resolve(output, page);
  const source = await readFile(path, 'utf8');
  await writeFile(
    path,
    source
      .replaceAll('../retl-exact-layout-request.png', 'assets/retel-logo.jpg')
  );
}

const studentPath = resolve(output, 'index.html');
const studentSite = resolve(output, 'student.html');
await copyFile(studentPath, studentSite);
for (const dashboard of ['teacher-dashboard.html', 'admin-dashboard.html']) {
  const dashboardPath = resolve(output, dashboard);
  await writeFile(
    dashboardPath,
    (await readFile(dashboardPath, 'utf8')).replaceAll(
      'href="portal.html"',
      'href="index.html"'
    )
  );
}
const proposalPath = resolve(output, 'v2.html');
await writeFile(
  proposalPath,
  (await readFile(proposalPath, 'utf8')).replaceAll('href="index.html"', 'href="student.html"')
);
const portal = (await readFile(resolve(output, 'portal.html'), 'utf8'))
  .replaceAll('href="index.html"', 'href="student.html"');
await writeFile(studentPath, portal);
await rm(resolve(output, 'portal.html'));
console.log(`تم إنشاء معاينة GitHub Pages في ${output}`);
