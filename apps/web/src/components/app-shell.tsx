'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiRequest, getToken } from '@/lib/api';
import { Icon } from './icons';

type User = { name: string | null; section: string; roles: string[] };

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    apiRequest<{ data: User }>('/me', {}, token)
      .then((result) => setUser(result.data))
      .catch(() => router.replace('/login'))
      .finally(() => setReady(true));
  }, [router]);

  if (!ready) return <div className="app-loading"><span className="loader" /><p>جارٍ فتح رِتل…</p></div>;

  const links = [
    ['/home', 'home', 'الرئيسية'],
    ['/teachers', 'teacher', 'المقرئون'],
    ['/quran', 'quran', 'المصحف'],
    ['/groups', 'group', 'الحلقات'],
    ['/profile', 'profile', 'ملفي']
  ] as const;

  return (
    <div className="app-shell">
      <aside className="web-sidebar">
        <Link className="logo-lockup" href="/home">
          <span className="brand-row">
            <img className="brand-logo" src="/retel-logo.jpg" alt="شعار رِتل" />
            <span className="logo-word">رِتــل</span>
          </span>
          <small>رَتِّلِ الْقُرْآنَ تَرْتِيلًا</small>
        </Link>
        <nav className="desktop-nav">
          {links.map(([href, icon, label]) => <Link key={href} className={path.startsWith(href) ? 'active' : ''} href={href}><Icon name={icon} />{label}</Link>)}
        </nav>
        <div className="sidebar-dua">﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾</div>
      </aside>
      <div className="app-main">
        <header className="app-header">
          <Link className="mobile-logo" href="/home">رِتل</Link>
          <div className="header-user"><span>السلام عليكم، {user?.name ?? 'بك'}</span><small>{user?.section === 'WOMEN' ? 'قسم النساء' : 'قسم الرجال'}</small></div>
          <div className="header-actions">
            <Link href="/messages" aria-label="الرسائل" className="icon-button"><Icon name="message" /><i /></Link>
            <Link href="/notifications" aria-label="الإشعارات" className="icon-button"><Icon name="bell" /><i /></Link>
            <Link href="/profile" className="profile-dot">{user?.name?.slice(0, 1) ?? 'ر'}</Link>
          </div>
        </header>
        <main className="page-content">{children}</main>
        <nav className="mobile-nav">
          {links.map(([href, icon, label]) => <Link key={href} className={path.startsWith(href) ? 'active' : ''} href={href}><Icon name={icon} />{label}</Link>)}
        </nav>
      </div>
    </div>
  );
}

