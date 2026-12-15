import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const envPath = resolve(root, '.env');

if (!existsSync(envPath)) {
  await copyFile(resolve(root, '.env.example'), envPath);
}

let content = await readFile(envPath, 'utf8');
const values = {
  JWT_ACCESS_SECRET: randomBytes(48).toString('base64url'),
  JWT_REFRESH_SECRET: randomBytes(48).toString('base64url'),
  SEED_ADMIN_PHONE: '+201000000001',
  SEED_TEACHER_PHONE: '+201000000002',
  SEED_STUDENT_PHONE: '+201000000003',
  SEED_DEMO_DATA: 'true',
  QURAN_SOURCE_PROVIDER: 'quran-json',
  QURAN_SOURCE_ID: 'risan/quran-json',
  QURAN_SOURCE_VERSION: 'uthmani',
  QURAN_SOURCE_LICENSE: 'https://github.com/risan/quran-json/blob/main/LICENSE.txt',
  QURAN_SOURCE_URL: 'https://quran-json.risanb.com',
  WEBRTC_DEMO_PROVIDER: 'jitsi'
};

for (const [key, value] of Object.entries(values)) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  content = pattern.test(content)
    ? content.replace(pattern, line)
    : `${content.trimEnd()}\n${line}\n`;
}

await writeFile(envPath, content, { mode: 0o600 });
console.log('تم إنشاء إعدادات التطوير المحلية في .env.');
console.log('أرقام تجربة فقط: الإدارة +201000000001، المقرئ +201000000002، الطالب +201000000003.');

