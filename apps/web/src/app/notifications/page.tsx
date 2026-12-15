'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';

type Notification = { id: string; type: string; payload: Record<string, unknown>; readAt: string | null; createdAt: string };
const labels: Record<string, string> = {
  RECITATION_RECEIVED: 'وصل تسميع جديد',
  RECITATION_REVIEWED: 'تصحيح جديد لتسميعك',
  BOOKING_CONFIRMED: 'تم تأكيد الموعد',
  GROUP_JOINED: 'تم انضمامك للحلقة',
  MESSAGE_RECEIVED: 'لديك رسالة جديدة',
  TEACHER_APPLICATION_UPDATED: 'تحديث في طلب الاعتماد',
  IMMEDIATE_ACCEPTED: 'قبل المقرئ طلب التسميع',
  IMMEDIATE_REJECTED: 'تعذر قبول الطلب الفوري'
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);

  async function load() {
    const result = await apiRequest<{ data: Notification[] }>('/notifications', {}, getToken());
    setItems(result.data);
  }
  useEffect(() => { void load(); }, []);

  async function read(id: string) {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }, getToken());
    setItems((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">آخر تحديثات رحلتك</span><h1>الإشعارات</h1><p>التصحيحات والمواعيد والرسائل والتحديثات المهمة.</p></div><button className="secondary-button" onClick={async () => { await apiRequest('/notifications/read-all', { method: 'PATCH' }, getToken()); await load(); }}>تحديد الكل مقروءًا</button></div>
    <div className="notification-list">
      {items.map((item) => <button key={item.id} className={`notification-item ${item.readAt ? '' : 'unread'}`} onClick={() => void read(item.id)}><span><Icon name="bell" /></span><div><b>{labels[item.type] ?? 'تحديث جديد من رِتل'}</b><small>{new Date(item.createdAt).toLocaleString('ar')}</small></div>{!item.readAt && <i />}</button>)}
      {!items.length && <div className="empty-state"><Icon name="bell" size={42} /><h2>لا توجد إشعارات</h2><p>ستظهر هنا التحديثات المهمة في رحلتك.</p></div>}
    </div>
  </AppShell>;
}

