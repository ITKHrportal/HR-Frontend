'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api, type Payslip } from '@/lib/api';
import { inr, monthLabel } from '@/lib/format';

export default function PayslipsPage() {
  const { data, error } = useQuery({ queryKey: ['payslips'], queryFn: () => api<Payslip[]>('/me/payslips') });
  if (error) return <p className="form-notice">{error.message}</p>;
  if (!data) return <p className="boot-note">Loading…</p>;
  return (
    <div className="page">
      <h1>Payslips</h1>
      <table className="data-table">
        <thead><tr><th>Month</th><th>Gross</th><th>Deductions</th><th>Net pay</th><th>Status</th><th /></tr></thead>
        <tbody>
          {data.map((s) => (
            <tr key={s.id}>
              <td>{monthLabel(s.period)}</td>
              <td>{inr(s.grossSalary)}</td>
              <td>{inr(s.grossSalary - s.netSalary)}</td>
              <td><strong>{inr(s.netSalary)}</strong></td>
              <td><span className={`pill ${s.status.toLowerCase()}`}>{s.status}</span></td>
              <td><Link href={`/payslips/${s.id}`}>View</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
