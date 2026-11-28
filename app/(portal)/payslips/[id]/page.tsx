'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, type Payslip } from '@/lib/api';
import { inr, monthLabel } from '@/lib/format';

export default function PayslipDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: s, error } = useQuery({ queryKey: ['payslip', id], queryFn: () => api<Payslip>(`/me/payslips/${id}`) });
  if (error) return <p className="form-notice">{error.message}</p>;
  if (!s) return <p className="boot-note">Loading…</p>;

  const earnings: [string, number][] = [['Basic salary', s.basicSalary], ['HRA', s.hra], ['Special allowance', s.specialAllowance], ['Other allowances', s.otherAllowances]];
  const deductions: [string, number][] = [['Provident fund', s.pfDeduction], ['Professional tax', s.professionalTax], ['Income tax (TDS)', s.incomeTax], ['Other deductions', s.otherDeductions]];

  return (
    <div className="page">
      <p className="no-print"><Link href="/payslips">← All payslips</Link></p>
      <h1>Payslip · {monthLabel(s.period)}</h1>
      <p className="muted">Status: {s.status}</p>
      <div className="card-grid two">
        <section className="card">
          <h3>Earnings</h3>
          {earnings.map(([k, v]) => <p key={k} className="row"><span>{k}</span><span>{inr(v)}</span></p>)}
          <p className="row total"><span>Gross</span><strong>{inr(s.grossSalary)}</strong></p>
        </section>
        <section className="card">
          <h3>Deductions</h3>
          {deductions.map(([k, v]) => <p key={k} className="row"><span>{k}</span><span>{inr(v)}</span></p>)}
        </section>
      </div>
      <p className="big net">Net pay {inr(s.netSalary)}</p>
      <button className="primary-button no-print" type="button" onClick={() => window.print()}>Print / Save PDF</button>
    </div>
  );
}
