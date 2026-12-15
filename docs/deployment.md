# تشغيل رِتل في الإنتاج

## أسرار البيئة

ضع القيم السرية في مدير أسرار الخادم ولا تسجلها في المستودع:

- `POSTGRES_PASSWORD`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `STORAGE_ACCESS_KEY`
- `STORAGE_SECRET_KEY`
- `ADMIN_APP_ORIGIN`
- `OTP_PROVIDER_URL`
- `OTP_PROVIDER_TOKEN`
- `QURAN_SOURCE_URL`
- `QURAN_SOURCE_TOKEN` عند طلبه من المصدر
- `QURAN_SOURCE_ID`
- `QURAN_SOURCE_VERSION`
- `QURAN_SOURCE_LICENSE`
- بيانات مزود WebRTC

## عقود المزوّدات الخارجية

### OTP

يرسل الخادم `POST` إلى `OTP_PROVIDER_URL` برأس
`Authorization: Bearer <OTP_PROVIDER_TOKEN>` وبالحمولة:

```json
{
  "to": "+201000000003",
  "message": "رمز التحقق في رِتل: 123456",
  "expiresInSeconds": 300
}
```

يجب أن يرد المزوّد بحالة 2xx. لا يعاد رمز التحقق إلى العميل في الإنتاج.

### المصحف

يجب أن يعيد `QURAN_SOURCE_URL` JSON موثقًا من المسارات التالية:

- `GET /surahs`
- `GET /surahs/:id/ayahs`
- `GET /pages/:page`

يمرر الخادم القيمة مع `requestId` دون توليد أو استبدال نص. شكل كل آية المتوقع
للواجهات: `{ "numberInSurah": 1, "text": "..." }`. يحظر الإنتاج إذا لم تكتمل
بيانات الهوية والإصدار والترخيص والرابط.

### الصوت المباشر

يستدعي الخادم `POST {WEBRTC_PROVIDER_URL}/rooms` مع:

```json
{
  "externalId": "booking:<booking-id>",
  "participantIds": ["student-id", "teacher-id"],
  "audioOnly": true,
  "recording": false
}
```

الرد المطلوب:

```json
{
  "roomId": "provider-room-id",
  "joinUrl": "https://..."
}
```

لا يحفظ رِتل رابطًا دائمًا أو مسار تسجيل. يجب اختبار إعداد المزوّد نفسه لضمان
عدم توفر التسجيل أو النسخ السحابي أو الإعادة الصوتية.

## النشر

```sh
docker compose -f compose.production.yaml build
docker compose -f compose.production.yaml up -d
```

تستخدم صور Docker ملف `package-lock.json` عبر `npm ci`. تشغّل الحاوية API أمر
`prisma migrate deploy` قبل بدء الخادم. ضع Reverse Proxy
خارج Docker لإنهاء TLS وتوجيه نطاق الـAPI ولوحة الإدارة.

## النسخ الاحتياطي

نسخة PostgreSQL يومية:

```sh
docker compose -f compose.production.yaml exec -T postgres pg_dump -U retel -Fc retel > retel.dump
```

فعّل Versioning ونسخًا يوميًا لتخزين MinIO الصوتي، واختبر استعادة نسخة كل
شهر. لا تعد قاعدة البيانات نسخة من ملفات الصوت والعكس.

## الاستعادة

أنشئ قاعدة فارغة، ثم:

```sh
pg_restore -U retel -d retel retel.dump
```

استعد ملفات Object Storage قبل فتح التطبيق للمستخدمين، ثم اختبر عداد الملفات
والروابط الموقعة وصلاحيات المستخدمين.

## شروط فتح الإنتاج

- RPO لا يتجاوز 24 ساعة وRTO موثق ومعتمد.
- مزود OTP الإنتاجي مفعّل، ولا يظهر رمز التطوير.
- مصدر المصحف وترخيصه معتمدان.
- مزود WebRTC يمنع التسجيل والسحابة المؤقتة للصوت.
- اختبار اختراق وعزل القسمين وتشفير TLS مكتمل.
- حسابات المتاجر والسيرفرات ومفاتيح الخدمات تحت ملكية الجهة المالكة.
