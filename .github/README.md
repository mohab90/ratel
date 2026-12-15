# GitHub delivery

- `ci.yml` يبني ويختبر الويب والـAPI والهاتف.
- `pages.yml` ينشر نموذج الواجهات الثابت من مجلد `prototype/`.
- `.devcontainer/devcontainer.json` يهيئ البيئة الكاملة في GitHub Codespaces.

صفحة Pages نسخة عرض تفاعلية ببيانات افتراضية وليست نظام إنتاج. لتشغيل النظام
الكامل افتح Codespaces ثم شغّل `npm run start:local`.
