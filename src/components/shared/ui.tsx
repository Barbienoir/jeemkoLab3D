import React, { useEffect, useRef } from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, LoaderCircle, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

type Icon = React.ElementType<{ className?: string }>;

/** tr('texte français', 'English text') */
export function useTr() {
  const { lang } = useStore();
  return <T,>(fr: T, en: T): T => (lang === 'en' ? en : fr);
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ---------- Boutons ---------- */
const TONES = {
  primary: 'bg-jeemko-yellow hover:bg-jeemko-yellow-hover active:bg-[#D4A024] text-jeemko-navy',
  navy: 'bg-jeemko-navy hover:bg-jeemko-navy-soft text-white dark:bg-white dark:text-jeemko-navy dark:hover:bg-slate-200',
  outline: 'surface border line-strong ink hover:border-slate-400 dark:hover:border-slate-500',
  whatsapp: 'bg-[#00855C] hover:bg-jeemko-green text-white',
  danger: 'surface border border-jeemko-red/70 accent hover:bg-red-50 dark:hover:bg-red-950/40 dark:border-[#F0756B]/60',
  ghost: 'ink hover:bg-slate-100 dark:hover:bg-slate-800',
};
const SIZES = {
  lg: 'min-h-12 px-5 text-[1rem] rounded-xl',
  md: 'min-h-11 px-4 text-sm rounded-xl',
  sm: 'min-h-9 px-3 text-xs rounded-lg',
};
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
  icon?: Icon;
  iconRight?: Icon;
  full?: boolean;
  href?: string;
  /** Action en cours : le bouton répond tout de suite et ne peut pas être pressé deux fois. */
  busy?: boolean;
}
export const Btn: React.FC<BtnProps> = ({ tone = 'primary', size = 'md', icon: I, iconRight: R, full, href, busy, className, children, ...rest }) => {
  const cls = cx(
    'inline-flex items-center justify-center gap-2 font-bold leading-tight py-2 transition-colors active:scale-[0.99] disabled:opacity-45 disabled:pointer-events-none text-center',
    TONES[tone], SIZES[size], full && 'w-full', className,
  );
  const inner = (
    <>
      {busy ? <LoaderCircle className="w-[1.125rem] h-[1.125rem] shrink-0 animate-spin" /> : I && <I className="w-[1.125rem] h-[1.125rem] shrink-0" />}
      {children}
      {R && <R className="w-[1.125rem] h-[1.125rem] shrink-0" />}
    </>
  );
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>;
  return <button type="button" className={cls} {...rest} disabled={busy || rest.disabled} aria-busy={busy || undefined}>{inner}</button>;
};

export const IconBtn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: Icon; label: string }> = ({ icon: I, label, className, ...rest }) => (
  <button type="button" aria-label={label} title={label} className={cx('w-10 h-10 inline-flex items-center justify-center rounded-xl transition-colors ink-2 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40', className)} {...rest}>
    <I className="w-[1.125rem] h-[1.125rem]" />
  </button>
);

export const BackBtn: React.FC<{ onClick?: () => void; label?: string }> = ({ onClick, label }) => {
  const tr = useTr();
  return (
    <button type="button" onClick={onClick || (() => window.history.back())} className="inline-flex items-center gap-2 min-h-10 text-sm font-semibold ink-2 hover:text-jeemko-red dark:hover:text-jeemko-yellow">
      <ArrowLeft className="w-4 h-4" />
      {label || tr('Retour', 'Back')}
    </button>
  );
};

/* ---------- Blocs ---------- */
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement> & { ref?: React.Ref<HTMLDivElement> }> = ({ className, ...rest }) => (
  <div className={cx('surface border line rounded-2xl', className)} {...rest} />
);

export const Section: React.FC<{ title: string; icon?: Icon; right?: React.ReactNode; className?: string; children: React.ReactNode }> = ({ title, icon: I, right, className, children }) => (
  <Card className={cx('p-5', className)}>
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="font-display text-[1.125rem] font-extrabold ink flex items-center gap-2.5">
        {I && <I className="w-5 h-5 accent shrink-0" />}
        {title}
      </h2>
      {right}
    </div>
    {children}
  </Card>
);

export const Info: React.FC<{ label: string; children: React.ReactNode; tone?: 'warn'; className?: string }> = ({ label, children, tone, className }) => (
  <div className={cx('soft border line rounded-xl px-3.5 py-2.5 min-w-0', className)}>
    <p className={cx('text-xs font-medium', tone === 'warn' ? 'warn' : 'ink-3')}>{label}</p>
    <p className={cx('text-sm font-bold break-words', tone === 'warn' ? 'warn' : 'ink')}>{children}</p>
  </div>
);

