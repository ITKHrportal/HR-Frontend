'use client';

import { CalendarDays, FileText, LayoutDashboard, LogOut, Plane } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { EvaChat } from '@/components/EvaChat';
import { useSession } from '@/lib/session';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/payslips', label: 'Payslips', icon: FileText },
  { href: '/holidays', label: 'Holidays', icon: CalendarDays },
  { href: '/leave', label: 'Leave', icon: Plane },
];

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { me, loading, signOut } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !me) router.replace('/login');
  }, [loading, me, router]);

  if (loading || !me) return <p className="boot-note">Loading…</p>;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard"><span>QuantamSphere<span className="brand-ai">AI</span></span></Link>
        <nav>
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={pathname.startsWith(href) ? 'active' : ''}><Icon size={16} /> {label}</Link>
          ))}
        </nav>
        <div className="sidebar-user">
          <strong>{me.displayName}</strong>
          <small>{me.email}</small>
          <button type="button" className="text-button" onClick={() => void signOut().then(() => router.replace('/login'))}><LogOut size={14} /> Sign out</button>
        </div>
      </aside>
      <main className="app-main">{children}</main>
      <EvaChat />
    </div>
  );
}
