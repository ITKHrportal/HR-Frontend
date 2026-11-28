'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { api, setCsrfToken } from '@/lib/api';
import { useSession } from '@/lib/session';

type AuthConfig = { googleClientId: string | null; devLogin: boolean };
type Role = 'employee' | 'admin';
type SignInResult = { csrfToken: string; displayName: string; email: string };

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
          renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const messageOf = (error: unknown, fallback: string): string => (error instanceof Error ? error.message : fallback);

export default function LoginPage() {
  const router = useRouter();
  const { me, loading, refresh } = useSession();
  const config = useQuery({ queryKey: ['auth-config'], queryFn: () => api<AuthConfig>('/auth/config') });
  const googleSlot = useRef<HTMLDivElement>(null);

  const [role, setRole] = useState<Role>('employee');
  const [googleReady, setGoogleReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [devEmail, setDevEmail] = useState('');
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [adminSession, setAdminSession] = useState<{ name: string; mustChange: boolean } | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (!loading && me) router.replace('/dashboard');
  }, [loading, me, router]);

  const finishEmployeeSignIn = useCallback(
    async (result: SignInResult) => {
      setCsrfToken(result.csrfToken);
      await refresh();
      router.replace('/dashboard');
    },
    [refresh, router],
  );

  const exchangeGoogleCredential = useCallback(
    async (credential: string) => {
      setBusy(true);
      setNotice('');
      try {
        await finishEmployeeSignIn(await api<SignInResult>('/auth/google', { method: 'POST', body: { credential } }));
      } catch (error) {
        setNotice(messageOf(error, 'Google sign-in failed.'));
        setBusy(false);
      }
    },
    [finishEmployeeSignIn],
  );

  const googleClientId = config.data?.googleClientId;
  useEffect(() => {
    if (role !== 'employee' || !googleReady || !googleClientId || !window.google || !googleSlot.current) return;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (response) => void exchangeGoogleCredential(response.credential),
    });
    window.google.accounts.id.renderButton(googleSlot.current, { theme: 'outline', size: 'large', width: 340, text: 'continue_with', shape: 'rectangular' });
  }, [role, googleReady, googleClientId, exchangeGoogleCredential]);

  async function passwordAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const body = mode === 'register' ? { email: email.trim(), name: fullName.trim(), password } : { email: email.trim(), password };
      await finishEmployeeSignIn(await api<SignInResult>(mode === 'register' ? '/auth/register' : '/auth/login', { method: 'POST', body }));
    } catch (error) {
      setNotice(messageOf(error, 'Sign-in failed.'));
      setBusy(false);
    }
  }

  async function devSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      await finishEmployeeSignIn(await api<SignInResult>('/auth/dev-login', { method: 'POST', body: { email: devEmail.trim() } }));
    } catch (error) {
      setNotice(messageOf(error, 'Sign-in failed.'));
      setBusy(false);
    }
  }

  async function adminSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const result = await api<{ csrfToken: string; mustChangePassword: boolean; displayName: string }>('/admin/auth/login', {
        method: 'POST',
        body: { email: adminEmail.trim(), password: adminPassword },
      });
      setCsrfToken(result.csrfToken);
      setAdminSession({ name: result.displayName, mustChange: result.mustChangePassword });
      setAdminPassword('');
    } catch (error) {
      setNotice(messageOf(error, 'Administrator sign-in failed.'));
    } finally {
      setBusy(false);
    }
  }

  async function changeAdminPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      await api('/admin/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } });
      setAdminSession((current) => (current ? { ...current, mustChange: false } : current));
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Password changed. Your administrator session is active.');
    } catch (error) {
      setNotice(messageOf(error, 'Unable to update password.'));
    } finally {
      setBusy(false);
    }
  }

  async function adminSignOut() {
    await api('/admin/auth/logout', { method: 'POST' }).catch(() => undefined);
    setCsrfToken('');
    setAdminSession(null);
    setNotice('You have signed out.');
  }

  const googleConfigured = Boolean(config.data?.googleClientId);

  return (
    <main className="portal-shell">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={() => setGoogleReady(true)} />
      <header className="portal-header">
        <Link className="brand" href="/" aria-label="QuantamSphere home">
          <span className="brand-mark"><UserRound size={18} strokeWidth={2.2} /></span>
          <span>QuantamSphere<span className="brand-ai">AI</span></span>
        </Link>
        <div className="header-meta"><span className="secure-dot" /> Secure HR workspace <span className="meta-divider" /> 2026</div>
      </header>

      <section className="auth-layout" aria-label="Account access">
        <div className="intro-panel">
          <p className="eyebrow">PEOPLE OPERATIONS · INDIA</p>
          <h1>Your work life,<br /><em>in clear view.</em></h1>
          <p className="intro-copy">One private place for your profile, payslips, attendance, leave, company holidays, and HR support.</p>
          <div className="promise-list">
            <div className="promise"><span className="promise-icon"><ShieldCheck size={18} /></span><span><strong>Private by design</strong><small>Your HR records stay scoped to your account.</small></span></div>
            <div className="promise"><span className="promise-icon promise-lime"><Sparkles size={18} /></span><span><strong>Meet EVA</strong><small>Ask about your payslips, leave, and company policy.</small></span></div>
          </div>
          <div className="year-stamp"><span>SIMULATION YEAR</span><strong>2026</strong><i /></div>
        </div>

        <section className="auth-card" aria-labelledby="auth-title">
          {adminSession ? (
            <div className="signed-in-view">
              <span className="success-mark"><Check size={22} /></span>
              {adminSession.mustChange ? (
                <>
                  <p className="eyebrow">FIRST SIGN-IN</p>
                  <h2 id="auth-title">Change your password</h2>
                  <form className="login-form" onSubmit={changeAdminPassword}>
                    <label htmlFor="current-admin-password">Temporary password</label>
                    <div className="input-wrap"><LockKeyhole size={17} /><input id="current-admin-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></div>
                    <label htmlFor="new-admin-password">New password</label>
                    <div className="input-wrap"><LockKeyhole size={17} /><input id="new-admin-password" type="password" autoComplete="new-password" minLength={12} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></div>
                    <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Set new password'} <ArrowRight size={17} /></button>
                  </form>
                </>
              ) : (
                <>
                  <p className="eyebrow">SESSION ACTIVE</p>
                  <h2 id="auth-title">Welcome, {adminSession.name}</h2>
                  <p className="form-description">Administrator session is active. The administrator console is a later phase.</p>
                </>
              )}
              {notice && <p className="form-notice" role="status">{notice}</p>}
              <button className="text-button" type="button" onClick={() => void adminSignOut()}>Sign out</button>
            </div>
          ) : (
            <>
              <div className="auth-heading">
                <p className="eyebrow">WELCOME TO QUANTAMSPHERE</p>
                <h2 id="auth-title">Sign in to continue</h2>
                <p className="form-description">Create an account or sign in. Your employee workspace, 2026 payslips, and holiday calendar are created on first sign-in.</p>
              </div>

              <div className="role-switch" aria-label="Account type">
                <button className={role === 'employee' ? 'selected' : ''} type="button" onClick={() => { setRole('employee'); setNotice(''); }}>Employee</button>
                <button className={role === 'admin' ? 'selected' : ''} type="button" onClick={() => { setRole('admin'); setNotice(''); }}>Administrator</button>
              </div>

              {role === 'employee' ? (
                <div className="employee-auth">
                  <form className="login-form" onSubmit={passwordAuth}>
                    {mode === 'register' && (
                      <div className="input-wrap"><UserRound size={17} /><input type="text" placeholder="Full name" aria-label="Full name" autoComplete="name" minLength={2} value={fullName} onChange={(event) => setFullName(event.target.value)} required /></div>
                    )}
                    <div className="input-wrap"><Mail size={17} /><input type="email" placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
                    <div className="input-wrap"><LockKeyhole size={17} /><input type="password" placeholder={mode === 'register' ? 'Password (min 8 characters)' : 'Password'} aria-label="Password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 8 : 1} value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
                    <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
                    <button className="text-button" type="button" onClick={() => { setMode(mode === 'register' ? 'signin' : 'register'); setNotice(''); }}>
                      {mode === 'register' ? 'Already registered? Sign in' : 'New here? Create an account'}
                    </button>
                  </form>
                  {googleConfigured && (
                    <>
                      <div className="separator"><span /> <small>OR</small> <span /></div>
                      <div className="google-slot" ref={googleSlot} aria-label="Sign in with Google" />
                    </>
                  )}
                  {config.data?.devLogin && (
                    <>
                      <div className="separator"><span /> <small>LOCAL DEMO ONLY</small> <span /></div>
                      <form className="login-form dev-form" onSubmit={devSignIn}>
                        <div className="input-wrap"><Mail size={17} /><input type="email" placeholder="any email, e.g. you@gmail.com" aria-label="Demo email" value={devEmail} onChange={(event) => setDevEmail(event.target.value)} required /></div>
                        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Demo sign-in'} <ArrowRight size={17} /></button>
                      </form>
                    </>
                  )}
                </div>
              ) : (
                <form className="login-form" onSubmit={adminSignIn}>
                  <label htmlFor="admin-email">Administrator email</label>
                  <div className="input-wrap"><UserRound size={17} /><input id="admin-email" type="email" autoComplete="username" placeholder="you@company.com" value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} required /></div>
                  <label htmlFor="admin-password">Password</label>
                  <div className="input-wrap">
                    <LockKeyhole size={17} />
                    <input id="admin-password" type={passwordVisible ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} required />
                    <button className="visibility-button" type="button" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? 'Hide password' : 'Show password'}>{passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                  </div>
                  <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></button>
                  <p className="admin-note"><ShieldCheck size={15} /> Admin access is provisioned by your organization.</p>
                </form>
              )}

              {notice && <p className="form-notice" role="status">{notice}</p>}
              <div className="auth-footer"><span>Protected with verified identity</span><span>Private workspace</span></div>
            </>
          )}
        </section>
      </section>

      <footer className="portal-footer"><span>QUANTAMSPHERE AI</span><span>Private employee workspace</span><span>Asia/Kolkata · INR</span></footer>
    </main>
  );
}
