'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';

type Booking = { id: string; status: string; serviceType: string; slot: { startsAt: string; endsAt: string } };

export default function AppointmentsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    apiRequest<{ data: Booking[] }>('/bookings', {}, getToken()).then((result) => setBookings(result.data));
  }, []);

  async function cancel(id: string) {
    if (!window.confirm('هل تريد إلغاء هذا الموعد؟')) return;
    await apiRequest(`/bookings/${id}/cancel`, { method: 'POST' }, getToken());
    setBookings((items) => items.map((item) => item.id === id ? { ...item, status: 'CANCELLED' } : item));
    setNotice('تم إلغاء الموعد وإعادة الفتحة للمقرئ.');
  }

  async function join(id: string) {
    try {
      const result = await apiRequest<{ data: { joinUrl: string } }>(
        `/bookings/${id}/live-session`,
        { method: 'POST' },
        getToken()
      );
      window.open(result.data.joinUrl, '_blank', 'noopener,noreferrer');
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'تعذر فتح الجلسة');
    }
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">جدول رحلتك</span><h1>مواعيدي</h1><p>جلساتك الفردية وحجوزات الحلقات القادمة في مكان واحد.</p></div><Link className="primary-button" href="/teachers"><Icon name="calendar" /> حجز موعد جديد</Link></div>
    {notice && <div className="alert">{notice}</div>}
    <div className="appointment-list">
      {bookings.map((booking) => {
        const start = new Date(booking.slot.startsAt);
        return <article className="appointment-card" key={booking.id}><div className="date-block"><span>{start.toLocaleDateString('ar', { weekday: 'short' })}</span><b>{start.toLocaleDateString('ar', { day: 'numeric' })}</b><small>{start.toLocaleDateString('ar', { month: 'short' })}</small></div><div className="appointment-main"><h2>{booking.serviceType === 'TASMEE' ? 'جلسة تسميع فردية' : 'جلسة تجويد فردية'}</h2><p>{start.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })} • صوت مباشر • غير مسجلة</p><span className={`status-pill ${booking.status === 'CANCELLED' ? 'danger' : ''}`}>{booking.status === 'CONFIRMED' ? 'مؤكد' : booking.status === 'CANCELLED' ? 'ملغى' : 'مكتمل'}</span></div>{booking.status === 'CONFIRMED' && <div className="appointment-actions"><button className="primary-button compact" onClick={() => void join(booking.id)}>الدخول للجلسة</button><button className="secondary-button compact danger-text" onClick={() => void cancel(booking.id)}>إلغاء</button></div>}</article>;
      })}
      {!bookings.length && <div className="empty-state"><Icon name="calendar" size={42} /><h2>لا توجد مواعيد بعد</h2><p>اختر مقرئًا واعرض جدول مواعيده المتاحة.</p><Link className="primary-button" href="/teachers">استعراض المقرئين</Link></div>}
    </div>
  </AppShell>;
}

