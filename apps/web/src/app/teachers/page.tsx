'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';

type Teacher = { id: string; displayName: string; bio: string | null; narrations: string[]; acceptsTasmee: boolean; acceptsTajweed: boolean; availabilityStatus: string; user: { lastSeenAt: string | null } };

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [query, setQuery] = useState('');
  const [service, setService] = useState('');
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    try {
      const params = new URLSearchParams();
      if (service) params.set('service', service);
      if (available) params.set('availableNow', 'true');
      const result = await apiRequest<{ data: Teacher[] }>(`/teachers${params.size ? `?${params}` : ''}`, {}, getToken());
      setTeachers(result.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر تحميل المقرئين');
    }
  }

  useEffect(() => { void load(); }, [service, available]);
  const filtered = teachers.filter((teacher) => `${teacher.displayName} ${teacher.narrations.join(' ')}`.includes(query));

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">معلمون موثوقون</span><h1>المقرئون المعتمدون</h1><p>كل المقرئين المعروضين معتمدون من الإدارة وموافقون لقسم حسابك.</p></div></div>
    <div className="filter-bar">
      <label className="search-box"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم المقرئ أو الرواية" /></label>
      <select value={service} onChange={(event) => setService(event.target.value)}><option value="">كل الخدمات</option><option value="TASMEE">التسميع</option><option value="INDIVIDUAL_TAJWEED">التجويد الفردي</option></select>
      <button className={`filter-toggle ${available ? 'active' : ''}`} onClick={() => setAvailable(!available)}>● متاحون الآن</button>
    </div>
    {error && <div className="alert error">{error}</div>}
    <div className="teacher-grid">
      {filtered.map((teacher) => <article className="teacher-card" key={teacher.id}>
        <div className="teacher-card-head"><span className="teacher-avatar">{teacher.displayName.slice(0, 1)}</span><span className={`status-pill ${teacher.availabilityStatus !== 'AVAILABLE' ? 'warm' : ''}`}>{teacher.availabilityStatus === 'AVAILABLE' ? 'متاح الآن' : 'يقبل التسجيلات'}</span></div>
        <h2>{teacher.displayName}</h2>
        <p>{teacher.bio ?? 'مقرئ معتمد في رِتل، يسعد بمساعدتك في رحلتك القرآنية.'}</p>
        <div className="tags">{teacher.narrations.map((item) => <span key={item}>{item}</span>)}{teacher.acceptsTasmee && <span>تسميع</span>}{teacher.acceptsTajweed && <span>تجويد</span>}</div>
        <div className="teacher-card-actions"><Link className="primary-button" href={`/teachers/${teacher.id}`}>عرض الملف والمواعيد</Link><Link className="secondary-button" href={`/record?teacherId=${teacher.id}`}><Icon name="mic" /> إرسال تسميع</Link></div>
      </article>)}
    </div>
    {!filtered.length && <div className="empty-state"><Icon name="teacher" size={42} /><h2>لا توجد نتائج مطابقة</h2><p>جرّب تغيير البحث أو عرض جميع الخدمات.</p></div>}
  </AppShell>;
}