export const Row: React.FC<{ label: React.ReactNode; children: React.ReactNode; strong?: boolean; className?: string }> = ({ label, children, strong, className }) => (
  <div className={cx('flex items-baseline justify-between gap-3 text-sm', className)}>
    <span className={strong ? 'font-bold ink' : 'ink-3'}>{label}</span>
    <span className={cx('tabular-nums whitespace-nowrap ink', strong ? 'font-bold' : 'font-semibold')}>{children}</span>
  </div>
);

export const Checks: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="space-y-2.5">
    {items.map((x) => (
      <li key={x} className="flex gap-2.5 text-sm ink-2 font-medium">
        <Check className="w-[1.125rem] h-[1.125rem] ok shrink-0 mt-0.5" />
        {x}
      </li>
    ))}
  </ul>
);

const BADGE = {
  warn: 'warn border-[#B45309]/45 dark:border-[#FFB900]/45',
  ok: 'ok border-[#007A55]/45 dark:border-[#00D492]/45',
  late: 'accent border-jeemko-red/45 dark:border-[#F0756B]/50',
  info: 'text-[#0069A8] dark:text-[#00BCFF] border-[#0069A8]/40 dark:border-[#00BCFF]/40',
  neutral: 'ink-3 border-slate-300 dark:border-slate-600',
};
export type BadgeTone = keyof typeof BADGE;
export const Badge: React.FC<{ tone?: BadgeTone; dot?: boolean; children: React.ReactNode }> = ({ tone = 'neutral', dot = true, children }) => (
  <span className={cx('inline-flex items-center gap-1.5 border rounded-full px-2.5 py-0.5 text-xs font-bold surface', BADGE[tone])}>
    {dot && <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />}
    {children}
  </span>
);

export const Chip: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean; tone?: 'navy' | 'yellow' }> = ({ on, tone = 'navy', className, ...rest }) => (
  <button
    type="button"
    aria-pressed={!!on}
    className={cx(
      'min-h-10 px-4 rounded-xl border text-sm font-bold whitespace-nowrap transition-colors',
      on
        ? tone === 'yellow'
          ? 'bg-jeemko-yellow border-jeemko-yellow text-jeemko-navy'
          : 'bg-jeemko-navy border-jeemko-navy text-white dark:bg-jeemko-yellow dark:border-jeemko-yellow dark:text-jeemko-navy'
        : 'surface line-strong ink-2 hover:border-slate-400 dark:hover:border-slate-500',
      className,
    )}
    {...rest}
  />
);

/* ---------- Formulaires ---------- */
export const inputCls = 'w-full min-h-11 soft border line-strong rounded-xl px-3.5 py-2.5 text-sm font-medium ink placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-jeemko-yellow';

export const Field: React.FC<{ label: string; error?: string; className?: string; children: React.ReactElement<{ id?: string; className?: string; 'aria-invalid'?: boolean }> }> = ({ label, error, className, children }) => {
  const id = React.useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs font-bold ink-2 mb-1.5">{label}</label>
      {React.cloneElement(children, { id, 'aria-invalid': error ? true : undefined, className: cx(children.props.className, error && '!border-jeemko-red dark:!border-[#F0756B]') })}
      {error && <p className="mt-1.5 text-xs font-semibold accent" role="alert">{error}</p>}
    </div>
  );
};

