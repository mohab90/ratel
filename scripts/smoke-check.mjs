import { setTimeout as delay } from 'node:timers/promises';

const checks = [
  ['API', 'http://localhost:3000/api/v1/health'],
  ['موقع العملاء', 'http://localhost:3002/home'],
  ['بوابة المقرئ والإدارة', 'http://localhost:3001/portal'],
  ['MinIO', 'http://localhost:9000/minio/health/live']
];

let failed = false;
for (const [name, url] of checks) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    console.log(`${response.ok ? '✓' : '✕'} ${name}: ${response.status}`);
    failed ||= !response.ok;
  } catch (error) {
    console.log(`✕ ${name}: غير متاح (${error.message})`);
    failed = true;
  }
  await delay(150);
}

if (failed) process.exitCode = 1;

