# تطبيق رِتل للهاتف

تطبيق Flutter للطلاب على Android وiOS. يشمل OTP، تجديد الجلسة، المقرئين،
التسجيل والرفع، التسميع الفوري، الحجوزات، الحلقات، المصحف، الرسائل والإشعارات.

```sh
flutter pub get
flutter analyze
flutter test
flutter run --dart-define=RETEL_API_URL=http://10.0.2.2:3000/api/v1
```

صُدرت منصات `android/` و`ios/` في المصدر، وأضيفت صلاحية الميكروفون. قبل نشر
الإصدار، عيّن عنوان API عبر HTTPS، مفتاح توقيع Android، وملف اعتماد Apple
وشهادات الإشعارات في بيئة المؤسسة.
