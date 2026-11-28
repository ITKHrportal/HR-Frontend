'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { api, type LeaveBalance, type LeaveRequest } from '@/lib/api';
import { longDate } from '@/lib/format';

type LeaveData = { balances: LeaveBalance[]; requests: LeaveRequest[] };

export default function LeavePage() {
  const client = useQueryClient();
  const { data, error } = useQuery({ queryKey: ['leave'], queryFn: () => api<LeaveData>('/me/leave') });
  const [leaveType, setLeaveType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const submit = useMutation({
    mutationFn: () => api('/me/leave/requests', { method: 'POST', body: { leaveType: leaveType || data?.balances[0]?.leaveType, startDate, endDate, ...(reason ? { reason } : {}) } }),
    onSuccess: async () => {
      setStartDate('');
      setEndDate('');
      setReason('');
      await client.invalidateQueries({ queryKey: ['leave'] });
      await client.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  if (error) return <p className="form-notice">{error.message}</p>;
  if (!data) return <p className="boot-note">Loading…</p>;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit.mutate();
  };

  return (
    <div className="page">
      <h1>Leave</h1>
      <div className="card-grid">
        {data.balances.map((b) => (
          <section key={b.leaveType} className="card">
            <h3>{b.label}</h3>
            <p className="big">{b.remaining}<small> / {b.total}</small></p>
            <p className="muted">Used {b.used} · Pending {b.pending}</p>
          </section>
        ))}
      </div>
      <section className="card">
        <h3>Request leave</h3>
        <form className="leave-form" onSubmit={onSubmit}>
          <select value={leaveType || data.balances[0]?.leaveType} onChange={(e) => setLeaveType(e.target.value)}>
            {data.balances.map((b) => <option key={b.leaveType} value={b.leaveType}>{b.label}</option>)}
          </select>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          <input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} required />
          <input placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="primary-button" type="submit" disabled={submit.isPending}>Submit</button>
        </form>
        {submit.error && <p className="form-notice">{submit.error.message}</p>}
      </section>
      <section className="card">
        <h3>History</h3>
        {data.requests.length === 0 && <p className="muted">No leave requests yet.</p>}
        {data.requests.map((r) => (
          <p key={r.id} className="row"><span>{r.leaveType} · {longDate(r.startDate)} → {longDate(r.endDate)}</span><span className={`pill ${r.status.toLowerCase()}`}>{r.status}</span></p>
        ))}
      </section>
    </div>
  );
}
