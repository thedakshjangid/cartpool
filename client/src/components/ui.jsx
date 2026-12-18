import { STATUS_LABEL } from '../lib/cartStatus';

const cx = (...parts) => parts.filter(Boolean).join(' ');

const VARIANTS = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 focus-visible:outline-brand-600 disabled:bg-slate-300',
  secondary: 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  danger: 'bg-white text-rose-700 ring-1 ring-rose-300 hover:bg-rose-50 disabled:text-slate-400',
  ghost: 'text-brand-700 hover:bg-brand-50 disabled:text-slate-400',
  lime: 'bg-lime-400 text-brand-950 hover:bg-lime-300 focus-visible:outline-lime-300 disabled:bg-slate-300 shadow-sm',
};

export function Button({ variant = 'primary', busy = false, className, children, disabled, ...props }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed',
        VARIANTS[variant],
        className,
      )}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <section className={cx('rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 sm:p-5', className)} {...props}>
      {children}
    </section>
  );
}

export function Spinner({ label = 'Loading', full = false }) {
  return (
    <div role="status" className={cx('flex items-center justify-center gap-3 text-slate-500', full ? 'min-h-[50vh]' : 'py-8')}>
      <span className="size-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" aria-hidden />
      <span>{label}…</span>
    </div>
  );
}

export function Notice({ tone = 'error', title, children, action }) {
  const tones = {
    error: 'bg-rose-50 text-rose-800 ring-rose-200',
    warn: 'bg-amber-50 text-amber-900 ring-amber-200',
    info: 'bg-sky-50 text-sky-900 ring-sky-200',
    success: 'bg-brand-50 text-brand-900 ring-brand-200',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex flex-wrap items-start justify-between gap-3 rounded-xl p-3 text-sm ring-1', tones[tone])}>
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
      {action}
    </div>
  );
}

const STATUS_TONES = {
  open: 'bg-lime-300 text-brand-900',
  locked: 'bg-amber-100 text-amber-900',
  ordered: 'bg-sky-100 text-sky-800',
  ready: 'bg-brand-700 text-lime-300',
  cancelled: 'bg-slate-200 text-slate-700',
};

export function StatusBadge({ status, label }) {
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_TONES[status] || STATUS_TONES.cancelled)}>
      {label ?? (STATUS_LABEL[status] || status)}
    </span>
  );
}

export function Field({ label, error, hint, id, ...props }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <input
        id={id}
        className={cx(
          'block w-full rounded-xl border bg-white px-3 py-2.5 text-base shadow-xs outline-none transition focus:ring-2',
          error ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100',
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-rose-700">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
