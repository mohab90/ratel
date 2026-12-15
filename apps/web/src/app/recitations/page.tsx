'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';

type Feedback = { id: string; verdict: string; note: string | null; ayahSurah: number; ayahNumber: number; audioUrl?: string };
type Recitation = { id: string; surahFrom: number; ayahFrom: number; ayahTo: number; status: string; submittedAt: string; audioUrl?: string; feedback: Feedback[] };

export default function RecitationsPage() {
  const [items, setItems] = useState<Recitation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ data: Recitation[] }>('/recitations', {}, getToken()).then((result) => setItems(result.data));
  }, []);

  async function details(id: string) {
    const result = await apiRequest<{ data: Recitation }>(`/recitations/${id}`, {}, getToken());
    setItems((current) => current.map((item) => item.id === id ? result.data : item));
    setSelected(selected === id ? null : id);
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">رحلتك التعليمية</span><h1>تسميعاتي</h1><p>تابع كل تسجيل وملاحظاته الصوتية والنصية من مكان واحد.</p></div><Link className="primary-button" href="/record"><Icon name="mic" /> تسميع جديد</Link></div>
    <div className="recitation-list">
      {items.map((item) => <article className="recitation-card" key={item.id}>
        <div className="recitation-summary"><span className="recitation-icon"><Icon name="mic" /></span><div className="row-main"><b>السورة {item.surahFrom} • الآيات {item.ayahFrom}–{item.ayahTo}</b><small>{new Date(item.submittedAt).toLocaleString('ar')}</small></div><span className={`status-pill ${item.feedback.length ? '' : 'warm'}`}>{item.feedback.length ? 'تم التصحيح' : item.status === 'OPENED' ? 'شاهد المقرئ التسجيل' : 'قيد المراجعة'}</span><button className="secondary-button compact" onClick={() => void details(item.id)}>{selected === item.id ? 'إخفاء' : 'التفاصيل'}</button></div>
        {selected === item.id && <div className="feedback-section">
          <audio controls src={item.audioUrl} className="preview-audio" />
          <h3>ملاحظات المقرئ ({item.feedback.length})</h3>
          {item.feedback.map((feedback) => <article className="feedback-item" key={feedback.id}><span className="ayah-badge">سورة {feedback.ayahSurah} • آية {feedback.ayahNumber}</span><p>{feedback.note ?? 'مراجعة صوتية فقط'}</p>{feedback.audioUrl && <audio controls src={feedback.audioUrl} />}</article>)}
          {!item.feedback.length && <p className="muted">التصحيحات ستظهر هنا فور إرسالها من المقرئ.</p>}
          <Link className="primary-button" href={`/record?surah=${item.surahFrom}&from=${item.ayahFrom}&to=${item.ayahTo}`}>إعادة تسميع المقطع</Link>
        </div>}
      </article>)}
      {!items.length && <div className="empty-state"><Icon name="mic" size={42} /><h2>لم ترسل تسميعًا بعد</h2><p>ابدأ أول تسجيل لك وارسله إلى مقرئ معتمد.</p><Link className="primary-button" href="/record">تسجيل الآن</Link></div>}
    </div>
  </AppShell>;
}
