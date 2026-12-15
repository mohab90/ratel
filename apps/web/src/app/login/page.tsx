'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [section, setSection] = useState('MEN');
  const [adult, setAdult] = useState(false);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [developmentCode, setDevelopmentCode] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (!sent) {
        const result = await apiRequest<{ data: { developmentCode?: string } }>('/auth/otp/request', {
          method: 'POST',
          body: JSON.stringify({ phone })
        });
        setSent(true);
        if (result.data.developmentCode) {
          setDevelopmentCode(result.data.developmentCode);
          setCode(result.data.developmentCode);
        }
        return;
      }
      const result = await apiRequest<{ data: { accessToken: string; refreshToken: string } }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code, name, section, isAdult: adult })
      });
      window.localStorage.setItem('retel.web.access', result.data.accessToken);
      window.localStorage.setItem('retel.web.refresh', result.data.refreshToken);
      router.replace('/home');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر تسجيل الدخول');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <img className="landing-logo-image" src="/retel-logo.jpg" alt="شعار رِتل" />
        <div className="landing-logo">رِتــل</div>
        <div className="brand-verse">رَتِّلِ الْقُرْآنَ تَرْتِيلًا</div>
        <h1>رحلتك إلى القرآن تبدأ بخطوة</h1>
        <p>تسميع صحيح، تجويد أصيل، ومرافقة من معلمين معتمدين في بيئة خيرية آمنة.</p>
        <div className="landing-quote">﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾</div>
      </section>
      <section className="login-card">
        <span className="eyebrow">منصة خيرية مجانية بالكامل</span>
        <h2>{sent ? 'تحقق من هاتفك' : 'أهلًا بك في رِتل'}</h2>
        <p>ادخل رقم هاتفك للانضمام أو تسجيل الدخول.</p>
        {error && <div className="alert error">{error}</div>}
        {developmentCode && <div className="alert">رمز بيئة التطوير: <b>{developmentCode}</b></div>}
        <form onSubmit={submit}>
          <label className="field">رقم الهاتف الدولي<input required disabled={sent} dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+201000000000" /></label>
          {sent && <>
            <label className="field">الاسم<input required value={name} onChange={(event) => setName(event.target.value)} /></label>
            <label className="field">القسم<select value={section} onChange={(event) => setSection(event.target.value)}><option value="MEN">قسم الرجال</option><option value="WOMEN">قسم النساء</option></select></label>
            <label className="check-field"><input type="checkbox" checked={adult} onChange={(event) => setAdult(event.target.checked)} /> أقر أنني أبلغ سن الرشد بحسب شروط الخدمة</label>
            <label className="field">رمز التحقق<input required inputMode="numeric" dir="ltr" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} /></label>
          </>}
          <button className="primary-button full" disabled={busy}>{busy ? 'لحظة واحدة…' : sent ? 'دخول إلى رِتل' : 'إرسال رمز التحقق'}</button>
        </form>
        <small className="privacy-note">رقم الهاتف والقسم محفوظان وفق سياسة الخصوصية، ولا يُعرضان للآخرين.</small>
      </section>
    </main>
  );
}

