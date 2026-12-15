const placeholders = ['replace-with-a-long-random-secret', 'replace-with-another-long-random-secret'];

export function validateEnvironment(): void {
  const required = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'STORAGE_ENDPOINT', 'STORAGE_ACCESS_KEY', 'STORAGE_SECRET_KEY'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`إعدادات البيئة ناقصة: ${missing.join(', ')}`);
  }

  if (process.env.NODE_ENV === 'production') {
    const productionMissing = [
      'ADMIN_APP_ORIGIN',
      'OTP_PROVIDER_URL',
      'OTP_PROVIDER_TOKEN',
      'QURAN_SOURCE_ID',
      'QURAN_SOURCE_VERSION',
      'QURAN_SOURCE_LICENSE',
      'QURAN_SOURCE_URL',
      'WEBRTC_PROVIDER_URL',
      'WEBRTC_PROVIDER_TOKEN'
    ].filter((key) => !process.env[key]);
    const hasPlaceholder = placeholders.some((value) => [process.env.JWT_ACCESS_SECRET, process.env.JWT_REFRESH_SECRET].includes(value));
    if (productionMissing.length || hasPlaceholder) {
      throw new Error(`لا يسمح ببدء الإنتاج قبل تهيئة المزودات والأسرار: ${productionMissing.join(', ')}`);
    }
  }
}

