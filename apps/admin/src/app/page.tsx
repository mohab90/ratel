'use client';

import { useEffect, useState } from 'react';

type Application = {
  id: string;
  status: string;
  submittedAt: string | null;
  applicant: { name: string | null; phone: string; section: string };
  teacher: { displayName: string; narrations: string[]; acceptsTasmee: boolean; acceptsTajweed: boolean };
  samples: Array<{ id: string }>;
  documents: Array<{ id: string }>;
};

type Dashboard = {
  students: number;
  teachers: number;
  pendingApplications: number;
  pendingRecitations: number;
  activeGroups: number;
  confirmedBookings: number;
  openReports: number;
};

type UserRow = {
  id: string;
  name: string | null;
  phone: string;
  section: string;
  roles: string[];
  accountStatus: string;
  createdAt: string;
  teacherProfile: { approvalStatus: string; displayName: string } | null;
};

type Report = { id: string; targetType: string; targetId: string; reason: string; status: string; createdAt: string };
type AuditLog = { id: string; action: string; targetType: string; targetId: string; createdAt: string; actor: { name: string | null } | null };

type GroupRow = {
  id: string;
  title: string;
  level: string;
  capacity: number;
  weekday: number;
  status: string;
  teacher: { displayName: string };
  _count: { members: number; sessions: number };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [applications, setApplications] = useState<Application[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [active, setActive] = useState('dashboard');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = window.sessionStorage.getItem('retel.admin.token');
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (!token) return;
    void loadAll(token);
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
      const refreshToken = window.sessionStorage.getItem('retel.admin.refresh');
      if (refreshToken) {
        const refresh = await fetch(`${apiUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });
        if (refresh.ok) {
          const refreshed = await refresh.json() as { data: { accessToken: string } };
          setToken(refreshed.data.accessToken);
          window.sessionStorage.setItem('retel.admin.token', refreshed.data.accessToken);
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

  async function loadAll(accessToken: string) {
    setLoading(true);
    setError('');
    try {
      const [dash, pending, userRows, groupRows, reportRows, audit] = await Promise.all([
        api<{ data: Dashboard }>('/admin/dashboard', undefined, accessToken),
        api<{ data: Application[] }>('/admin/teacher-applications', undefined, accessToken),
        api<{ data: UserRow[] }>('/admin/users', undefined, accessToken),
        api<{ data: GroupRow[] }>('/admin/groups', undefined, accessToken),
        api<{ data: Report[] }>('/admin/reports', undefined, accessToken),
        api<{ data: AuditLog[] }>('/admin/audit-logs', undefined, accessToken)
      ]);
      setDashboard(dash.data);
      setApplications(pending.data);
      setUsers(userRows.data);
      setGroups(groupRows.data);
      setReports(reportRows.data);
      setAuditLogs(audit.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'حدث خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }

  async function review(id: string, status: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED') {
    const reason = status === 'APPROVED' ? undefined : window.prompt('سبب القرار أو الاستكمال المطلوب:');
    if (status !== 'APPROVED' && !reason) return;
    await api(`/admin/teacher-applications/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason })
    }).catch(() => setError('تعذر حفظ قرار المراجعة'));
    await loadAll(token);
  }

  async function playSamples(id: string) {
    const payload = await api<{ data: Array<{ url: string }> }>(`/admin/teacher-applications/${id}/audio-samples`)
      .catch(() => null);
    if (!payload) {
      setError('تعذر تحميل روابط العينات الصوتية');
      return;
    }
    if (!payload.data.length) {
      setError('لا توجد عينات صوتية في هذا الطلب');
      return;
    }
    window.open(payload.data[0].url, '_blank', 'noopener,noreferrer');
  }

  async function openDocuments(id: string) {
    const payload = await api<{ data: Array<{ url: string; kind: string }> }>(`/admin/teacher-applications/${id}/files`)
      .catch(() => null);
    if (!payload) {
      setError('تعذر تحميل ملفات طلب الاعتماد');
      return;
    }
    const document = payload.data.find((file) => file.kind === 'CREDENTIAL');
    if (!document) {
      setError('لا توجد وثيقة مؤهل في هذا الطلب');
      return;
    }
    window.open(document.url, '_blank', 'noopener,noreferrer');
  }

  if (!token) {
    return (
      <main className="main">
        <section className="card token-form">
          <h1>دخول إدارة رِتل</h1>
          <p className="muted">دخول آمن برقم الهاتف ورمز تحقق. يجب أن يحمل الحساب دور ADMIN.</p>
          {error && <p className="notice error">{error}</p>}
          <form onSubmit={async (event) => {
            event.preventDefault();
            setError('');
            try {
              if (!otpSent) {
                const payload = await api<{ data: { sent: boolean; developmentCode?: string } }>('/auth/otp/request', { method: 'POST', body: JSON.stringify({ phone: adminPhone }) }, '');
                setOtpSent(true);
                if (payload.data.developmentCode) setOtp(payload.data.developmentCode);
                return;
              }
              const payload = await api<{ data: { accessToken: string; refreshToken: string; user: { roles: string[] } } }>('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ phone: adminPhone, code: otp }) }, '');
              if (!payload.data.user.roles.includes('ADMIN')) throw new Error('هذا الحساب لا يحمل صلاحية الإدارة');
              window.sessionStorage.setItem('retel.admin.token', payload.data.accessToken);
              window.sessionStorage.setItem('retel.admin.refresh', payload.data.refreshToken);
              setToken(payload.data.accessToken);
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : 'تعذر تسجيل الدخول');
            }
          }}>
            <label className="field">رقم الهاتف الدولي
              <input required value={adminPhone} onChange={(event) => setAdminPhone(event.target.value)} placeholder="+201000000000" disabled={otpSent} />
            </label>
            {otpSent && <label className="field">رمز التحقق
              <input required inputMode="numeric" value={otp} onChange={(event) => setOtp(event.target.value)} />
            </label>}
            <button className="button primary" type="submit">{otpSent ? 'دخول' : 'إرسال رمز التحقق'}</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand dashboard-brand"><img src="/retel-logo.jpg" alt="رِتل" /><span>رِتــل<small>رَتِّلِ الْقُرْآنَ تَرْتِيلًا</small></span></div>
        {[
          ['dashboard', 'المؤشرات'],
          ['applications', 'طلبات الاعتماد'],
          ['users', 'المستخدمون والمعلمون'],
          ['groups', 'المجموعات'],
          ['reports', 'البلاغات'],
          ['audit', 'سجل التدقيق']
        ].map(([id, label]) => (
          <button key={id} className={`nav-item ${active === id ? 'active' : ''}`} onClick={() => setActive(id)}>{label}</button>
        ))}
        <button className="nav-item" onClick={async () => {
          await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
          window.sessionStorage.removeItem('retel.admin.token');
          window.sessionStorage.removeItem('retel.admin.refresh');
          setToken('');
        }}>تسجيل الخروج</button>
      </aside>
      <main className="main">
        <header className="page-title">
          <div>
            <h1>{({ dashboard: 'نظرة عامة', applications: 'طلبات الاعتماد', users: 'المستخدمون والمعلمون', groups: 'المجموعات', reports: 'البلاغات', audit: 'سجل التدقيق' } as Record<string, string>)[active]}</h1>
            <p className="muted">تشغيل رِتل وفق أقل صلاحية، مع الفصل بين الأقسام وسجل تدقيق لكل إجراء حساس.</p>
          </div>
          <button className="button" onClick={() => void loadAll(token)}>تحديث</button>
        </header>
        {error && <p className="notice error">{error}</p>}
        {active === 'dashboard' && <section className="stats">
          <div className="card"><span className="muted">الطلاب</span><div className="stat-value">{dashboard?.students ?? '—'}</div></div>
          <div className="card"><span className="muted">المعلمون المعتمدون</span><div className="stat-value">{dashboard?.teachers ?? '—'}</div></div>
          <div className="card"><span className="muted">طلبات المراجعة</span><div className="stat-value">{dashboard?.pendingApplications ?? '—'}</div></div>
          <div className="card"><span className="muted">تسميعات منتظرة</span><div className="stat-value">{dashboard?.pendingRecitations ?? '—'}</div></div>
          <div className="card"><span className="muted">المجموعات النشطة</span><div className="stat-value">{dashboard?.activeGroups ?? '—'}</div></div>
          <div className="card"><span className="muted">الحجوزات القادمة</span><div className="stat-value">{dashboard?.confirmedBookings ?? '—'}</div></div>
          <div className="card"><span className="muted">البلاغات المفتوحة</span><div className="stat-value">{dashboard?.openReports ?? '—'}</div></div>
        </section>}
        {active === 'applications' && <>
        <section className="stats">
          <div className="card"><span className="muted">طلبات تنتظر المراجعة</span><div className="stat-value">{applications.length}</div></div>
          <div className="card"><span className="muted">عينات صوتية</span><div className="stat-value">{applications.reduce((sum, item) => sum + item.samples.length, 0)}</div></div>
          <div className="card"><span className="muted">المستندات</span><div className="stat-value">{applications.reduce((sum, item) => sum + item.documents.length, 0)}</div></div>
        </section>
        <section className="card table-wrap">
          {loading ? <p>جارٍ التحميل…</p> : (
            <table>
              <thead><tr><th>الاسم</th><th>القسم</th><th>الروايات</th><th>الخدمات</th><th>الملفات</th><th>الحالة</th><th>الإجراء</th></tr></thead>
              <tbody>
                {applications.map((item) => (
                  <tr key={item.id}>
                    <td>{item.teacher.displayName}<br /><small className="muted">{item.applicant.phone}</small></td>
                    <td>{item.applicant.section === 'MEN' ? 'الرجال' : 'النساء'}</td>
                    <td>{item.teacher.narrations.join('، ') || '—'}</td>
                    <td>{[item.teacher.acceptsTasmee && 'تسميع', item.teacher.acceptsTajweed && 'تجويد'].filter(Boolean).join('، ')}</td>
                    <td>{item.samples.length} صوت، {item.documents.length} وثيقة</td>
                    <td><span className="badge">{item.status}</span></td>
                    <td className="actions">
                      <button className="button" disabled={!item.samples.length} onClick={() => void playSamples(item.id)}>سماع العينة</button>
                      <button className="button" disabled={!item.documents.length} onClick={() => void openDocuments(item.id)}>فتح المؤهل</button>
                      <button className="button primary" onClick={() => void review(item.id, 'APPROVED')}>اعتماد</button>
                      <button className="button" onClick={() => void review(item.id, 'CHANGES_REQUESTED')}>استكمال</button>
                      <button className="button danger" onClick={() => void review(item.id, 'REJECTED')}>رفض</button>
                    </td>
                  </tr>
                ))}
                {!applications.length && <tr><td colSpan={7}>لا توجد طلبات تنتظر المراجعة.</td></tr>}
              </tbody>
            </table>
          )}
        </section>
        </>}
        {active === 'users' && <section className="card table-wrap">
          <table><thead><tr><th>الاسم</th><th>الهاتف</th><th>القسم</th><th>الأدوار</th><th>حالة الحساب</th><th>الاعتماد</th><th>الإجراء</th></tr></thead><tbody>
            {users.map((user) => <tr key={user.id}><td>{user.name ?? '—'}</td><td>{user.phone}</td><td>{user.section === 'MEN' ? 'رجال' : 'نساء'}</td><td>{user.roles.join('، ')}</td><td><span className="badge">{user.accountStatus}</span></td><td>{user.teacherProfile?.approvalStatus ?? '—'}</td><td><button className="button danger" onClick={async () => {
              const reason = window.prompt('سبب تعليق الحساب:');
              if (!reason) return;
              await api(`/admin/users/${user.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: user.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE', reason }) });
              await loadAll(token);
            }}>{user.accountStatus === 'ACTIVE' ? 'تعليق' : 'تفعيل'}</button></td></tr>)}
          </tbody></table>
        </section>}
        {active === 'groups' && <section className="card table-wrap">
          <table><thead><tr><th>الحلقة</th><th>المعلم</th><th>المستوى</th><th>السعة</th><th>الأعضاء</th><th>الجلسات</th><th>الحالة</th></tr></thead><tbody>
            {groups.map((group) => <tr key={group.id}><td>{group.title}</td><td>{group.teacher.displayName}</td><td>{group.level}</td><td>{group.capacity}</td><td>{group._count.members}</td><td>{group._count.sessions}</td><td><span className="badge">{group.status}</span></td></tr>)}
          </tbody></table>
        </section>}
        {active === 'reports' && <section className="card table-wrap">
          <table><thead><tr><th>التاريخ</th><th>نوع الهدف</th><th>السبب</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>
            {reports.map((report) => <tr key={report.id}><td>{new Date(report.createdAt).toLocaleDateString('ar')}</td><td>{report.targetType}</td><td>{report.reason}</td><td><span className="badge">{report.status}</span></td><td><button className="button primary" onClick={async () => {
              const note = window.prompt('نتيجة المعالجة:') ?? '';
              await api(`/admin/reports/${report.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'RESOLVED', note }) });
              await loadAll(token);
            }}>إغلاق</button></td></tr>)}
          </tbody></table>
        </section>}
        {active === 'audit' && <section className="card table-wrap">
          <table><thead><tr><th>الوقت</th><th>المنفذ</th><th>الإجراء</th><th>الهدف</th></tr></thead><tbody>
            {auditLogs.map((log) => <tr key={log.id}><td>{new Date(log.createdAt).toLocaleString('ar')}</td><td>{log.actor?.name ?? 'النظام'}</td><td>{log.action}</td><td>{log.targetType} / <small>{log.targetId}</small></td></tr>)}
          </tbody></table>
        </section>}
      </main>
    </div>
  );
}
