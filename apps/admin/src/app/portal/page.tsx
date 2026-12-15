import Link from 'next/link';

export default function PortalPage() {
  return (
    <main className="portal-page">
      <img className="portal-logo-image" src="/retel-logo.jpg" alt="شعار رِتل" />
      <div className="portal-logo">رِتــل</div>
      <div className="portal-verse">رَتِّلِ الْقُرْآنَ تَرْتِيلًا</div>
      <h1>مرحبًا بك في بوابة رِتل</h1>
      <p>اختر مساحة العمل المناسبة لحسابك.</p>
      <div className="portal-cards">
        <Link className="portal-card" href="/teacher">
          <span>🎙</span>
          <h2>لوحة المقرئ</h2>
          <p>التوفر والتسميعات والتصحيح والمواعيد والحلقات</p>
        </Link>
        <Link className="portal-card" href="/">
          <span>♢</span>
          <h2>لوحة الإدارة</h2>
          <p>الاعتمادات والمستخدمون والبلاغات وسجل التدقيق</p>
        </Link>
      </div>
    </main>
  );
}
