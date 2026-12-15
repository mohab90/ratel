import { AppShell } from '@/components/app-shell';

export default function HelpPage() {
  return <AppShell><div className="page-heading"><div><span className="eyebrow">الدعم</span><h1>المساعدة والأسئلة الشائعة</h1><p>إرشادات مختصرة لاستخدام رِتل بأمان وراحة.</p></div></div><section className="faq-list">
    <details open><summary>هل رِتل مجاني بالكامل؟</summary><p>نعم. لا توجد اشتراكات أو رسوم أو عمولات أو بيع حصص.</p></details>
    <details><summary>هل أستطيع إرسال تسميع والمقرئ غير متصل؟</summary><p>نعم. يمكنك إرسال التسميع غير المتزامن، وستصل إليك إشعارات عندما يفتحه ويراجعه المقرئ.</p></details>
    <details><summary>هل تسجل الجلسات والمجموعات الصوتية؟</summary><p>لا. لا يحتفظ النظام بصوت الجلسة ولا يتيح تسجيلها أو إعادة بثها.</p></details>
    <details><summary>كيف أختار الآيات؟</summary><p>افتح المصحف، اختر السورة ثم الآية المطلوبة، واضغط سَمِّع المختار لنقل النطاق مباشرة إلى صفحة التسجيل.</p></details>
    <details><summary>هل يستطيع شخص من القسم الآخر رؤية تسميعاتي؟</summary><p>لا. المراجع والمحادثات والحلقات والتسجيلات مقيدة بالقسم والصلاحية على الخادم.</p></details>
  </section></AppShell>;
}
