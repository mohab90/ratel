'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';

type Group = { id: string; title: string; level: string; topic: string | null; capacity: number; weekday: number; startsAtLocal: string; teacher: { displayName: string }; _count: { members: number } };
const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    apiRequest<{ data: Group[] }>('/groups', {}, getToken()).then((result) => setGroups(result.data)).catch(() => setNotice('تعذر تحميل الحلقات'));
  }, []);

  async function join(id: string) {
    try {
      await apiRequest(`/groups/${id}/join`, { method: 'POST' }, getToken());
      setNotice('تم انضمامك للحلقة. ستجد موعدها في مواعيدك.');
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'تعذر الانضمام');
    }
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">تعلم بالمشاركة</span><h1>حلقات التجويد</h1><p>حلقات أسبوعية مجانية بصوت مباشر، من قسمك وتحت إشراف مقرئين معتمدين.</p></div></div>
    {notice && <div className="alert">{notice}</div>}
    <label className="search-box wide"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن حلقة أو مستوى أو موضوع" /></label>
    <div className="group-grid">
      {groups.filter((group) => `${group.title} ${group.level} ${group.topic ?? ''}`.includes(query)).map((group) => <article className="group-card" key={group.id}>
        <div className="group-cover"><span>{group.level}</span><Icon name="group" size={44} /></div>
        <div className="group-content"><h2>{group.title}</h2><p>{group.topic ?? 'رحلة تعليمية عملية في أحكام التجويد والقراءة الصحيحة.'}</p><div className="group-teacher"><span className="avatar-letter small">{group.teacher.displayName.slice(0, 1)}</span><span><b>{group.teacher.displayName}</b><small>كل {days[group.weekday]} • {group.startsAtLocal}</small></span></div><div className="capacity-bar"><span style={{ width: `${Math.min(100, group._count.members / group.capacity * 100)}%` }} /></div><div className="capacity-label"><span>{group._count.members} من {group.capacity} مشاركًا</span><span>{group.capacity - group._count.members} مقعد</span></div><div className="group-actions"><button className="primary-button" onClick={() => void join(group.id)}>انضمام مجاني</button><Link className="secondary-button" href={`/groups/${group.id}`}>تفاصيل</Link></div></div>
      </article>)}
    </div>
    {!groups.length && <div className="empty-state"><Icon name="group" size={46} /><h2>لا توجد حلقات مفتوحة حاليًا</h2><p>ستظهر هنا الحلقات الجديدة من مقرئي قسمك فور فتحها.</p></div>}
  </AppShell>;
}

