export const apiBase = process.env.NEXT_PUBLIC_HR_API_URL ?? 'http://localhost:3001';

let csrfToken = '';

export function setCsrfToken(token: string): void {
  csrfToken = token;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = csrfToken;

  const response = await fetch(`${apiBase}/api/v1${path}`, {
    method,
    credentials: 'include',
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
  if (response.status === 204) return undefined as T;
  const payload = (await response.json().catch(() => ({}))) as { message?: string | string[] };
  if (!response.ok) {
    const message = Array.isArray(payload.message) ? payload.message.join(' ') : payload.message;
    throw new ApiError(message ?? `Request failed (HTTP ${response.status}).`, response.status);
  }
  return payload as T;
}

export type Payslip = {
  id: string;
  period: string;
  status: string;
  basicSalary: number;
  hra: number;
  specialAllowance: number;
  otherAllowances: number;
  grossSalary: number;
  pfDeduction: number;
  professionalTax: number;
  incomeTax: number;
  otherDeductions: number;
  netSalary: number;
};

export type LeaveBalance = { leaveType: string; label: string; total: number; used: number; pending: number; remaining: number };
export type Holiday = { id: string; date: string; name: string; optional: boolean };
export type Profile = {
  name: string;
  email: string;
  employeeNumber: string;
  department: string;
  designation: string;
  workLocation: string;
  employmentType: string;
  joiningDate: string;
  simulationYear: number;
};
export type Dashboard = {
  profile: Profile;
  asOf: string;
  latestPayslip: Payslip | null;
  leaveBalances: LeaveBalance[];
  upcomingHolidays: Holiday[];
  attendanceThisMonth: { present: number; workFromHome: number; halfDay: number; onLeave: number };
};
export type LeaveRequest = { id: string; leaveType: string; startDate: string; endDate: string; reason: string | null; status: string };
