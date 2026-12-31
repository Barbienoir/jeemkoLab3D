import React from 'react';
import { Check, Heart, Minus, Plus } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { cx, IconBtn, useTr } from '../shared/ui';
import { shortColor } from './parts';

/** Une couleur en rupture n’est plus proposée. */
export const Swatches: React.FC<{ value: string; onChange: (id: string) => void; labels?: boolean; limit?: number; className?: string }> = ({ value, onChange, labels, limit, className }) => {
  const { colors, lang } = useStore();
  const list = colors.filter((c) => c.available).slice(0, limit);
  const light = (h: string) => ['#f4f3ef', '#f6c343', '#d4a024', '#f8be3d'].includes(h.toLowerCase());
  return (
    <div className={cx(labels ? 'grid grid-cols-5 gap-y-3 gap-x-1' : 'flex flex-wrap gap-2.5', className)}>
      {list.map((c) => {
        const on = c.id === value;
        const l = shortColor(c, lang);
        return (
          <button key={c.id} type="button" aria-pressed={on} aria-label={l} title={l} onClick={() => onChange(c.id)} className="flex flex-col items-center gap-1.5">
            <span className={cx('rounded-full border-2 flex items-center justify-center', labels ? 'w-12 h-12' : 'w-10 h-10', on ? 'border-jeemko-navy dark:border-jeemko-yellow ring-2 ring-jeemko-yellow/70' : 'border-slate-200 dark:border-slate-600')} style={{ backgroundColor: c.hex }}>
              {on && <Check className={cx('w-5 h-5', light(c.hex) ? 'text-jeemko-navy' : 'text-white')} />}
            </span>
            {labels && <span className="text-xs font-bold ink-2">{l}</span>}
          </button>
        );
      })}
    </div>
  );
};

export const FavBtn: React.FC<{ id: string }> = ({ id }) => {
  const { favorites, toggleFavorite } = useStore();
  const tr = useTr();
  const on = favorites.includes(id);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? tr('Retirer des favoris', 'Remove from favorites') : tr('Ajouter aux favoris', 'Add to favorites')} onClick={() => toggleFavorite(id)} className={cx('w-11 h-11 rounded-full border line-strong inline-flex items-center justify-center shrink-0', on ? 'text-[#E11D48]' : 'ink-2')}>
      <Heart className={cx('w-5 h-5', on && 'fill-current')} />
    </button>
  );
};

export const Qty: React.FC<{ n: number; onChange: (n: number) => void; min?: number }> = ({ n, onChange, min = 1 }) => {
  const tr = useTr();
  return (
    <span className="inline-flex items-center border line-strong rounded-xl">
      <IconBtn icon={Minus} label={tr('Diminuer la quantité', 'Decrease quantity')} disabled={n <= min} onClick={() => onChange(n - 1)} />
      <span className="min-w-7 text-center text-sm font-bold tabular-nums" aria-live="polite">{n}</span>
      <IconBtn icon={Plus} label={tr('Augmenter la quantité', 'Increase quantity')} disabled={n >= 999} onClick={() => onChange(n + 1)} />
    </span>
  );
};

