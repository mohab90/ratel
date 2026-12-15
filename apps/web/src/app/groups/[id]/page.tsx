'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { apiRequest, getToken } from '@/lib/api';

type Group = { id: string; title: string; level: string; topic: string | null; capacity: number; weekday: number; startsAtLocal: string; durationMinutes: number; teacher: { displayName: string }; _count: { members: number } };
const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export default function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [group, setGroup] = useState<Group | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    apiRequest<{ data: Group[] }>('/groups', {}, getToken()).then((result) => setGroup(result.data.find((item) => item.id === id) ?? null));
  }, [id]);

  async function join() {
    try {
      await apiRequest(`/groups/${id}/join`, { method: 'POST' }, getToken());
      setNotice('تم انضمامك للحلقة. تمت إضافة موعدها إلى مواعيدك.');
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'تعذر الانضمام');
    }
  }

  return <AppShell>{notice && <div className="alert">{notice}</div>}{group && <section className="group-detail">
    <div className="group-detail-hero"><span>مجانية • صوت مباشر فقط</span><h1>{group.title}</h1><p>{group.topic ?? 'حلقة تعليمية عملية أسبوعية في التجويد.'}</p><b>{group.teacher.displayName} • مقرئ معتمد</b></div>
    <div className="detail-grid">
      <article><span>الموعد</span><b>كل {days[group.weekday]}</b></article><article><span>التوقيت</span><b>{group.startsAtLocal}</b></article><article><span>المدة</span><b>{group.durationMinutes} دقيقة</b></article><article><span>المستوى</span><b>{group.level}</b></article>
    </div>
    <section className="content-panel"><h2>عن الحلقة</h2><p>تجتمع الحلقة أسبوعيًا عبر صوت مباشر. لا تسجل الجلسات ولا يحتفظ النظام بصوتها. تسجيلك الخاص داخل الحلقة يراه المقرئ وحده.</p><div className="capacity-bar large"><span style={{ width: `${group._count.members / group.capacity * 100}%` }} /></div><div className="capacity-label"><span>{group._count.members} مشاركًا</span><span>{group.capacity - group._count.members} مقعدًا متاحًا</span></div><button className="primary-button full" onClick={() => void join()}>الانضمام للحلقة مجانًا</button></section>
    <button className="secondary-button" onClick={() => router.push('/appointments')}>عرض مواعيدي</button>
  </section>}</AppShell>;
}
