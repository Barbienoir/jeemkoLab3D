import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Order, QuoteRequest } from '../../types/jeemko';
import { cx, useTr } from '../shared/ui';

const MONTHS = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
/** « 31 déc. » vers une date, dans l’année la plus proche d’aujourd’hui. */
export function parseDay(label: string): number {
  const m = label.match(/(\d{1,2})\s+([^\s.,]+)/);
  if (!m) return 0;
  const month = MONTHS.findIndex((x) => m[2].toLowerCase().startsWith(x));
  if (month < 0) return 0;
  const now = new Date();
  const c = [-1, 0, 1].map((d) => new Date(now.getFullYear() + d, month, +m[1]).getTime());
  return c.sort((a, b) => Math.abs(a - now.getTime()) - Math.abs(b - now.getTime()))[0];
}
export const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

export const isOpen = (o: Order) => !o.archived && o.orderStatus === 'in_progress';
/** En retard : signalé, ou commande réelle dont la date est passée sans être prête. */
export const isLate = (o: Order) => isOpen(o) && o.productionStatus !== 'ready' && (!!o.isLate || (/^ord-\d{12,}$/.test(o.id) && parseDay(o.dueDate) < today()));
export const waitsDeposit = (o: Order) => isOpen(o) && o.paymentStatus === 'to_verify';
export const isReady = (o: Order) => isOpen(o) && o.productionStatus === 'ready' && o.deliveryStatus !== 'delivered';
export const quoteOpen = (q: QuoteRequest) => q.status === 'received' || q.status === 'studying';
export const LOW = 400;
export const byDue = (a: Order, b: Order) => Number(isOpen(b)) - Number(isOpen(a)) || (isOpen(a) ? parseDay(a.dueDate) - parseDay(b.dueDate) : parseDay(b.dueDate) - parseDay(a.dueDate));
export const itemsText = (o: Order, name: (i: Order['items'][number]) => string) => o.items.map((i) => `${i.quantity} × ${name(i)}`).join(' + ');

export function useCounts() {
  const { orders, quotes, colors, notifications, reviews } = useStore();
  return {
    orders: orders.filter(waitsDeposit).length,
    quotes: quotes.filter(quoteOpen).length,
    filaments: colors.filter((c) => !c.available || c.stockGrams < LOW).length,
    reviews: reviews.filter((r) => r.status === 'pending').length,
    unread: notifications.filter((n) => n.audience === 'atelier' && !n.read).length,
  };
}

/** Prochaine étape d’une commande. */
export function useNext() {
  const tr = useTr();
  return (o: Order): { label: string; short: string; pay?: boolean } | null => {
    if (o.orderStatus !== 'in_progress') return null;
    if (o.paymentStatus === 'to_verify') return { label: tr('vérifier l’acompte', 'check the deposit'), short: tr('Vérifier', 'Check'), pay: true };
    if (o.paymentStatus === 'deposit_unpaid' && o.depositRequired > 0) return { label: tr('attendre l’acompte', 'wait for the deposit'), short: tr('Vérifier', 'Check'), pay: true };
    const p = { to_validate: [tr('valider la commande', 'approve the order')], to_launch: [tr('lancer la fabrication', 'start printing')], printing: [tr('contrôle qualité', 'quality check')], quality_check: [tr('marquer comme prête', 'mark as ready')], ready: [''] }[o.productionStatus][0];
    if (p) return { label: p, short: tr('Avancer', 'Advance') };
    if (o.deliveryStatus === 'to_prepare' || o.deliveryStatus === 'to_hand_over') return { label: o.deliveryFee ? tr('confier au livreur', 'hand to the courier') : tr('remettre au client', 'hand to the customer'), short: tr('Livrer', 'Deliver') };
    if (o.deliveryStatus === 'in_delivery') return { label: tr('marquer comme livrée', 'mark as delivered'), short: tr('Livrée', 'Delivered') };
    return o.remainingBalance > 0 ? { label: tr('encaisser le solde', 'collect the balance'), short: tr('Encaisser', 'Collect'), pay: true } : null;
  };
}

export const Wrap: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => <div className={cx('p-4 sm:p-6 lg:p-8 max-w-[80rem]', className)}>{children}</div>;

export const Title: React.FC<{ title: string; text?: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 mb-5"><div className="min-w-0"><h1 className="font-display text-[1.5rem] sm:text-[1.75rem] leading-tight font-extrabold">{title}</h1>{text && <p className="text-sm ink-2 mt-0.5">{text}</p>}</div>{children}</div>
);

/** Tableau sur ordinateur, cartes sur mobile. */
export interface Col<T> { head: string; w: string; cell: (x: T) => React.ReactNode; right?: boolean; label?: boolean }
export function DataTable<T>({ rows, cols, rowKey, onOpen, footer, openLabel }: { rows: T[]; cols: Col<T>[]; rowKey: (x: T) => string; onOpen: (x: T) => void; footer?: React.ReactNode; openLabel: (x: T) => string }) {
  const grid = { '--cols': `${cols.map((c) => c.w).join(' ')} 1.5rem` } as React.CSSProperties;
  const g = 'lg:grid lg:grid-cols-[var(--cols)] lg:gap-4 lg:items-center';
  return (
    <div className="surface border line rounded-2xl overflow-hidden" style={grid}>
      <div className={cx(g, 'hidden px-6 py-3.5 soft border-b line text-xs font-bold ink-3')}>{cols.map((c) => <span key={c.head} className={c.right ? 'text-right' : ''}>{c.head}</span>)}<span /></div>
      <ul>{rows.map((r) => (
        <li key={rowKey(r)} className="border-b line last:border-b-0">
          <button type="button" onClick={() => onOpen(r)} aria-label={openLabel(r)} className={cx(g, 'w-full text-left px-4 sm:px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 relative flex flex-col gap-1.5 pr-10 lg:pr-6')}>
            {cols.map((c) => <span key={c.head} className={cx('text-sm min-w-0', c.right && 'lg:text-right')}>{c.label && <span className="lg:hidden text-xs ink-3 mr-1.5">{c.head}</span>}{c.cell(r)}</span>)}
            <ChevronRight className="w-4 h-4 ink-3 absolute right-4 top-1/2 -translate-y-1/2 lg:static lg:translate-y-0" />
          </button>
        </li>
      ))}</ul>
      {footer && <div className="px-4 sm:px-6 py-4 border-t line">{footer}</div>}
    </div>
  );
}

export const SearchBox: React.FC<{ value: string; onChange: (v: string) => void; label: string; className?: string }> = ({ value, onChange, label, className }) => (
  <label className={cx('relative block', className)}><svg viewBox="0 0 24 24" className="w-[1.125rem] h-[1.125rem] absolute left-3.5 top-1/2 -translate-y-1/2 ink-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.8-3.8" /></svg><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} className="w-full min-h-11 surface border line-strong rounded-xl pl-11 pr-3 text-sm font-medium placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-jeemko-yellow" /></label>
);
export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g, '');
export const chipRow = 'flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap';
