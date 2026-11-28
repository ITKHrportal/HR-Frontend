'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api, type Dashboard } from '@/lib/api';
import { inr, longDate, monthLabel } from '@/lib/format';

export default function DashboardPage() {
  const { data, error } = useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/me/dashboard') });
  if (error) return <p className="form-notice">{error.message}</p>;
  if (!data) return <p className="boot-note">Loading…</p>;
  const { profile: p, latestPayslip: slip, attendanceThisMonth: att } = data;

  return (
    <div className="page">
      <h1>Hello, {p.name.split(' ')[0]}</h1>
      <p className="muted">{p.employeeNumber} · {p.designation}, {p.department} · {p.workLocation}</p>
      <div className="card-grid">
        <section className="card">
          <h3>Latest payslip</h3>
          {slip ? (
            <>
              <p className="big">{inr(slip.netSalary)}</p>
              <p className="muted">{monthLabel(slip.period)} · {slip.status}</p>
              <Link href={`/payslips/${slip.id}`}>View payslip →</Link>
            </>
          ) : <p className="muted">No payslip yet.</p>}
        </section>
        <section className="card">
          <h3>Attendance this month</h3>
          <p className="muted">Present {att.present} · WFH {att.workFromHome} · Half day {att.halfDay} · Leave {att.onLeave}</p>
        </section>
        <section className="card">
          <h3>Leave balance</h3>
          {data.leaveBalances.map((b) => <p key={b.leaveType} className="row"><span>{b.label}</span><strong>{b.remaining}/{b.total}</strong></p>)}
          <Link href="/leave">Manage leave →</Link>
        </section>
        <section className="card">
          <h3>Upcoming holidays</h3>
          {data.upcomingHolidays.map((h) => <p key={h.id} className="row"><span>{h.name}</span><span className="muted">{longDate(h.date)}</span></p>)}
          <Link href="/holidays">Full calendar →</Link>
        </section>
      </div>
    </div>
  );
}
