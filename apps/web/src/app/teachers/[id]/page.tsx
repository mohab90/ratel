'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { apiRequest, getToken } from '@/lib/api';

type Teacher = { id: string; displayName: string; bio: string | null; narrations: string[]; acceptsTasmee: boolean; acceptsTajweed: boolean; availabilityStatus: string; user: { lastSeenAt: string | null } };
type Slot = { id: string; serviceType: string; startsAt: string; endsAt: string };

export default function TeacherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<{ data: Teacher }>(`/teachers/${id}`, {}, getToken()),
      apiRequest<{ data: Slot[] }>(`/teachers/${id}/availability`, {}, getToken())
    ]).then(([teacherResult, slotResult]) => {
      setTeacher(teacherResult.data);
      setSlots(slotResult.data);
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'تعذر تحميل المقرئ'));
  }, [id]);

  async function book(slotId: string) {
    try {
      await apiRequest('/bookings', { method: 'POST', body: JSON.stringify({ slotId }) }, getToken());
      setNotice('تم تأكيد الحجز، ستجده في صفحة مواعيدك.');
      setSlots((current) => current.filter((slot) => slot.id !== slotId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر الحجز');
    }

  }

  async function startConversation() {
    try {
      const result = await apiRequest<{ data: { id: string } }>('/messages/conversations', {
        method: 'POST',
        body: JSON.stringify({ teacherId: id })
      }, getToken());
      router.push(`/messages?conversation=${result.data.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر بدء المحادثة');
    }
  }

  return <AppShell>
    {error && <div className="alert error">{error}</div>}
    {notice && <div className="alert">{notice}</div>}
    {teacher && <>
      <section className="profile-hero">
        <span className="teacher-avatar large">{teacher.displayName.slice(0, 1)}</span>
        <div><span className="verified">✓ مقرئ معتمد من رِتل</span><h1>{teacher.displayName}</h1><p>{teacher.bio ?? 'معلم للقرآن الكريم والتجويد، ومتخصص في التصحيح والتعليم الفردي.'}</p><div className="tags">{teacher.narrations.map((item) => <span key={item}>{item}</span>)}</div></div>
        <div className="profile-actions"><Link className="primary-button" href={`/record?teacherId=${teacher.id}`}>إرسال تسميع</Link><button className="secondary-button" onClick={() => void startConversation()}>مراسلة المقرئ</button></div>
      </section>
      <div className="detail-columns">
        <section className="content-panel">
          <div className="section-head"><h2>المواعيد المتاحة</h2><span>يُثبت الحجز تلقائيًا</span></div>
          {slots.map((slot) => <article className="slot-row" key={slot.id}>
            <div className="slot-date"><b>{new Date(slot.startsAt).toLocaleDateString('ar', { day: 'numeric' })}</b><span>{new Date(slot.startsAt).toLocaleDateString('ar', { weekday: 'short' })}</span></div>
            <div className="row-main"><b>{slot.serviceType === 'TASMEE' ? 'تسميع فردي' : 'تجويد فردي'}</b><small>{new Date(slot.startsAt).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })} • {Math.round((new Date(slot.endsAt).getTime() - new Date(slot.startsAt).getTime()) / 60000)} دقيقة</small></div>
            <button className="primary-button compact" onClick={() => void book(slot.id)}>تأكيد الحجز</button>
          </article>)}
          {!slots.length && <div className="empty-inline">لا توجد مواعيد متاحة حاليًا، ويمكنك إرسال تسميع غير متزامن.</div>}
        </section>
        <aside className="content-panel profile-facts">
          <h2>عن المقرئ</h2>
          <div><span>التسميع الفردي</span><b>{teacher.acceptsTasmee ? 'متاح' : 'غير متاح'}</b></div>
          <div><span>التجويد الفردي</span><b>{teacher.acceptsTajweed ? 'متاح' : 'غير متاح'}</b></div>
          <div><span>حالة الظهور</span><b>{teacher.availabilityStatus === 'AVAILABLE' ? 'متاح الآن' : 'غير متصل حاليًا'}</b></div>
          <div><span>آخر ظهور</span><b>{teacher.user.lastSeenAt ? new Date(teacher.user.lastSeenAt).toLocaleDateString('ar') : 'حديث'}</b></div>
        </aside>
      </div>
    </>}
  </AppShell>;
}