export const Input = ({ className, id, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) => <input id={id} className={cx(inputCls, className)} {...rest} />;
export const Textarea = ({ className, id, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea id={id} className={cx(inputCls, 'resize-y', className)} {...rest} />;
export const Select = ({ className, id, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <span className="relative block">
    <select id={id} className={cx(inputCls, 'appearance-none pr-9 truncate', className)} {...rest}>{children}</select>
    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ink-3" />
  </span>
);

export const Toggle: React.FC<{ on: boolean; onChange: (v: boolean) => void; label: string }> = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative w-12 h-7 rounded-full transition-colors shrink-0', on ? 'bg-jeemko-green' : 'bg-slate-300 dark:bg-slate-600')}>
    <span className={cx('absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform', on && 'translate-x-5')} />
  </button>
);

/* ---------- Pages d’état ---------- */
const STATE_TONE = {
  ok: 'bg-emerald-100 text-[#007A55] dark:bg-emerald-950 dark:text-[#00D492]',
  warn: 'bg-amber-50 text-[#B45309] dark:bg-slate-800 dark:text-[#FFB900]',
  error: 'bg-red-50 text-jeemko-red dark:bg-red-950/60 dark:text-[#F0756B]',
};
export const StateCard: React.FC<{ icon: Icon; tone?: keyof typeof STATE_TONE; title: string; text: string; children?: React.ReactNode; badge?: React.ReactNode; spin?: boolean; live?: string }> = ({ icon: I, tone = 'warn', title, text, children, badge, spin, live }) => (
  <div className="px-4 pt-8 pb-14">
    <Card className="max-w-[32.5rem] mx-auto px-5 sm:px-12 py-12 text-center"><div key={live} className={live ? 'animate-jeemko-swap' : undefined} role={live ? 'status' : undefined}>
      <span className={cx('w-[5.25rem] h-[5.25rem] rounded-full mx-auto flex items-center justify-center', STATE_TONE[tone])}>
        <I className={cx('w-10 h-10', spin && 'animate-spin')} />
      </span>
      {badge && <div className="mt-4">{badge}</div>}
      <h1 className="font-display text-[1.625rem] leading-tight font-extrabold ink mt-5">{title}</h1>
      <p className="ink-2 text-[1rem] mt-3 leading-relaxed">{text}</p></div>
      {children && <div className="mt-6 flex flex-col gap-2.5 max-w-[20rem] mx-auto">{children}</div>}
    </Card>
  </div>
);

/* ---------- Pagination ---------- */
export function usePage<T>(items: T[], per: number, page: number) {
  const pages = Math.max(1, Math.ceil(items.length / per));
  const p = Math.min(page, pages);
  return { p, pages, slice: items.slice((p - 1) * per, p * per), from: items.length ? (p - 1) * per + 1 : 0, to: Math.min(p * per, items.length), total: items.length };
}
export const Pager: React.FC<{ p: number; pages: number; from: number; to: number; total: number; onPage: (n: number) => void; className?: string }> = ({ p, pages, from, to, total, onPage, className }) => {
  const tr = useTr();
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => pages <= 5 || n === 1 || n === pages || Math.abs(n - p) <= 1);
  const b = 'min-w-10 h-10 rounded-xl border text-sm font-bold inline-flex items-center justify-center transition-colors';
  return (
    <nav className={cx('flex items-center justify-between gap-3', className)} aria-label="Pagination">
      <span className="text-sm font-semibold ink-2 tabular-nums">{from}–{to} / {total}</span>
      {pages > 1 && (
        <span className="flex items-center gap-2">
          <button type="button" className={cx(b, 'surface line-strong ink disabled:opacity-40')} disabled={p === 1} onClick={() => onPage(p - 1)} aria-label={tr('Page précédente', 'Previous page')}><ChevronLeft className="w-4 h-4" /></button>
          {nums.map((n) => (
            <button key={n} type="button" onClick={() => onPage(n)} aria-current={n === p ? 'page' : undefined} className={cx(b, n === p ? 'bg-jeemko-yellow border-jeemko-yellow text-jeemko-navy' : 'surface line-strong ink')}>{n}</button>
          ))}
          <button type="button" className={cx(b, 'surface line-strong ink disabled:opacity-40')} disabled={p === pages} onClick={() => onPage(p + 1)} aria-label={tr('Page suivante', 'Next page')}><ChevronRight className="w-4 h-4" /></button>
        </span>
      )}
    </nav>
  );
};

/* ---------- Fenêtres ---------- */
export const Dialog: React.FC<{ open: boolean; onClose: () => void; icon?: Icon; danger?: boolean; title: string; text?: string; children?: React.ReactNode }> = ({ open, onClose, icon: I, danger, title, text, children }) => {
  const tr = useTr();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea')].filter((x) => !x.hasAttribute('disabled'));
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-4" role="presentation">
      <div className="absolute inset-0 bg-jeemko-navy/60" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="relative surface rounded-2xl w-full max-w-[24rem] max-h-[86vh] overflow-y-auto p-5 shadow-2xl animate-jeemko-page outline-none">
        <div className="flex items-start justify-between">
          {I ? <I className={cx('w-6 h-6', danger ? 'accent' : 'text-[#0069A8] dark:text-jeemko-yellow')} /> : <span />}
          <button type="button" onClick={onClose} aria-label={tr('Fermer', 'Close')} className="w-9 h-9 -mt-1.5 -mr-1.5 rounded-lg inline-flex items-center justify-center ink hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-5 h-5" /></button>
        </div>
        <h2 className="font-display text-[1.3125rem] font-extrabold ink mt-2">{title}</h2>
        {text && <p className="ink-2 text-sm mt-1.5 font-medium">{text}</p>}
        {children && <div className="mt-4 flex flex-col gap-2.5">{children}</div>}
      </div>
    </div>
  );
};

export const OptionList: React.FC<{ value: string; options: [string, string][]; onChange: (v: string) => void }> = ({ value, options, onChange }) => (
  <div className="flex flex-col gap-2">
    {options.map(([id, label]) => (
      <button key={id} type="button" onClick={() => onChange(id)} aria-pressed={value === id} className={cx('min-h-11 px-4 rounded-xl border text-sm font-bold text-left', value === id ? 'bg-jeemko-yellow border-jeemko-yellow text-jeemko-navy' : 'surface line-strong ink')}>{label}</button>
    ))}
  </div>
);

export const Stars: React.FC<{ n: number }> = ({ n }) => (
  <span className="inline-flex gap-0.5 text-jeemko-yellow" aria-label={`${n}/5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <svg key={i} viewBox="0 0 24 24" className="w-4 h-4" fill={i <= n ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" strokeLinejoin="round" /></svg>
    ))}
  </span>
);

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
