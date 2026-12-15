'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken, uploadFile } from '@/lib/api';

type Profile = { name: string | null; phone: string; section: string; timeZone: string; roles: string[]; studentProfile: { dailyGoalMinutes: number } | null; teacherProfile: { approvalStatus: string } | null };
type TeacherApplication = { id: string; status: string; decisionReason: string | null };

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(15);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [application, setApplication] = useState<TeacherApplication | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [narrations, setNarrations] = useState('حفص');
  const [bio, setBio] = useState('');
  const [acceptsTasmee, setAcceptsTasmee] = useState(true);
  const [acceptsTajweed, setAcceptsTajweed] = useState(false);
  const [credential, setCredential] = useState<File | null>(null);
  const [sample, setSample] = useState<File | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    apiRequest<{ data: Profile }>('/me', {}, getToken()).then((result) => {
      setProfile(result.data);
      setName(result.data.name ?? '');
      setGoal(result.data.studentProfile?.dailyGoalMinutes ?? 15);
    });
    apiRequest<{ data: TeacherApplication | null }>('/teacher-applications/me', {}, getToken())
      .then((result) => setApplication(result.data));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    await apiRequest('/me', { method: 'PATCH', body: JSON.stringify({ name, dailyGoalMinutes: goal }) }, getToken());
    setNotice('تم حفظ إعدادات حسابك');
  }

  async function uploadApplicationFile(applicationId: string, kind: string, file: File) {
    const contentType = file.type || (kind === 'CREDENTIAL' ? 'application/pdf' : 'audio/mpeg');
    const result = await apiRequest<{ data: { uploadUrl: string; storageKey: string } }>(
      `/teacher-applications/${applicationId}/upload-url`,
      { method: 'POST', body: JSON.stringify({ kind, contentType, size: file.size }) },
      getToken()
    );
    await uploadFile(result.data.uploadUrl, file, contentType);
    await apiRequest(
      `/teacher-applications/${applicationId}/files`,
      { method: 'POST', body: JSON.stringify({ kind, storageKey: result.data.storageKey }) },
      getToken()
    );
  }

  async function applyAsTeacher(event: FormEvent) {
    event.preventDefault();
    setApplying(true);
    setError('');
    try {
      let current = application;
      const canCreateNew = !current || current.status === 'REJECTED';
      if (canCreateNew) {
        const result = await apiRequest<{ data: TeacherApplication }>('/teacher-applications', {
          method: 'POST',
          body: JSON.stringify({
            displayName: displayName || profile?.name || 'مقرئ رِتل',
            bio: bio || undefined,
            narrations: narrations.split('،').map((item) => item.trim()).filter(Boolean),
            acceptsTasmee,
            acceptsTajweed
          })
        }, getToken());
        current = result.data;
        setApplication(current);
      }
      if (!current) throw new Error('تعذر إنشاء طلب الاعتماد');
      if (credential) await uploadApplicationFile(current.id, 'CREDENTIAL', credential);
      if (sample) await uploadApplicationFile(current.id, 'RECITATION_SAMPLE', sample);
      setNotice('تم حفظ طلب الاعتماد والمرفقات، وستصلك نتيجة المراجعة في الإشعارات');
      setCredential(null);
      setSample(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر حفظ طلب الاعتماد');
    } finally {
      setApplying(false);
    }
  }

  async function logout() {
    await apiRequest('/auth/logout', { method: 'POST' }, getToken()).catch(() => undefined);
    window.localStorage.removeItem('retel.web.access');
    window.localStorage.removeItem('retel.web.refresh');
    router.replace('/login');
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">حسابك الآمن</span><h1>ملفي الشخصي</h1><p>بياناتك، رحلتك، إعداداتك، وتسميعاتك.</p></div></div>
    {notice && <div className="alert">{notice}</div>}
    {error && <div className="alert error">{error}</div>}
    <div className="profile-layout">
      <aside className="profile-summary content-panel"><span className="profile-avatar">{profile?.name?.slice(0, 1) ?? 'ر'}</span><h2>{profile?.name ?? 'مستخدم رِتل'}</h2><p>{profile?.section === 'WOMEN' ? 'قسم النساء' : 'قسم الرجال'}</p><span className="verified">حساب موثق برقم الهاتف</span><nav><Link href="/recitations"><Icon name="mic" /><span><b>تسميعاتي</b><small>التسجيلات والمراجعات</small></span></Link><Link href="/appointments"><Icon name="calendar" /><span><b>مواعيدي</b><small>الجلسات والحلقات</small></span></Link><Link href="/messages"><Icon name="message" /><span><b>الرسائل</b><small>التواصل مع مقرئيك</small></span></Link></nav></aside>
      <section className="content-panel settings-panel"><h2>إعدادات الحساب</h2><form onSubmit={save}><label className="field">الاسم<input value={name} onChange={(event) => setName(event.target.value)} /></label><label className="field">رقم الهاتف<input disabled value={profile?.phone ?? ''} /></label><label className="field">الورد اليومي بالدقائق<input min={5} max={180} type="number" value={goal} onChange={(event) => setGoal(Number(event.target.value))} /></label><label className="field">القسم<input disabled value={profile?.section === 'WOMEN' ? 'قسم النساء' : 'قسم الرجال'} /></label><div className="privacy-card">لا يمكن تغيير القسم ذاتيًا. أي استثناء إداري حساس يتطلب مراجعة وسجل تدقيق.</div><button className="primary-button" type="submit">حفظ التغييرات</button></form><hr /><div className="settings-links"><Link href="/privacy">الخصوصية وسياسة التسجيلات</Link><Link href="/help">المساعدة والأسئلة الشائعة</Link><button className="danger-link" onClick={() => void logout()}>تسجيل الخروج</button></div></section>
      <section className="content-panel settings-panel">
        <h2>الانضمام كمقرئ</h2>
        <p className="muted">يخضع قبول المقرئين لمراجعة المؤهل والعينات الصوتية قبل ظهور الملف للطلاب.</p>
        {profile?.teacherProfile?.approvalStatus === 'APPROVED' ? <div className="privacy-card">تم اعتمادك كمقرئ. استخدم بوابة المقرئين لإدارة التسميعات والمواعيد.</div> :
        <form onSubmit={applyAsTeacher}>
          {application && <div className="notice">حالة الطلب: <b>{application.status}</b>{application.decisionReason ? ` — ${application.decisionReason}` : ''}</div>}
          {(!application || application.status === 'REJECTED') && <>
            <label className="field">اسم العرض للمقرئ<input required value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>
            <label className="field">الروايات والتخصصات<input required value={narrations} onChange={(event) => setNarrations(event.target.value)} placeholder="حفص، ورش" /></label>
            <label className="field">نبذة وخبرة المقرئ<textarea rows={4} value={bio} onChange={(event) => setBio(event.target.value)} /></label>
            <label className="check-field"><input type="checkbox" checked={acceptsTasmee} onChange={(event) => setAcceptsTasmee(event.target.checked)} /> أستقبل التسميع</label>
            <label className="check-field"><input type="checkbox" checked={acceptsTajweed} onChange={(event) => setAcceptsTajweed(event.target.checked)} /> أستقبل تعليم التجويد</label>
          </>}
          <label className="field">مؤهل أو إجازة PDF/صورة<input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => setCredential(event.target.files?.[0] ?? null)} /></label>
          <label className="field">عينة صوتية للتلاوة<input type="file" accept="audio/*" onChange={(event) => setSample(event.target.files?.[0] ?? null)} /></label>
          <button className="primary-button full" disabled={applying || application?.status === 'SUSPENDED' || (!credential && !sample && !!application && application.status !== 'REJECTED')}>{applying ? 'جارٍ الحفظ…' : application && application.status !== 'REJECTED' ? 'رفع المرفقات الإضافية' : 'إرسال طلب الاعتماد'}</button>
        </form>}
      </section>
    </div>
  </AppShell>;
}
