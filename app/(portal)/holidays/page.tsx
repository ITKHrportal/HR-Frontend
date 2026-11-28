'use client';

import { useQuery } from '@tanstack/react-query';
import { api, type Holiday } from '@/lib/api';
import { longDate, monthName } from '@/lib/format';

export default function HolidaysPage() {
  const { data, error } = useQuery({ queryKey: ['holidays'], queryFn: () => api<Holiday[]>('/me/holidays') });
  if (error) return <p className="form-notice">{error.message}</p>;
  if (!data) return <p className="boot-note">Loading…</p>;

  const groups = new Map<string, Holiday[]>();
  for (const h of data) groups.set(monthName(h.date), [...(groups.get(monthName(h.date)) ?? []), h]);

  return (
    <div className="page">
      <h1>Company holidays</h1>
      {[...groups].map(([month, items]) => (
        <section key={month} className="card">
          <h3>{month}</h3>
          {items.map((h) => (
            <p key={h.id} className="row"><span>{h.name}{h.optional && <span className="pill optional">Optional</span>}</span><span className="muted">{longDate(h.date)}</span></p>
          ))}
        </section>
      ))}
    </div>
  );
}
