import React from 'react';
import { Banknote, CreditCard } from 'lucide-react';
import type { PaymentMethod } from '../../types/jeemko';
import { cx } from './ui';

export const PaymentBadge: React.FC<{ method: PaymentMethod; size?: 'sm' | 'md' }> = ({ method, size = 'md' }) => {
  const box = cx('inline-flex items-center justify-center shrink-0 overflow-hidden', size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-11 h-11 rounded-xl');
  if (method === 'wave' || method === 'orange_money') {
    return (
      <span className={cx(box, 'bg-white border border-slate-200')} aria-hidden="true">
        <img src={`paiement/${method === 'wave' ? 'wave' : 'orange-money'}.webp`} alt="" className="w-full h-full object-cover" />
      </span>
    );
  }
  const I = method === 'cash' ? Banknote : CreditCard;
  return (
    <span className={cx(box, 'bg-white border border-slate-200 text-jeemko-navy')} aria-hidden="true">
      <I className="w-5 h-5" />
    </span>
  );
};
