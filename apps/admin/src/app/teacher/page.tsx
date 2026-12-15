'use client';

import { FormEvent, useEffect, useState } from 'react';

type TeacherProfile = {
  name: string | null;
  teacherProfile: {
    displayName: string;
    approvalStatus: string;
    availabilityStatus: string;
    acceptsTasmee: boolean;
    acceptsTajweed: boolean;
  } | null;
};

type Recitation = {
  id: string;
  surahFrom: number;
  surahTo: number;
  ayahFrom: number;
  ayahTo: number;
  status: string;
  duration: number | null;
  submittedAt: string;
  audioUrl?: string;
  feedback: Array<{ id: string; verdict: string; note: string | null }>;
};

type Schedule = {
  id: string;
  serviceType: string;
  startsAt: string;
  endsAt: string;
  status: string;
  bookings: Array<{ id: string }>;
};

type TeacherGroup = {
  id: string;
  title: string;
  level: string;
  capacity: number;
  weekday: number;
  startsAtLocal: string;
  status: string;
  members: Array<{ id: string }>;
  sessions: Array<{ id: string; startsAt: string }>;
};

type ImmediateRequest = {
  id: string;
  surahNumber: number;
  ayahFrom: number;
  ayahTo: number;
  expiresAt: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const weekDays = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export default function TeacherPage() {
  const [token, setToken] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [active, setActive] = useState('dashboard');
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [recitations, setRecitations] = useState<Recitation[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [immediate, setImmediate] = useState<ImmediateRequest[]>([]);
  const [selectedRecitation, setSelectedRecitation] = useState<Recitation | null>(null);
  const [feedback, setFeedback] = useState('');
  const [verdict, setVerdict] = useState('GOOD');
  const [feedbackAudio, setFeedbackAudio] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const saved = window.sessionStorage.getItem('retel.teacher.token');
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (token) void loadAll(token);
  }, [token]);

  async function api<T>(path: string, options?: RequestInit, accessToken = token): Promise<T> {
    const request = (bearer: string) => fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
        ...options?.headers
      }
    });
    let response = await request(accessToken);
    if (response.status === 401 && accessToken && !path.startsWith('/auth/')) {
      const refreshToken = window.sessionStorage.getItem('retel.teacher.refresh');
      if (refreshToken) {
        const refresh = await fetch(`${apiUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });
        if (refresh.ok) {
          const refreshed = await refresh.json() as { data: { accessToken: string } };
          setToken(refreshed.data.accessToken);
          window.sessionStorage.setItem('retel.teacher.token', refreshed.data.accessToken);
          response = await request(refreshed.data.accessToken);
        }
      }
    }
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { message?: string } | null;
      throw new Error(body?.message ?? `فشل الطلب: ${response.status}`);
    }
    return await response.json() as T;
  }

  async function loadAll(accessToken = token) {
    try {
      const [me, recitationRows, scheduleRows, groupRows, immediateRows] = await Promise.all([
        api<{ data: TeacherProfile }>('/me', undefined, accessToken),
        api<{ data: Recitation[] }>('/recitations', undefined, accessToken),
        api<{ data: Schedule[] }>('/teacher/schedules', undefined, accessToken),
        api<{ data: TeacherGroup[] }>('/groups/mine', undefined, accessToken),
        api<{ data: ImmediateRequest[] }>('/immediate-requests/inbox', undefined, accessToken)
      ]);
      if (me.data.teacherProfile?.approvalStatus !== 'APPROVED') {
        throw new Error('حساب المقرئ غير معتمد حاليًا');
      }
      setProfile(me.data);
      setRecitations(recitationRows.data);
      setSchedules(scheduleRows.data);
      setGroups(groupRows.data);
      setImmediate(immediateRows.data);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر تحميل بيانات المقرئ');
    }
  }

  async function login(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      if (!otpSent) {
        const result = await api<{ data: { developmentCode?: string } }>(
          '/auth/otp/request',
          { method: 'POST', body: JSON.stringify({ phone }) },
          ''
        );
        setOtpSent(true);
        if (result.data.developmentCode) setOtp(result.data.developmentCode);
        return;
      }
      const result = await api<{ data: { accessToken: string; refreshToken: string; user: { roles: string[] } } }>(
        '/auth/otp/verify',
        { method: 'POST', body: JSON.stringify({ phone, code: otp }) },
        ''
      );
      if (!result.data.user.roles.includes('TEACHER')) {
        throw new Error('هذا الحساب ليس حساب مقرئ معتمد');
      }
      window.sessionStorage.setItem('retel.teacher.token', result.data.accessToken);
      window.sessionStorage.setItem('retel.teacher.refresh', result.data.refreshToken);
      setToken(result.data.accessToken);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر تسجيل الدخول');
    }
  }

  async function setAvailability(status: string) {
    await api('/teachers/me/presence', { method: 'PATCH', body: JSON.stringify({ availabilityStatus: status }) });
    setNotice(`أصبحت حالتك: ${status === 'AVAILABLE' ? 'متاح الآن' : status === 'BUSY' ? 'مشغول' : 'غير متاح'}`);
    await loadAll();
  }

  async function openRecitation(recitation: Recitation) {
    const result = await api<{ data: Recitation }>(`/recitations/${recitation.id}/open`, { method: 'POST' });
    const details = await api<{ data: Recitation }>(`/recitations/${recitation.id}`);
    setSelectedRecitation({ ...result.data, ...details.data });
    setActive('review');
  }

  async function submitFeedback() {
    if (!selectedRecitation) return;
    let audioKey: string | undefined;
    if (feedbackAudio) {
      const upload = await api<{ data: { uploadUrl: string; storageKey: string } }>('/recitations/upload-url', {
        method: 'POST',
        body: JSON.stringify({
          contentType: feedbackAudio.type || 'audio/aac',
          size: feedbackAudio.size
        })
      });
      const uploaded = await fetch(upload.data.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': feedbackAudio.type || 'audio/aac' },
        body: feedbackAudio
      });
      if (!uploaded.ok) throw new Error('تعذر رفع التصحيح الصوتي');
      audioKey = upload.data.storageKey;
    }
    await api(`/recitations/${selectedRecitation.id}/feedback`, {
      method: 'POST',
      body: JSON.stringify({
        verdict,
        ayahSurah: selectedRecitation.surahFrom,
        ayahNumber: selectedRecitation.ayahFrom,
        note: feedback,
        audioKey
      })
    });
    setFeedback('');
    setFeedbackAudio(null);
    setSelectedRecitation(null);
    setNotice('تم إرسال التصحيح للطالب');
    await loadAll();
    setActive('recitations');
  }

  async function createSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api('/teacher/schedules', {
      method: 'POST',
      body: JSON.stringify({
        serviceType: form.get('serviceType'),
        startsAt: new Date(String(form.get('startsAt'))).toISOString(),
        endsAt: new Date(String(form.get('endsAt'))).toISOString()
      })
    });
    event.currentTarget.reset();
    setNotice('تم فتح الموعد للطلاب');
    await loadAll();
  }

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api('/groups', {
      method: 'POST',
      body: JSON.stringify({
        title: form.get('title'),
        level: form.get('level'),
        topic: form.get('topic'),
        capacity: Number(form.get('capacity')),
        weekday: Number(form.get('weekday')),
        startsAtLocal: form.get('startsAtLocal'),
        durationMinutes: Number(form.get('durationMinutes')),
        timeZone: 'Africa/Cairo',
        startsOn: new Date(String(form.get('startsOn'))).toISOString()
      })
    });
    event.currentTarget.reset();
    setNotice('تم إنشاء الحلقة الأسبوعية');
    await loadAll();
  }

  async function respondImmediate(id: string, accepted: boolean) {
    const result = await api<{ data: { liveSession?: { joinUrl: string } } }>(
      `/immediate-requests/${id}/${accepted ? 'accept' : 'reject'}`,
      { method: 'POST' }
    );
    if (result.data.liveSession) {
      window.open(result.data.liveSession.joinUrl, '_blank', 'noopener,noreferrer');
    }
    setNotice(accepted ? 'تم قبول الطلب وفتح جلسة الصوت غير المسجلة' : 'تم رفض الطلب وإشعار الطالب');
    await loadAll();
  }

  async function joinBooking(id: string) {
    const result = await api<{ data: { joinUrl: string } }>(
      `/bookings/${id}/live-session`,
      { method: 'POST' }
    );
    window.open(result.data.joinUrl, '_blank', 'noopener,noreferrer');
  }

  if (!token) {
    return (
      <main className="main">
        <section className="card token-form teacher-login">
          <img className="brand-seal-image" src="/retel-logo.jpg" alt="رِتل" />
          <h1>مرحبًا بالمقرئ المعتمد</h1>
          <p className="muted">ادخل إلى تسميعاتك ومواعيدك وحلقاتك من مكان واحد.</p>
          {error && <p className="notice error">{error}</p>}
          <form onSubmit={login}>
            <label className="field">رقم الهاتف الدولي
              <input required value={phone} onChange={(event) => setPhone(event.target.value)} disabled={otpSent} placeholder="+201000000000" />
            </label>
            {otpSent && <label className="field">رمز التحقق
              <input required inputMode="numeric" value={otp} onChange={(event) => setOtp(event.target.value)} />
            </label>}
            <button className="button primary full-width" type="submit">{otpSent ? 'دخول لوحة المقرئ' : 'إرسال رمز التحقق'}</button>
          </form>
        </section>
      </main>
    );
  }

  const pending = recitations.filter((item) => !['REVIEWED', 'CANCELLED'].includes(item.status));
  const status = profile?.teacherProfile?.availabilityStatus ?? 'UNAVAILABLE';

  return (
    <div className="teacher-shell">
      <aside className="sidebar teacher-sidebar">
        <div className="brand dashboard-brand"><img src="/retel-logo.jpg" alt="رِتل" /><span>رِتــل<small>للمقرئين • رَتِّلِ الْقُرْآنَ تَرْتِيلًا</small></span></div>
        <div className={`presence-card ${status === 'AVAILABLE' ? 'online' : ''}`}>
          <strong>{status === 'AVAILABLE' ? 'متاح الآن' : status === 'BUSY' ? 'مشغول' : 'غير متاح'}</strong>
          <small>{profile?.teacherProfile?.displayName}</small>
        </div>
        {[
          ['dashboard', 'الرئيسية'],
          ['recitations', `التسميعات (${pending.length})`],
          ['appointments', 'المواعيد'],
          ['groups', 'الحلقات'],
          ['profile', 'الملف والتخصصات']
        ].map(([id, label]) => (
          <button key={id} className={`nav-item ${active === id ? 'active' : ''}`} onClick={() => setActive(id)}>{label}</button>
        ))}
        <button className="nav-item" onClick={async () => {
          await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
          window.sessionStorage.removeItem('retel.teacher.token');
          window.sessionStorage.removeItem('retel.teacher.refresh');
          setToken('');
        }}>تسجيل الخروج</button>
      </aside>
      <main className="main teacher-main">
        <header className="page-title">
          <div>
            <span className="eyebrow">لوحة المقرئ المعتمد</span>
            <h1>{active === 'dashboard' ? `السلام عليكم، ${profile?.teacherProfile?.displayName ?? ''}` : ({ recitations: 'صندوق التسميعات', appointments: 'مواعيدي', groups: 'حلقاتي', profile: 'ملفي وتخصصاتي', review: 'مراجعة التسميع' } as Record<string, string>)[active]}</h1>
          </div>
          <button className="button" onClick={() => void loadAll()}>تحديث</button>
        </header>
        {error && <p className="notice error">{error}</p>}
        {notice && <p className="notice">{notice}</p>}
        {active === 'dashboard' && <>
          <section className="teacher-stats">
            <div className="teacher-stat gold"><span>تسميعات منتظرة</span><b>{pending.length}</b></div>
            <div className="teacher-stat"><span>طلبات فورية</span><b>{immediate.length}</b></div>
            <div className="teacher-stat"><span>مواعيد قادمة</span><b>{schedules.filter((item) => item.status === 'OPEN' || item.bookings.length).length}</b></div>
            <div className="teacher-stat"><span>حلقاتي</span><b>{groups.length}</b></div>
          </section>
          <section className="presence-panel card">
            <div><h2>حالة التوفر</h2><p className="muted">يمكن للطلاب رؤية حالتك وإرسال طلبات التسميع المتاحة لك.</p></div>
            <div className="actions">
              <button className="button primary" onClick={() => void setAvailability('AVAILABLE')}>متاح الآن</button>
              <button className="button" onClick={() => void setAvailability('BUSY')}>مشغول</button>
              <button className="button danger" onClick={() => void setAvailability('UNAVAILABLE')}>غير متاح</button>
            </div>
          </section>
          {immediate.length > 0 && <section className="immediate-banner">
            <div><strong>لديك {immediate.length} طلب تسميع فوري</strong><p>تنتهي الطلبات تلقائيًا وفق مهلة النظام.</p></div>
            <button className="button primary" onClick={() => void respondImmediate(immediate[0].id, true)}>قبول أول طلب</button>
            <button className="button" onClick={() => void respondImmediate(immediate[0].id, false)}>رفض</button>
          </section>}
          <section className="dashboard-grid">
            <article className="card">
              <div className="section-heading"><h2>أحدث التسميعات</h2><button onClick={() => setActive('recitations')}>عرض الكل</button></div>
              {pending.slice(0, 5).map((item) => <button className="queue-row" key={item.id} onClick={() => void openRecitation(item)}>
                <span className="queue-icon">▶</span><span><strong>السورة {item.surahFrom} • الآيات {item.ayahFrom}–{item.ayahTo}</strong><small>{new Date(item.submittedAt).toLocaleString('ar')}</small></span><i>{item.status}</i>
              </button>)}
              {!pending.length && <p className="empty-state">لا توجد تسميعات تنتظر المراجعة.</p>}
            </article>
            <article className="card">
              <div className="section-heading"><h2>حلقاتك القادمة</h2><button onClick={() => setActive('groups')}>الإدارة</button></div>
              {groups.slice(0, 4).map((group) => <div className="queue-row" key={group.id}><span className="queue-icon">♧</span><span><strong>{group.title}</strong><small>{weekDays[group.weekday]} • {group.startsAtLocal}</small></span><i>{group.members.length}/{group.capacity}</i></div>)}
              {!groups.length && <p className="empty-state">لم تنشئ حلقات بعد.</p>}
            </article>
          </section>
        </>}
        {active === 'recitations' && <section className="teacher-list">
          {pending.map((item) => <article className="recitation-work card" key={item.id}>
            <div><span className="eyebrow">{item.status}</span><h2>سورة {item.surahFrom} • الآيات {item.ayahFrom}–{item.ayahTo}</h2><p className="muted">{new Date(item.submittedAt).toLocaleString('ar')} • {item.duration ? `${Math.round(item.duration / 60)} دقيقة` : 'مدة الصوت غير متاحة'}</p></div>
            <button className="button primary" onClick={() => void openRecitation(item)}>فتح ومراجعة</button>
          </article>)}
          {!pending.length && <div className="card empty-state">اكتملت مراجعة كل التسجيلات القادمة لك.</div>}
        </section>}
        {active === 'review' && selectedRecitation && <section className="review-layout">
          <article className="card">
            <h2>الآيات {selectedRecitation.ayahFrom}–{selectedRecitation.ayahTo}</h2>
            <audio controls src={selectedRecitation.audioUrl} className="audio-player">متصفحك لا يدعم الصوت.</audio>
            <div className="review-timeline"><span>بداية التسجيل</span><span>أضف الملاحظة مرتبطة بالآية</span><span>النهاية</span></div>
          </article>
          <aside className="card">
            <h2>نتيجة المراجعة</h2>
            <label className="field">الحكم
              <select value={verdict} onChange={(event) => setVerdict(event.target.value)}><option value="GOOD">سليم / جيد</option><option value="IMPROVE">ملاحظات للتحسين</option><option value="REPEAT_PART">إعادة جزء محدد</option><option value="REPEAT_ALL">إعادة التسميع كاملًا</option></select>
            </label>
            <label className="field">الملاحظة للطالب<textarea rows={7} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="اكتب التصحيح ومخرج الخطأ والموضع المطلوب…" /></label>
            <label className="field">تصحيح صوتي اختياري
              <input type="file" accept="audio/*" onChange={(event) => setFeedbackAudio(event.target.files?.[0] ?? null)} />
            </label>
            {feedbackAudio && <p className="muted">{feedbackAudio.name}</p>}
            <button className="button primary full-width" onClick={() => void submitFeedback()}>إرسال التصحيح</button>
          </aside>
        </section>}
        {active === 'appointments' && <div className="two-column">
          <section className="card">
            <h2>فتح موعد جديد</h2>
            <form onSubmit={createSchedule}>
              <label className="field">نوع الخدمة<select name="serviceType"><option value="TASMEE">تسميع فردي</option><option value="INDIVIDUAL_TAJWEED">تجويد فردي</option></select></label>
              <label className="field">البداية<input required type="datetime-local" name="startsAt" /></label>
              <label className="field">النهاية<input required type="datetime-local" name="endsAt" /></label>
              <button className="button primary full-width" type="submit">فتح الموعد للطلاب</button>
            </form>
          </section>
          <section className="card">
            <h2>الجدول</h2>
            {schedules.map((slot) => <div className="schedule-row" key={slot.id}><strong>{slot.serviceType === 'TASMEE' ? 'تسميع فردي' : 'تجويد فردي'}</strong><span>{new Date(slot.startsAt).toLocaleString('ar')}</span><i className="badge">{slot.bookings.length ? 'محجوز' : slot.status}</i>{slot.bookings[0] && <button className="button compact" onClick={() => void joinBooking(slot.bookings[0].id)}>دخول الجلسة</button>}</div>)}
            {!schedules.length && <p className="empty-state">لم تضف مواعيد متاحة.</p>}
          </section>
        </div>}
        {active === 'groups' && <div className="two-column">
          <section className="card">
            <h2>إنشاء حلقة أسبوعية</h2>
            <form onSubmit={createGroup}>
              <label className="field">اسم الحلقة<input required name="title" /></label>
              <label className="field">المستوى<input required name="level" placeholder="مبتدئ / متوسط / متقدم" /></label>
              <label className="field">الموضوع<input name="topic" /></label>
              <div className="form-grid">
                <label className="field">السعة<input required min={2} max={100} type="number" name="capacity" defaultValue={25} /></label>
                <label className="field">اليوم<select name="weekday">{weekDays.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
              </div>
              <div className="form-grid">
                <label className="field">الساعة<input required type="time" name="startsAtLocal" /></label>
                <label className="field">المدة بالدقائق<input required type="number" name="durationMinutes" defaultValue={45} min={15} max={180} /></label>
              </div>
              <label className="field">تاريخ البداية<input required type="date" name="startsOn" /></label>
              <button className="button primary full-width" type="submit">إنشاء الحلقة</button>
            </form>
          </section>
          <section className="card">
            <h2>حلقاتي</h2>
            {groups.map((group) => <div className="group-manage" key={group.id}><div><strong>{group.title}</strong><small>{weekDays[group.weekday]} • {group.startsAtLocal} • {group.level}</small></div><span className="badge">{group.members.length}/{group.capacity} عضو</span></div>)}
            {!groups.length && <p className="empty-state">ابدأ بإنشاء أول حلقة مجانية.</p>}
          </section>
        </div>}
        {active === 'profile' && <section className="card profile-card">
          <span className="big-avatar">{profile?.teacherProfile?.displayName?.slice(0, 1) ?? 'م'}</span>
          <h2>{profile?.teacherProfile?.displayName}</h2>
          <p className="badge">معتمد من إدارة رِتل</p>
          <div className="service-options">
            <label className="setting-line"><span>استقبال التسميع الفردي</span><b>{profile?.teacherProfile?.acceptsTasmee ? 'مفعّل' : 'موقوف'}</b></label>
            <label className="setting-line"><span>تعليم التجويد الفردي</span><b>{profile?.teacherProfile?.acceptsTajweed ? 'مفعّل' : 'موقوف'}</b></label>
            <label className="setting-line"><span>القسم</span><b>القسم المناظر للحساب</b></label>
          </div>
        </section>}
      </main>
    </div>
  );
}
