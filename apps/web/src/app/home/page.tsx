'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';

type Teacher = { id: string; displayName: string; narrations: string[]; availabilityStatus: string };
type Group = { id: string; title: string; level: string; startsAtLocal: string; teacher: { displayName: string } };
type Profile = { studentProfile: { dailyGoalMinutes: number } | null };
type Recitation = { feedback: unknown[] };

export default function HomePage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [dailyGoal, setDailyGoal] = useState(15);
  const [completedRecitations, setCompletedRecitations] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getToken();
    Promise.all([
      apiRequest<{ data: Teacher[] }>('/teachers?availableNow=true', {}, token),
      apiRequest<{ data: Group[] }>('/groups', {}, token),
      apiRequest<{ data: Profile }>('/me', {}, token),
      apiRequest<{ data: Recitation[] }>('/recitations', {}, token)
    ]).then(([teacherRows, groupRows, profile, recitations]) => {
      setTeachers(teacherRows.data.slice(0, 3));
      setGroups(groupRows.data.slice(0, 3));
      setDailyGoal(profile.data.studentProfile?.dailyGoalMinutes ?? 15);
      setCompletedRecitations(recitations.data.filter((item) => item.feedback.length).length);
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'تعذر تحميل الصفحة'));
  }, []);

  return <AppShell>
    <div className="page-heading">
      <div><span className="eyebrow">بداية موفقة</span><h1>كيف تحب أن تتعلم اليوم؟</h1><p>اختر مسارك أو تابع رحلتك مع القرآن والمقرئين المعتمدين.</p></div>
      <Link className="primary-button" href="/record"><Icon name="mic" /> تسميع جديد</Link>
    </div>
    {error && <div className="alert error">{error}</div>}
    <section className="journey-grid">
      <article className="hero-card"><span className="hero-kicker">✦ رحلة النور تبدأ بخطوة</span><h2>حان وقت تسميعك</h2><p>سجّل تلاوتك من متصفحك، وأرسلها لمقرئ معتمد ليصححها بالصوت والكلمة.</p><Link className="light-button" href="/record">ابدأ التسميع <Icon name="arrow" /></Link><div className="hero-art" aria-hidden="true"><span className="hero-orbit" /><span className="hero-star">✦</span><span className="hero-book">﴾﴿</span></div></article>
      <article className="progress-card"><div className="progress-ring"><b>{dailyGoal}د</b></div><div><span>وردك اليومي</span><h3>{completedRecitations} تسميعات مكتملة</h3><p>واصل تسجيل وردك اليومي لتبني تقدمًا حقيقيًا.</p></div></article>
    </section>
    <section className="quick-grid">
      <Link href="/teachers" className="quick-card"><span><Icon name="teacher" /></span><h3>المقرئون المتاحون</h3><p>اختر مقرئًا معتمدًا من قسمك وتواصل معه مباشرة.</p></Link>
      <Link href="/groups" className="quick-card gold"><span><Icon name="group" /></span><h3>حلقات التجويد</h3><p>تعلّم جماعي أسبوعي مجاني وبصوت مباشر.</p></Link>
      <Link href="/quran" className="quick-card blue"><span><Icon name="quran" /></span><h3>المصحف التفاعلي</h3><p>ابحث، حدد الآيات، احفظ موضعك، وابدأ التسميع.</p></Link>
    </section>
    <div className="dashboard-columns">
      <section className="content-panel">
        <div className="section-head"><h2>مقرئون متاحون الآن</h2><Link href="/teachers">عرض الكل</Link></div>
        {teachers.map((teacher) => <Link key={teacher.id} className="teacher-row" href={`/teachers/${teacher.id}`}><span className="avatar-letter">{teacher.displayName.slice(0, 1)}</span><span className="row-main"><b>{teacher.displayName}</b><small>{teacher.narrations.join(' • ') || 'مقرئ معتمد'}</small></span><span className="status-pill">{teacher.availabilityStatus === 'AVAILABLE' ? 'متاح الآن' : 'يقبل التسجيلات'}</span></Link>)}
        {!teachers.length && <div className="empty-inline">لا يوجد مقرئون متاحون الآن. اعرض المواعيد القادمة.</div>}
      </section>
      <section className="content-panel">
        <div className="section-head"><h2>حلقات مفتوحة</h2><Link href="/groups">استكشف</Link></div>
        {groups.map((group) => <Link key={group.id} className="group-row" href={`/groups/${group.id}`}><span className="group-icon"><Icon name="group" /></span><span className="row-main"><b>{group.title}</b><small>{group.teacher.displayName} • {group.startsAtLocal}</small></span><span className="level-badge">{group.level}</span></Link>)}
        {!groups.length && <div className="empty-inline">لا توجد حلقات مفتوحة حاليًا.</div>}
      </section>
    </div>
  </AppShell>;
}

