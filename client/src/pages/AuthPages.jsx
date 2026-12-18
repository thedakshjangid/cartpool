import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { fieldErrors } from '../api/errors';
import { Button, Card, Field, Notice } from '../components/ui';
import { DemoRibbon, LogoMark } from '../components/Layout';
import { USE_MOCKS } from '../config';
import { safeReturnPath } from '../lib/returnPath';

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-dvh bg-brand-900">
      <DemoRibbon />
      <div className="relative mx-auto flex max-w-md flex-col px-4 py-10">
        <span className="pointer-events-none absolute top-0 -right-20 size-64 rounded-full bg-lime-400/15 blur-2xl" aria-hidden />
        <div className="relative mb-6 text-center text-white">
          <LogoMark className="mx-auto size-14" />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-brand-100">{subtitle}</p>
        </div>
        <Card className="relative">{children}</Card>
      </div>
    </div>
  );
}

function useReturnPath() {
  const [params] = useSearchParams();
  return safeReturnPath(params.get('next'), '/');
}

export function LoginPage() {
  const { login, status } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = useReturnPath();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (status === 'authenticated') return <Navigate to={next} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(next, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fields = fieldErrors(error);
  const reason = params.get('reason');
  const joining = next.startsWith('/join/');

  return (
    <AuthShell title="Log in to CartPool" subtitle="Split delivery fees with people in your hostel.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {reason === 'expired' && <Notice tone="warn">Your session expired. Log in again to continue.</Notice>}
        {joining && <Notice tone="info">Log in to join the cart you were invited to.</Notice>}
        {error && !Object.keys(fields).length && <Notice>{error.message}</Notice>}
        <Field id="email" label="Email" type="email" autoComplete="email" required value={form.email} error={fields.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field id="password" label="Password" type="password" autoComplete="current-password" required value={form.password} error={fields.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Button type="submit" className="w-full" busy={busy}>Log in</Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        New here? <Link className="font-semibold text-brand-700" to={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link>
      </p>
      {USE_MOCKS && (
        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          Mock accounts: asha@example.test, ravi@example.test (Hostel A), sana@example.test (Hostel B). Password: CartPoolDemo1!
        </p>
      )}
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register, status } = useAuth();
  const navigate = useNavigate();
  const next = useReturnPath();
  const [form, setForm] = useState({ name: '', email: '', password: '', hostelCode: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (status === 'authenticated') return <Navigate to={next} replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register({ ...form, name: form.name.trim(), email: form.email.trim(), hostelCode: form.hostelCode.trim().toUpperCase() });
      navigate(next, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  const fields = fieldErrors(error);

  return (
    <AuthShell title="Create your account" subtitle="Use your hostel’s demo code to see carts in your building.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && !Object.keys(fields).length && <Notice>{error.message}</Notice>}
        <Field id="name" label="Name" autoComplete="given-name" value={form.name} onChange={set('name')} error={fields.name} />
        <Field id="email" label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={fields.email} />
        <Field id="password" label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={fields.password} hint="At least 8 characters" />
        <Field id="hostelCode" label="Hostel code" value={form.hostelCode} onChange={set('hostelCode')} error={fields.hostelCode} hint="Demo codes: A or B" maxLength={4} />
        <Button type="submit" className="w-full" busy={busy}>Create account</Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Already registered? <Link className="font-semibold text-brand-700" to={`/login?next=${encodeURIComponent(next)}`}>Log in</Link>
      </p>
    </AuthShell>
  );
}
