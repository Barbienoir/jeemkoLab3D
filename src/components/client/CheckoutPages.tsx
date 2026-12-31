import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Clock, FileText, Gift, Hourglass, LoaderCircle, Printer, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { DISTRICTS, REGIONS } from '../../data/collection';
import { trData } from '../../i18n/dynamic';
import type { CartItem, Navigate, Order, PaymentMethod } from '../../types/jeemko';
import { buildWhatsappUrl, computeDeposit, formatFcfa, formatPhoneSn, normalizePhone, paymentMethodLabel } from '../../utils/format';
import { BrandMark } from '../shared/BrandMark';
import { PaymentBadge } from '../shared/PaymentBadges';
import { ProductThumb } from '../shared/ProductThumb';
import { QrCodeSvg } from '../shared/QrCodeSvg';
import { BackBtn, Badge, Btn, Card, Chip, cx, Field, IconBtn, Input, Row, Select, StateCard, Toggle, useTr } from '../shared/ui';
import { useItemDetail, useItemName } from './parts';
import { Qty } from './swatches';
import { NotFoundPage } from './InfoPages';

export const trackingUrl = (code: string) => `${window.location.origin}${window.location.pathname}#/suivi/${code}`;
export const zoneLabel = (z: { label: string; labelEn: string }, lang: string) => (lang === 'en' ? z.labelEn : z.label);
const feeText = (n: number, tr: <T,>(a: T, b: T) => T) => (n === 0 ? tr('Gratuit', 'Free') : formatFcfa(n));

function useTotals(items: CartItem[]) {
  const { settings, deliveryDraft } = useStore();
  const zone = settings.deliveryZones.find((z) => z.id === deliveryDraft.zoneId) || settings.deliveryZones[0];
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const total = subtotal + zone.fee;
  const deposit = computeDeposit(total, settings.depositPercent);
  return { zone, subtotal, total, deposit };
}

const StepTag: React.FC<{ n: number }> = ({ n }) => <p className="text-sm font-extrabold accent tracking-wide">{n} / 3</p>;
const H1: React.FC<{ children: React.ReactNode }> = ({ children }) => <h1 className="font-display text-[1.875rem] sm:text-[2.125rem] leading-tight font-extrabold tracking-tight">{children}</h1>;

