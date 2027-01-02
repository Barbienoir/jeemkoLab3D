import React, { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { cx, IconBtn, useTr } from './ui';

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const longDate = (d: Date, lang: string) => d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Calendrier : « dès que possible » ou un jour précis. Les dimanches et les jours trop proches sont fermés. */
export const DatePicker: React.FC<{ value: string; min: Date; onChange: (iso: string) => void }> = ({ value, min, onChange }) => {
  const { lang } = useStore();
  const tr = useTr();
  const first = day(min);
  const last = new Date(first.getFullYear(), first.getMonth() + 3, first.getDate());
  const [open, setOpen] = useState(!!value);
  const start = value ? fromIso(value) : first;
  const [month, setMonth] = useState(new Date(start.getFullYear(), start.getMonth(), 1));
  const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
  const lead = (month.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const chip = (on: boolean) => cx('flex-1 min-h-11 px-1.5 rounded-xl border text-sm font-bold whitespace-nowrap inline-flex items-center justify-center gap-1.5', on ? 'bg-jeemko-navy border-jeemko-navy text-white dark:bg-jeemko-yellow dark:border-jeemko-yellow dark:text-jeemko-navy' : 'line-strong');
  return (
    <div>
      <div className="flex gap-2.5">
        <button type="button" aria-pressed={!open && !value} onClick={() => { onChange(''); setOpen(false); }} className={chip(!open && !value)}>{tr('Dès que possible', 'As soon as possible')}</button>
        <button type="button" aria-expanded={open} onClick={() => setOpen(true)} className={chip(open || !!value)}><CalendarDays className="w-4 h-4 shrink-0" />{tr('Choisir un jour', 'Pick a day')}</button>
      </div>
      {open && (
        <div className="soft border line rounded-2xl p-3 sm:p-4 mt-2.5 max-w-[24rem] animate-jeemko-swap">
          <div className="flex items-center justify-between mb-1.5">
            <IconBtn icon={ChevronLeft} label={tr('Mois précédent', 'Previous month')} disabled={month <= first} onClick={() => move(-1)} />
            <p className="text-sm font-extrabold capitalize" aria-live="polite">{month.toLocaleDateString(loc, { month: 'long', year: 'numeric' })}</p>
            <IconBtn icon={ChevronRight} label={tr('Mois suivant', 'Next month')} disabled={new Date(month.getFullYear(), month.getMonth() + 1, 1) > last} onClick={() => move(1)} />
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {tr(['L', 'M', 'M', 'J', 'V', 'S', 'D'], ['M', 'T', 'W', 'T', 'F', 'S', 'S']).map((d, i) => <span key={i} aria-hidden="true" className="text-xs font-bold ink-3 py-1">{d}</span>)}
            {Array.from({ length: count }, (_, i) => {
              const d = new Date(month.getFullYear(), month.getMonth(), i + 1);
              const iso = toIso(d);
              const on = iso === value;
              const off = d < first || d > last || d.getDay() === 0;
              return <button key={iso} type="button" disabled={off} aria-pressed={on} aria-label={longDate(d, lang)} onClick={() => onChange(iso)} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined} className={cx('h-10 rounded-lg text-sm font-bold tabular-nums transition-colors', on ? 'bg-jeemko-yellow text-jeemko-navy' : off ? 'ink-3 opacity-40 font-medium' : 'hover:bg-slate-200 dark:hover:bg-slate-700')}>{i + 1}</button>;
            })}
          </div>
          {value && <p className="flex items-center justify-between gap-2 border-t line mt-2.5 pt-2 text-sm font-bold"><span className="first-letter:uppercase">{longDate(fromIso(value), lang)}</span><IconBtn icon={X} label={tr('Effacer la date', 'Clear the date')} onClick={() => onChange('')} /></p>}
        </div>
      )}
      <p className="text-xs ink-3 mt-1.5">{tr('L’atelier vous confirme la date. Pas de livraison le dimanche.', 'The workshop confirms the date. No delivery on Sundays.')}</p>
    </div>
  );
};