/* ---------------------------------------------------------------- C11, E01 */
export const CartPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { cart, updateCartQty, removeFromCart, settings } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  if (!cart.length) {
    return (
      <StateCard icon={ShoppingBag} title={tr('Votre panier est vide', 'Your cart is empty')} text={tr('Choisissez un modèle ou créez votre objet dans le Studio 3D.', 'Pick a model or create your object in the 3D Studio.')}>
        <Btn full size="lg" onClick={() => navigate('catalog')}>{tr('Parcourir le catalogue', 'Browse the catalog')}</Btn>
        <Btn full size="lg" tone="outline" onClick={() => navigate('studio')}>{tr('Ouvrir le Studio 3D', 'Open the 3D Studio')}</Btn>
      </StateCard>
    );
  }
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  return (
    <div className="max-w-[62rem] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <StepTag n={1} />
      <H1>{tr('Panier', 'Cart')}</H1>
      <div className="grid lg:grid-cols-[1.9fr_1fr] gap-5 items-start mt-5">
        <ul className="space-y-3">
          {cart.map((it) => (
            <li key={it.id}>
              <Card className="p-3.5 sm:p-4 flex gap-4">
                <span className="w-[5.25rem] h-[5.25rem] rounded-xl overflow-hidden shrink-0"><ProductThumb name={nameOf(it)} imageUrl={it.imageUrl} model3d={it.model3d} aspectClass="aspect-square" /></span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><h2 className="font-display font-bold text-[1.0625rem] leading-snug">{nameOf(it)}</h2><p className="text-xs ink-3">{detailOf(it)}</p></div>
                    <IconBtn icon={Trash2} label={tr(`Retirer ${it.productName}`, `Remove ${nameOf(it)}`)} onClick={() => removeFromCart(it.id)} className="-mt-1.5 -mr-1.5" />
                  </div>
                  <div className="flex items-center justify-between gap-3 mt-1.5 flex-wrap">
                    <span className="font-bold accent tabular-nums text-sm">{formatFcfa(it.unitPrice * it.quantity)}</span>
                    <Qty n={it.quantity} onChange={(n) => updateCartQty(it.id, n - it.quantity)} />
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
        <Card className="p-5 sm:p-6 lg:sticky lg:top-20">
          <h2 className="font-display text-[1.1875rem] font-extrabold mb-4">{tr('Récapitulatif', 'Summary')}</h2>
          <Row label={tr('Sous-total', 'Subtotal')}>{formatFcfa(subtotal)}</Row>
          <div className="flex justify-between gap-3 text-xs ink-3 mt-2"><span>{tr('Livraison', 'Delivery')}</span><span className="text-right">{tr('À choisir à l’étape suivante', 'Chosen in the next step')}</span></div>
          <Row strong className="mt-4" label={`${tr('Acompte estimé', 'Estimated deposit')} (${settings.depositPercent} %)`}>{formatFcfa(computeDeposit(subtotal, settings.depositPercent))}</Row>
          <Btn full size="lg" iconRight={ArrowRight} className="mt-4" onClick={() => navigate('delivery')}>{tr('Passer à la livraison', 'Go to delivery')}</Btn>
        </Card>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- C12 */
export const DeliveryPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { cart, deliveryDraft: d, updateDeliveryDraft: set, settings, accounts, currentAccountId, lang } = useStore();
  const tr = useTr();
  const { zone, subtotal, total } = useTotals(cart);
  const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => {
    const a = accounts.find((x) => x.id === currentAccountId);
    if (a) set({ name: d.name || a.name, phone: d.phone || a.phone, landmark: d.landmark || (d.address ? '' : a.address) });
    // Pré-remplissage à l’ouverture seulement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!cart.length) return <CartPage navigate={navigate} />;
  const pickup = zone.id === 'pickup' || zone.fee === 0;
  const places = zone.id === settings.deliveryZones[1]?.id ? REGIONS : DISTRICTS;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (d.name.trim().length < 2) x.name = tr('Indiquez votre nom.', 'Enter your name.');
    if (normalizePhone(d.phone).length !== 9) x.phone = tr('Le numéro doit avoir 9 chiffres.', 'The number must have 9 digits.');
    if (!pickup && !d.address) x.address = tr('Indiquez où livrer votre commande.', 'Tell us where to deliver.');
    setErr(x);
    if (Object.keys(x).length) return void window.setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 30);
    navigate('payment');
  };
  const nErr = Object.values(err).filter(Boolean).length;
  return (
    <form onSubmit={submit} noValidate className="max-w-[62rem] mx-auto px-4 sm:px-6 pt-5 pb-8">
      <BackBtn onClick={() => navigate('cart')} />
      <div className="mt-1"><StepTag n={2} /><H1>{tr('Livraison', 'Delivery')}</H1></div>
      {nErr > 0 && <p role="alert" className="mt-4 rounded-xl border border-jeemko-red/40 bg-red-50 dark:bg-red-950/40 accent text-sm font-bold px-4 py-3">{nErr === 1 ? tr('Un champ est à corriger.', 'One field needs fixing.') : nErr === 2 ? tr('Deux champs sont à corriger.', 'Two fields need fixing.') : tr(`${nErr} champs sont à corriger.`, `${nErr} fields need fixing.`)}</p>}
      <div className="grid lg:grid-cols-[1.9fr_1fr] gap-5 items-start mt-5">
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-[1.1875rem] font-extrabold mb-3.5">{tr('Mode de remise', 'How to receive it')}</h2>
            <div className="space-y-2.5" role="radiogroup" aria-label={tr('Mode de remise', 'How to receive it')}>
              {settings.deliveryZones.map((z) => {
                const on = z.id === zone.id;
                return <button key={z.id} type="button" role="radio" aria-checked={on} onClick={() => { set({ zoneId: z.id, address: z.fee > 0 && !(z.id === settings.deliveryZones[1]?.id ? REGIONS : DISTRICTS).includes(d.address) ? '' : d.address }); setErr((x) => ({ ...x, address: '' })); }} className={cx('w-full min-h-13 px-4 rounded-xl border flex items-center gap-3 text-left text-sm font-bold', on ? 'border-jeemko-navy dark:border-jeemko-yellow soft' : 'line-strong')}><Radio on={on} /><span className="flex-1">{zoneLabel(z, lang)}</span><span className="tabular-nums whitespace-nowrap">{feeText(z.fee, tr)}</span></button>;
              })}
            </div>
          </Card>
          <Card className="p-5 sm:p-6 grid sm:grid-cols-2 gap-4">
            <Field label={tr('Nom complet *', 'Full name *')} error={err.name}><Input autoComplete="name" value={d.name} onChange={(e) => { set({ name: e.target.value }); setErr((x) => ({ ...x, name: '' })); }} placeholder="Awa Diop" /></Field>
            <Field label={tr('Téléphone (+221) *', 'Phone (+221) *')} error={err.phone}><Input type="tel" inputMode="tel" autoComplete="tel-national" value={d.phone} onChange={(e) => { set({ phone: e.target.value }); setErr((x) => ({ ...x, phone: '' })); }} placeholder="77 000 11 22" /></Field>
            {!pickup && <Field label={places === REGIONS ? tr('Région *', 'Region *') : tr('Quartier *', 'District *')} error={err.address}><Select value={d.address} onChange={(e) => { set({ address: e.target.value }); setErr((x) => ({ ...x, address: '' })); }}><option value="">{tr('Choisir…', 'Choose…')}</option>{places.map((x) => <option key={x} value={x}>{x}</option>)}</Select></Field>}
            {!pickup && <Field label={tr('Point de repère (pour le livreur)', 'Landmark (for the courier)')}><Input value={d.landmark} onChange={(e) => set({ landmark: e.target.value })} placeholder={tr('Ex. près de la pharmacie', 'E.g. near the pharmacy')} /></Field>}
            {pickup && <p className="sm:col-span-2 text-sm ink-2">{tr('Retrait à l’atelier', 'Pickup at the workshop')} : <strong>{settings.pickupAddress}</strong></p>}
            <div className="sm:col-span-2">
              <p className="text-xs font-bold ink-2 mb-1.5">{tr('Recevoir le lien de suivi par', 'Get the tracking link by')}</p>
              <div className="flex gap-2.5">{(['whatsapp', 'sms'] as const).map((c) => <button key={c} type="button" aria-pressed={d.channel === c} onClick={() => set({ channel: c })} className={cx('flex-1 min-h-11 rounded-xl border text-sm font-bold', d.channel === c ? 'bg-jeemko-navy border-jeemko-navy text-white dark:bg-jeemko-yellow dark:border-jeemko-yellow dark:text-jeemko-navy' : 'line-strong')}>{c === 'whatsapp' ? 'WhatsApp' : 'SMS'}</button>)}</div>
            </div>
            <div className="sm:col-span-2 flex items-center gap-3 border-t line pt-4"><Gift className="w-5 h-5 accent" /><div className="flex-1"><p className="text-sm font-bold">{tr('C’est un cadeau', 'It’s a gift')}</p><p className="text-xs ink-3">{tr('Le prix n’est pas écrit sur le colis.', 'The price is not shown on the parcel.')}</p></div><Toggle on={d.gift} onChange={(gift) => set({ gift })} label={tr('C’est un cadeau', 'It’s a gift')} /></div>
          </Card>
        </div>
        <Card className="p-5 sm:p-6 lg:sticky lg:top-20 space-y-2.5">
          <h2 className="font-display text-[1.1875rem] font-extrabold mb-1">Total</h2>
          <Row label={tr('Articles', 'Items')}>{formatFcfa(subtotal)}</Row>
          <Row label={tr('Livraison', 'Delivery')}>{feeText(zone.fee, tr)}</Row>
          <Row label="Total" strong className="border-t line pt-3 !text-[1.0625rem]">{formatFcfa(total)}</Row>
          <Btn type="submit" full size="lg" iconRight={ArrowRight} className="!mt-4">{nErr ? tr('Corriger et continuer', 'Fix and continue') : tr('Continuer vers l’acompte', 'Continue to deposit')}</Btn>
        </Card>
      </div>
    </form>
  );
};
export const Radio: React.FC<{ on: boolean }> = ({ on }) => <span className={cx('w-5 h-5 rounded-full border-2 inline-flex items-center justify-center shrink-0', on ? 'border-jeemko-navy dark:border-jeemko-yellow' : 'border-slate-400')}>{on && <span className="w-2.5 h-2.5 rounded-full bg-jeemko-navy dark:bg-jeemko-yellow" />}</span>;

/* ---------------------------------------------------------------- C13 */
export const PaymentPage: React.FC<{ orderCode?: string; navigate: Navigate }> = ({ orderCode, navigate }) => {
  const { cart, orders, settings } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const t = useTotals(cart);
  const order = orderCode ? orders.find((o) => o.code === orderCode) : undefined;
  const methods = settings.paymentMethods;
  const [method, setMethod] = useState<PaymentMethod>(methods.wave ? 'wave' : 'orange_money');
  if (!order && !cart.length) return <CartPage navigate={navigate} />;
  if (order && order.paymentStatus !== 'deposit_unpaid') {
    return <StateCard icon={CircleCheck} tone="ok" title={tr('Acompte déjà envoyé', 'Deposit already sent')} text={tr('Suivez l’avancement de votre commande.', 'Follow your order’s progress.')}><Btn full size="lg" onClick={() => navigate('track-detail', { code: order.code })}>{tr('Suivre ma commande', 'Track my order')}</Btn></StateCard>;
  }
  const items = order ? order.items : cart;
  const sum = order ? { subtotal: order.subtotal, fee: order.deliveryFee, total: order.total, deposit: order.depositRequired || computeDeposit(order.total, settings.depositPercent) } : { subtotal: t.subtotal, fee: t.zone.fee, total: t.total, deposit: t.deposit };
  const back = () => (order ? navigate('track-detail', { code: order.code }) : navigate('delivery'));
  const steps: [string, (() => void) | null][] = order
    ? [[tr('Devis', 'Quote'), () => navigate('quote-detail', { code: order.sourceQuoteCode || '' })], [tr('Livraison', 'Delivery'), null], [`3. ${tr('Paiement', 'Payment')}`, null]]
    : [[tr('Panier', 'Cart'), () => navigate('cart')], [tr('Livraison', 'Delivery'), () => navigate('delivery')], [`3. ${tr('Paiement', 'Payment')}`, null]];
  const line = 'flex justify-between gap-4 text-sm';
  const opts: [PaymentMethod, string, string][] = [
    ...(methods.wave ? [['wave', tr('Payer avec Wave', 'Pay with Wave'), tr('Validation dans l’application', 'Approve in the app')] as [PaymentMethod, string, string]] : []),
    ...(methods.orange_money ? [['orange_money', tr('Payer avec Orange Money', 'Pay with Orange Money'), tr('#144# ou application', '#144# or app')] as [PaymentMethod, string, string]] : []),
  ];
  return (
    <div className="max-w-[49.5rem] mx-auto px-4 sm:px-6 pt-6 pb-10">
      <div className="flex items-center gap-2 sm:gap-2.5">
        <IconBtn icon={ArrowLeft} label={tr('Retour', 'Back')} onClick={back} className="-ml-2 !w-9" />
        {steps.map(([l, go], i) => (
          <React.Fragment key={l}>
            {i > 0 && <span className="flex-1 h-0.5 rounded-full bg-jeemko-navy dark:bg-slate-600" />}
            <button type="button" disabled={!go} onClick={go || undefined} aria-current={i === 2 ? 'step' : undefined} className="min-h-10 px-3 sm:px-4.5 rounded-full bg-jeemko-navy text-white dark:bg-jeemko-yellow dark:text-jeemko-navy text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap">{i < 2 && <Check className="w-4 h-4" />}{l}</button>
          </React.Fragment>
        ))}
      </div>
      <div className="mt-4"><H1>{tr('Choisissez votre paiement', 'Choose how to pay')}</H1></div>
      <div className="rounded-2xl bg-jeemko-navy text-white p-5 sm:p-6 mt-5 space-y-2.5 dark:border dark:border-slate-700">
        <h2 className="text-sm font-bold">{tr('Récapitulatif de la commande', 'Order summary')}</h2>
        {items.map((i) => <div key={i.id} className={line}><span>{i.quantity} × {nameOf(i)}</span><span className="tabular-nums whitespace-nowrap">{formatFcfa(i.unitPrice * i.quantity)}</span></div>)}
        <div className={cx(line, 'border-t border-white/20 pt-3')}><span>{tr('Articles', 'Items')}</span><span className="tabular-nums">{formatFcfa(sum.subtotal)}</span></div>
        <div className={line}><span>{tr('Livraison', 'Delivery')}</span><span className="tabular-nums">{feeText(sum.fee, tr)}</span></div>
        <div className={cx(line, 'border-t border-white/20 pt-3 font-bold')}><span>Total</span><span className="tabular-nums">{formatFcfa(sum.total)}</span></div>
        <div className="flex justify-between gap-4 text-[1.0625rem] font-extrabold"><span>{tr('Acompte à payer', 'Deposit to pay')} ({settings.depositPercent} %)</span><span className="text-jeemko-yellow tabular-nums whitespace-nowrap">{formatFcfa(sum.deposit)}</span></div>
        <div className={line}><span>{tr('Solde à la livraison', 'Balance on delivery')}</span><span className="tabular-nums">{formatFcfa(sum.total - sum.deposit)}</span></div>
      </div>
      <div className="space-y-3 mt-4" role="radiogroup" aria-label={tr('Moyen de paiement', 'Payment method')}>
        {opts.map(([id, a, b]) => {
          const on = method === id;
          return <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setMethod(id)} className={cx('w-full p-4 rounded-2xl border-2 flex items-center gap-3.5 text-left', on ? 'border-jeemko-yellow bg-[#FFF0C2] dark:bg-slate-800' : 'surface line')}><Radio on={on} /><PaymentBadge method={id} /><span><span className="block text-sm font-bold">{a}</span><span className="block text-xs ink-2">{b}</span></span></button>;
        })}
        <div className="surface border-2 line rounded-2xl p-4 flex items-center gap-3.5 opacity-90"><span className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-600 shrink-0" /><PaymentBadge method="card_soon" /><span className="flex-1"><span className="block text-sm font-bold">{tr('Payer par carte bancaire', 'Pay by card')}</span><span className="block text-xs ink-3">{tr('Pas encore disponible', 'Not available yet')}</span></span><span className="soft rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap">{tr('À venir', 'Soon')}</span></div>
      </div>
      <p className="text-center text-xs ink-2 my-4">{tr('Acompte arrondi aux 100 FCFA supérieurs. Solde à la livraison : espèces, Wave ou Orange Money.', 'Deposit rounded up to the next 100 FCFA. Balance on delivery: cash, Wave or Orange Money.')}</p>
      <Btn full size="lg" className="!min-h-13" disabled={!opts.length} onClick={() => navigate('payment-state', { state: 'attente', m: method, ...(order ? { commande: order.code } : {}) })}>{tr('Payer l’acompte', 'Pay the deposit')} · {formatFcfa(sum.deposit)}</Btn>
      <p className="text-center text-xs ink-3 mt-3">{tr('Paiement simulé : aucun argent n’est débité.', 'Simulated payment: no money is taken.')}</p>
    </div>
  );
};

/* ---------------------------------------------------------------- E04, E05, E06 */
export const PaymentStatePage: React.FC<{ params: Record<string, string>; navigate: Navigate }> = ({ params, navigate }) => {
  const { cart, orders, deliveryDraft: d, createOrder, payOrderDeposit, settings } = useStore();
  const tr = useTr();
  const { zone, deposit } = useTotals(cart);
  const order = params.commande ? orders.find((o) => o.code === params.commande) : undefined;
  const method: PaymentMethod = params.m === 'orange_money' ? 'orange_money' : 'wave';
  const extra: Record<string, string> = params.commande ? { commande: params.commande } : {};
  const state = params.state;
  const once = useRef(false);
  const [left, setLeft] = useState(180);
  const [phase, setPhase] = useState<'wait' | 'checking' | 'pending'>('wait');
  const [sim, setSim] = useState<'ok' | 'pending' | 'fail'>('ok');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const nav = useRef(navigate);
  nav.current = navigate;
  useEffect(() => {
    if (state !== 'attente') return;
    setLeft(180);
    const end = Date.now() + 180_000;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && !once.current && phaseRef.current !== 'checking') nav.current('payment-state', { state: 'expire', m: method, ...extra });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, method]);

  const ready = order ? true : cart.length > 0 && d.name.trim().length > 1 && normalizePhone(d.phone).length === 9;
  if (!ready && !once.current) return <CartPage navigate={navigate} />;
  const place = (outcome: 'sent' | 'on_delivery') => {
    if (once.current) return;
    once.current = true;
    let code: string;
    if (order) {
      if (outcome === 'sent') payOrderDeposit(order.code, method);
      code = order.code;
    } else {
      code = createOrder({
        items: cart, customerName: d.name, customerPhone: d.phone,
        customerAddress: zone.fee === 0 ? settings.pickupAddress : [d.address, d.landmark].filter(Boolean).join(', '),
        deliveryZoneId: zone.id, notifyChannel: d.channel, paymentMethod: outcome === 'sent' ? method : 'cash', demoPaymentOutcome: outcome, gift: d.gift,
      }).code;
    }
    navigate('confirmation', { code });
  };
  const amount = order ? order.depositRequired : deposit;
  const other = () => navigate('payment', extra);

  if (state === 'echec') {
    return (
      <StateCard icon={CircleX} tone="error" title={tr('Le paiement n’a pas abouti', 'The payment did not go through')} text={tr('Rien n’a été débité. Votre commande est gardée pendant 30 minutes.', 'Nothing was charged. Your order is kept for 30 minutes.')}>
        <Btn full size="lg" onClick={() => navigate('payment-state', { state: 'attente', m: method, ...extra })}>{tr('Réessayer', 'Try again')}</Btn>
        {settings.paymentMethods.balanceOnDelivery && !order && <Btn full size="lg" tone="outline" onClick={() => place('on_delivery')}>{tr('Payer à la livraison', 'Pay on delivery')}</Btn>}
        <Btn full size="lg" tone="outline" href={buildWhatsappUrl(settings.whatsappPhone, tr('Bonjour Jeemko Lab, mon paiement n’a pas abouti.', 'Hello Jeemko Lab, my payment did not go through.'))}>{tr('Écrire à l’atelier', 'Write to the workshop')}</Btn>
      </StateCard>
    );
  }
  if (state === 'expire') {
    return (
      <StateCard icon={Clock} tone="warn" title={tr('Le délai est dépassé', 'Time is up')} text={tr('La demande de paiement a expiré. Vous pouvez en lancer une nouvelle.', 'The payment request expired. You can start a new one.')}>
        <Btn full size="lg" onClick={() => navigate('payment-state', { state: 'attente', m: method, ...extra })}>{tr('Relancer le paiement', 'Restart the payment')}</Btn>
        <Btn full size="lg" tone="outline" onClick={() => (order ? navigate('track-detail', { code: order.code }) : navigate('cart'))}>{order ? tr('Revenir à ma commande', 'Back to my order') : tr('Revenir au panier', 'Back to cart')}</Btn>
      </StateCard>
    );
  }
  const checking = phase === 'checking';
  const verify = () => {
    if (once.current || checking) return;
    setPhase('checking');
    timer.current = window.setTimeout(() => {
      if (sim === 'ok') return place('sent');
      if (sim === 'fail') return navigate('payment-state', { state: 'echec', m: method, ...extra });
      setPhase('pending');
    }, 1400);
  };
  const brand = paymentMethodLabel(method);
  const view = checking
    ? { icon: LoaderCircle, title: tr('Vérification en cours', 'Checking'), text: tr(`Nous cherchons la réponse de ${brand}.`, `We are looking for ${brand}’s answer.`) }
    : phase === 'pending'
      ? { icon: Hourglass, title: tr('Toujours en attente', 'Still pending'), text: tr(`${brand} n’a pas encore répondu. Validez la demande sur votre téléphone, puis vérifiez à nouveau.`, `${brand} has not answered yet. Approve the request on your phone, then check again.`) }
      : { icon: Hourglass, title: tr('Paiement en attente', 'Payment pending'), text: tr('Validez la demande sur votre téléphone, puis touchez « J’ai validé ».', 'Approve the request on your phone, then tap “I approved it”.') };
  return (
    <StateCard {...view} tone="warn" spin={checking} live={phase}>
      <p className="text-sm font-bold tabular-nums flex items-center justify-center gap-2.5"><PaymentBadge method={method} size="sm" />{brand} · {formatFcfa(amount)} · {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <Btn full size="lg" busy={checking} onClick={verify}>{checking ? tr('Vérification en cours', 'Checking') : phase === 'pending' ? tr('Vérifier à nouveau', 'Check again') : tr('J’ai validé', 'I approved it')}</Btn>
      <Btn full size="lg" tone="outline" disabled={checking} onClick={other}>{tr('Changer de moyen', 'Change method')}</Btn>
      <div className="border-t line mt-3 pt-4">
        <p className="text-xs ink-3">{tr('Paiement simulé : aucun argent n’est débité et aucune demande n’arrive sur votre téléphone. Réponse à essayer :', 'Simulated payment: no money is taken and no request reaches your phone. Answer to try:')}</p>
        <div className="flex flex-wrap justify-center gap-2 mt-2.5" role="group" aria-label={tr('Réponse simulée', 'Simulated answer')}>
          {([['ok', tr('Reçu', 'Received')], ['pending', tr('Toujours en attente', 'Still pending')], ['fail', tr('Échec', 'Failed')]] as ['ok' | 'pending' | 'fail', string][]).map(([id, l]) => <Chip key={id} on={sim === id} disabled={checking} onClick={() => setSim(id)}>{l}</Chip>)}
        </div>
      </div>
    </StateCard>
  );
};

/* ---------------------------------------------------------------- C14 */
const isOnDelivery = (o: Order) => o.depositRequired === 0;
export const ConfirmationPage: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { orders, lang } = useStore();
  const tr = useTr();
  const o = orders.find((x) => x.code === code);
  if (!o) return <NotFoundPage navigate={navigate} />;
  const lost = !isOnDelivery(o) && o.paymentStatus === 'deposit_unpaid';
  const checked = o.paymentStatus === 'deposit_paid' || o.paymentStatus === 'paid';
  return (
    <div className="px-4 pt-8 sm:pt-12 pb-8">
      <Card className="max-w-[40rem] mx-auto px-5 sm:px-10 py-10 text-center">
        <span className={cx('w-16 h-16 rounded-full mx-auto flex items-center justify-center', lost ? 'bg-red-50 accent dark:bg-red-950/40' : 'bg-emerald-100 text-[#007A55] dark:bg-emerald-950 dark:text-[#00D492]')}>{lost ? <CircleX className="w-8 h-8" /> : <CircleCheck className="w-8 h-8" />}</span>
        <p className="text-sm font-bold accent mt-5">{o.code}</p>
        <h1 className="font-display text-[1.75rem] sm:text-[1.875rem] leading-tight font-extrabold">{lost ? tr('Acompte à renvoyer', 'Send the deposit again') : tr('Merci ! Commande reçue', 'Thank you! Order received')}</h1>
        <div key={o.paymentStatus} className="animate-jeemko-swap" role="status">
          <div className="mt-3"><Badge tone={lost ? 'late' : checked ? 'ok' : isOnDelivery(o) ? 'neutral' : 'warn'}>{isOnDelivery(o) ? tr('Paiement à la livraison', 'Pay on delivery') : lost ? tr('Acompte introuvable', 'Deposit not found') : checked ? tr('Acompte vérifié', 'Deposit checked') : tr('Acompte à vérifier', 'Deposit to check')}</Badge></div>
          <p className="ink-2 text-sm mt-2.5">{lost ? tr('L’atelier n’a pas retrouvé votre acompte. Relancez le paiement ou écrivez-nous.', 'The workshop could not find your deposit. Pay again or write to us.') : checked ? tr('L’atelier a bien reçu votre acompte.', 'The workshop has received your deposit.') : isOnDelivery(o) ? tr('Vous payez à la livraison. L’atelier valide votre commande.', 'You pay on delivery. The workshop is checking your order.') : tr('Votre acompte est en cours de vérification par l’atelier.', 'The workshop is checking your deposit.')}</p>
        </div>
        <div className="flex justify-center mt-6"><QrCodeSvg value={trackingUrl(o.code)} size={132} /></div>
        <p className="text-xs ink-3 mt-2">{tr('Scannez pour retrouver votre suivi', 'Scan to find your tracking page')}</p>
        <div className="soft border line rounded-xl p-4 mt-6 space-y-2 text-left">
          <Row label="Total">{formatFcfa(o.total)}</Row>
          <Row label={tr('Acompte', 'Deposit')}>{isOnDelivery(o) ? tr('À la livraison', 'On delivery') : formatFcfa(o.depositRequired)}</Row>
          <Row label="Notification">{o.notifyChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'} · {o.customerPhone}</Row>
          <Row label={tr('Date prévue', 'Expected')}>{trData(o.dueDate, lang)}</Row>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3 mt-6">
          {lost && <Btn size="lg" onClick={() => navigate('payment', { commande: o.code })}>{tr('Payer l’acompte', 'Pay the deposit')}</Btn>}
          <Btn size="lg" tone={lost ? 'outline' : 'primary'} onClick={() => navigate('track-detail', { code: o.code })}>{tr('Suivre ma commande', 'Track my order')}</Btn>
          <Btn size="lg" tone="outline" onClick={() => navigate('catalog')}>{tr('Revenir au catalogue', 'Back to catalog')}</Btn>
          <Btn size="lg" tone="outline" icon={FileText} onClick={() => navigate('receipt', { code: o.code })}>{tr('Télécharger le reçu', 'Download the receipt')}</Btn>
        </div>
      </Card>
    </div>
  );
};

/* ---------------------------------------------------------------- C15 */
export const ReceiptPage: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { orders, settings, lang } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  const o = orders.find((x) => x.code === code);
  if (!o) return <NotFoundPage navigate={navigate} />;
  const zone = settings.deliveryZones.find((z) => z.id === o.deliveryZoneId);
  const cap = 'text-xs font-bold uppercase tracking-wide ink-3';
  return (
    <div className="max-w-[52rem] mx-auto px-4 sm:px-6 pt-5 pb-10 print:p-0 print:max-w-none">
      <div className="no-print flex items-center justify-between gap-3 mb-3"><BackBtn /><Btn icon={Printer} onClick={() => window.print()}>{tr('Imprimer / PDF', 'Print / PDF')}</Btn></div>
      <Card className="p-5 sm:p-10 print:border-0">
        <div className="flex flex-col sm:flex-row justify-between gap-5 border-b line pb-6">
          <div><BrandMark subtitle={tr('Fabriquer autrement', 'Craft differently')} /><p className="text-xs ink-3 mt-3 leading-relaxed">{settings.pickupAddress} · +221 {settings.whatsappPhone}<br />{settings.email}</p></div>
          <div className="sm:text-right"><h1 className="font-display text-2xl font-extrabold">{tr('Reçu de commande', 'Order receipt')}</h1><p className="text-sm font-bold accent">{o.code}</p><p className="text-xs ink-3">{trData(o.createdAt, lang)}</p></div>
        </div>
        <div className="grid sm:grid-cols-2 gap-5 py-6">
          <div><p className={cap}>{tr('Client', 'Customer')}</p><p className="text-sm font-bold mt-1">{o.customerName}</p><p className="text-sm ink-2">{formatPhoneSn(o.customerPhone)}<br />{o.customerAddress}</p></div>
          <div><p className={cap}>{tr('Paiement', 'Payment')}</p><p className="text-sm font-bold mt-1">{lang === 'en' && o.paymentMethod === 'cash' ? 'Cash' : paymentMethodLabel(o.paymentMethod)}</p><p className="text-sm ink-2">{tr('Livraison', 'Delivery')} : {zone ? zoneLabel(zone, lang) : o.deliveryZoneLabel}</p></div>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="border-b line text-left"><th className={cx(cap, 'py-2')}>{tr('Article', 'Item')}</th><th className={cx(cap, 'py-2 text-center')}>{tr('Qté', 'Qty')}</th><th className={cx(cap, 'py-2 text-right')}>{tr('Montant', 'Amount')}</th></tr></thead>
          <tbody>{o.items.map((i) => <tr key={i.id} className="border-b line align-top"><td className="py-3 pr-2"><span className="font-bold">{nameOf(i)}</span><span className="block text-xs ink-3">{detailOf(i)}</span></td><td className="py-3 text-center tabular-nums">{i.quantity}</td><td className="py-3 text-right font-bold tabular-nums whitespace-nowrap">{formatFcfa(i.unitPrice * i.quantity)}</td></tr>)}</tbody>
        </table>
        <div className="flex flex-col-reverse sm:flex-row justify-between gap-6 mt-6">
          <div className="flex items-center gap-3"><QrCodeSvg value={trackingUrl(o.code)} size={92} /><p className="text-xs ink-3 max-w-40">{tr('Scannez pour suivre votre commande.', 'Scan to track your order.')}</p></div>
          <div className="sm:w-80 space-y-2">
            <Row label={tr('Sous-total', 'Subtotal')}>{formatFcfa(o.subtotal)}</Row>
            <Row label={tr('Livraison', 'Delivery')}>{feeText(o.deliveryFee, tr)}</Row>
            <Row label="Total" strong className="border-t line pt-2.5 !text-[1.0625rem]">{formatFcfa(o.total)}</Row>
            <PaidRow o={o} />
            <Row label={tr('Solde à la livraison', 'Balance on delivery')} strong>{formatFcfa(o.paymentStatus === 'to_verify' ? o.total - o.depositRequired : o.remainingBalance)}</Row>
          </div>
        </div>
        <p className="text-xs ink-3 mt-8 pt-4 border-t line">{tr('Prototype : aucun paiement réel, Wave et Orange Money sont simulés. Ce reçu n’est pas une facture.', 'Prototype: no real payment, Wave and Orange Money are simulated. This receipt is not an invoice.')}</p>
      </Card>
    </div>
  );
};

export const PaidRow: React.FC<{ o: Order }> = ({ o }) => {
  const tr = useTr();
  if (o.paymentStatus === 'to_verify') return <div className="flex justify-between gap-3 text-sm warn font-semibold"><span>{tr('Acompte envoyé, en vérification', 'Deposit sent, being checked')}</span><span className="tabular-nums whitespace-nowrap font-bold">{formatFcfa(o.depositRequired)}</span></div>;
  if (o.paymentStatus === 'deposit_unpaid') return <Row label={isOnDelivery(o) ? tr('Acompte', 'Deposit') : tr('Acompte à payer', 'Deposit to pay')}>{isOnDelivery(o) ? tr('Paiement à la livraison', 'Pay on delivery') : formatFcfa(o.depositRequired)}</Row>;
  return <Row label={o.paymentStatus === 'refunded' ? tr('Remboursé', 'Refunded') : tr('Déjà payé', 'Already paid')}>{formatFcfa(o.paidAmount)}</Row>;
};
