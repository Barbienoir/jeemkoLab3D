import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Copy, FileText, Gift, Hourglass, LoaderCircle, Printer, ShoppingBag, Trash2 } from 'lucide-react';
import { NUMEROS_PAIEMENT } from '../../config';
import { useStore } from '../../context/StoreContext';
import { DISTRICTS, REGIONS } from '../../data/collection';
import { trData } from '../../i18n/dynamic';
import type { CartItem, Navigate, Order, PaymentMethod } from '../../types/jeemko';
import { buildWhatsappUrl, computeDeposit, formatFcfa, formatPhoneSn, normalizePhone, paymentMethodLabel, trackingUrl } from '../../utils/format';
import { BrandMark } from '../shared/BrandMark';
import { PaymentBadge } from '../shared/PaymentBadges';
import { ProductThumb } from '../shared/ProductThumb';
import { QrCodeSvg } from '../shared/QrCodeSvg';
import { BackBtn, Badge, Btn, Card, copyText, cx, Field, IconBtn, Input, Row, Select, StateCard, Toggle, useTr } from '../shared/ui';
import { useItemDetail, useItemName } from './parts';
import { Qty } from './swatches';
import { DatePicker, fromIso, longDate } from '../shared/DatePicker';
import { lireRemise, messageRemise, telSaisi } from '../../utils/remise';
import { MissingOrder } from './MissingOrder';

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
                <span className="w-24 h-24 rounded-xl overflow-hidden shrink-0"><ProductThumb name={nameOf(it)} imageUrl={it.imageUrl} model3d={it.model3d} aspectClass="aspect-square" /></span>
                <div className="flex-1 min-w-0 flex flex-col">
                  <h2 className="font-display font-bold text-[1.0625rem] leading-snug">{nameOf(it)}</h2>
                  <p className="text-xs ink-3 mt-0.5">{detailOf(it)}</p>
                  <p className="font-bold accent tabular-nums text-sm mt-1">{formatFcfa(it.unitPrice * it.quantity)}{it.quantity > 1 && <span className="ink-3 font-medium text-xs"> ({it.quantity} × {formatFcfa(it.unitPrice)})</span>}</p>
                  <div className="flex items-center justify-between gap-3 mt-auto pt-2.5">
                    <Qty n={it.quantity} onChange={(n) => updateCartQty(it.id, n - it.quantity)} />
                    <IconBtn icon={Trash2} label={tr(`Retirer ${it.productName}`, `Remove ${nameOf(it)}`)} onClick={() => removeFromCart(it.id)} className="!w-11 !h-11 shrink-0 bg-red-50 dark:bg-red-950/40 !text-jeemko-red dark:!text-[#F0756B] hover:bg-red-100" />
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
          <Btn full tone="ghost" className="mt-1.5" icon={ArrowLeft} onClick={() => navigate('catalog')}>{tr('Ajouter un autre objet', 'Add another object')}</Btn>
        </Card>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- C12 */
export const DeliveryPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { cart, deliveryDraft: d, updateDeliveryDraft: set, settings, accounts, currentAccountId, lang, orders, adminSession, findProduct } = useStore();
  const tr = useTr();
  const { zone, subtotal, total } = useTotals(cart);
  const [err, setErr] = useState<Record<string, string>>({});
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [filling, setFilling] = useState('');
  const stop = useRef<() => void>(() => undefined);
  /** Écrit les informations connues dans les champs encore vides, lettre par lettre. */
  const fill = (known: { name?: string; phone?: string; address?: string; landmark?: string }, now = d) => {
    stop.current();
    const todo = (['phone', 'name', 'address', 'landmark'] as const).filter((k) => known[k] && !now[k].trim());
    const quick = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let timer = 0;
    stop.current = () => { window.clearTimeout(timer); setFilling(''); };
    const run = (n: number, at: number) => {
      const k = todo[n];
      if (!k) return setFilling('');
      const v = known[k]!;
      const end = quick || k === 'address' ? v.length : at;
      setFilling(k);
      set({ [k]: v.slice(0, end) });
      timer = window.setTimeout(() => (end < v.length ? run(n, end + 1) : run(n + 1, 1)), end < v.length ? 38 : quick ? 0 : 160);
    };
    if (todo.length) run(0, 1);
  };
  /** Dernière commande passée sur cet appareil. Les commandes lues par l’atelier ne servent jamais ici. */
  const lastInfo = (phone?: string) => {
    const a = accounts.find((x) => (phone ? normalizePhone(x.phone) === phone : x.id === currentAccountId));
    const o = adminSession ? undefined : orders.find((x) => !phone || normalizePhone(x.customerPhone) === phone);
    const [place, ...rest] = (o && o.deliveryZoneId === zone.id ? o.customerAddress : '').split(', ');
    const ok = [...DISTRICTS, ...REGIONS].includes(place);
    if (!a && !o) return undefined;
    return { name: a?.name || o?.customerName, phone: telSaisi(a?.phone || o?.customerPhone || ''), address: ok ? place : '', landmark: ok ? rest.join(', ') : a?.address };
  };
  useEffect(() => {
    const k = lastInfo();
    if (k && !d.phone.trim()) fill(k);
    return () => stop.current();
    // Remplissage à l’ouverture seulement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const type = (patch: Partial<typeof d>) => { stop.current(); set(patch); };
  const digits = normalizePhone(d.phone).length;
  const lead = Math.max(48, ...cart.map((it) => findProduct(it.productId)?.leadTimeHours || 48));
  const soonest = new Date(Date.now() + (Math.ceil(lead / 24) + 1) * 86_400_000);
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
            <Field label={tr('Nom complet *', 'Full name *')} error={err.name}><Input autoComplete="name" value={d.name} onChange={(e) => { type({ name: e.target.value }); setErr((x) => ({ ...x, name: '' })); }} placeholder="Awa Diop" /></Field>
            <div>
              <Field label={tr('Téléphone (+221) *', 'Phone (+221) *')} error={err.phone}><Input type="tel" inputMode="tel" autoComplete="tel-national" value={d.phone} onChange={(e) => { const phone = telSaisi(e.target.value); type({ phone }); setErr((x) => ({ ...x, phone: '' })); const k = phone.length === 12 && d.phone !== phone ? lastInfo(normalizePhone(phone)) : undefined; if (k) fill(k, { ...d, phone }); }} placeholder="77 000 11 22" className={cx('tabular-nums tracking-wide', filling === 'phone' && '!border-jeemko-yellow')} /></Field>
              <div className="flex items-center gap-1 mt-2" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <span key={i} className={cx('h-1 flex-1 rounded-full transition-colors duration-200', i < digits ? (digits === 9 ? 'bg-jeemko-green' : 'bg-jeemko-yellow') : 'bg-slate-200 dark:bg-slate-700')} />)}{digits === 9 && <CircleCheck className="w-4 h-4 ok ml-1 animate-jeemko-pop" />}</div>
            </div>
            {!pickup && <Field label={places === REGIONS ? tr('Région *', 'Region *') : tr('Quartier *', 'District *')} error={err.address}><Select value={d.address} onChange={(e) => { type({ address: e.target.value }); setErr((x) => ({ ...x, address: '' })); }}><option value="">{tr('Choisir…', 'Choose…')}</option>{places.map((x) => <option key={x} value={x}>{x}</option>)}</Select></Field>}
            {!pickup && <Field label={tr('Point de repère (pour le livreur)', 'Landmark (for the courier)')}><Input value={d.landmark} onChange={(e) => type({ landmark: e.target.value })} placeholder={tr('Ex. près de la pharmacie', 'E.g. near the pharmacy')} /></Field>}
            {pickup && <p className="sm:col-span-2 text-sm ink-2">{tr('Retrait à l’atelier', 'Pickup at the workshop')} : <strong>{settings.pickupAddress}</strong></p>}
            <div className="sm:col-span-2">
              <p className="text-xs font-bold ink-2 mb-1.5">{tr('Recevoir le lien de suivi par', 'Get the tracking link by')}</p>
              <div className="flex gap-2.5">{(['whatsapp', 'sms'] as const).map((c) => <button key={c} type="button" aria-pressed={d.channel === c} onClick={() => set({ channel: c })} className={cx('flex-1 min-h-11 rounded-xl border text-sm font-bold', d.channel === c ? 'bg-jeemko-navy border-jeemko-navy text-white dark:bg-jeemko-yellow dark:border-jeemko-yellow dark:text-jeemko-navy' : 'line-strong')}>{c === 'whatsapp' ? 'WhatsApp' : 'SMS'}</button>)}</div>
            </div>
            <div className="sm:col-span-2 border-t line pt-4"><p className="text-xs font-bold ink-2 mb-1.5">{pickup ? tr('Date de retrait souhaitée', 'Preferred pickup date') : tr('Date de livraison souhaitée', 'Preferred delivery date')}</p><DatePicker value={d.wishDate && fromIso(d.wishDate) >= new Date(soonest.getFullYear(), soonest.getMonth(), soonest.getDate()) ? d.wishDate : ''} min={soonest} onChange={(wishDate) => set({ wishDate })} /></div>
            <div className="sm:col-span-2 flex items-center gap-3 border-t line pt-4"><Gift className="w-5 h-5 accent" /><div className="flex-1"><p className="text-sm font-bold">{tr('C’est un cadeau', 'It’s a gift')}</p><p className="text-xs ink-3">{tr('Le prix n’est pas écrit sur le colis.', 'The price is not shown on the parcel.')}</p></div><Toggle on={d.gift} onChange={(gift) => { set({ gift }); if (gift) window.setTimeout(() => noteRef.current?.focus(), 60); }} label={tr('C’est un cadeau', 'It’s a gift')} /></div>
            {d.gift && <div className="sm:col-span-2 animate-jeemko-swap"><label htmlFor="mot" className="flex justify-between gap-3 text-xs font-bold ink-2 mb-1.5"><span>{tr('Votre petit mot, glissé dans le colis', 'Your note, placed in the parcel')}</span><span className="tabular-nums font-medium">{d.giftNote.length} / 300</span></label><textarea ref={noteRef} id="mot" rows={4} maxLength={300} value={d.giftNote} onChange={(e) => set({ giftNote: e.target.value })} placeholder={tr('Ex. Joyeux anniversaire ! Avec toute mon affection.', 'E.g. Happy birthday! With all my love.')} className="w-full rounded-xl border line-strong bg-[#FFFBEB] dark:bg-slate-800 px-4 py-3 text-[1rem] leading-relaxed resize-y focus:outline-2 focus:outline-jeemko-yellow" /></div>}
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
  const { cart, orders, settings, deliveryDraft: d, createOrder } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const t = useTotals(cart);
  const order = orderCode ? orders.find((o) => o.code === orderCode) : undefined;
  const methods = settings.paymentMethods;
  const [method, setMethod] = useState<PaymentMethod>(methods.wave ? 'wave' : 'orange_money');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (orderCode && !order) return <MissingOrder code={orderCode} navigate={navigate} />;
  if (!order && !cart.length && !busy) return <CartPage navigate={navigate} />;
  if (order && (order.paymentStatus !== 'deposit_unpaid' || order.depositRequired === 0)) {
    return <StateCard icon={CircleCheck} tone="ok" title={order.depositRequired === 0 ? tr('Paiement à la livraison', 'Pay on delivery') : tr('Acompte déjà envoyé', 'Deposit already sent')} text={tr('Suivez l’avancement de votre commande.', 'Follow your order’s progress.')}><Btn full size="lg" onClick={() => navigate('track-detail', { code: order.code })}>{tr('Suivre ma commande', 'Track my order')}</Btn></StateCard>;
  }
  const items = order ? order.items : cart;
  const sum = order ? { subtotal: order.subtotal, fee: order.deliveryFee, total: order.total, deposit: order.depositRequired || computeDeposit(order.total, settings.depositPercent) } : { subtotal: t.subtotal, fee: t.zone.fee, total: t.total, deposit: t.deposit };
  const back = () => (order ? navigate('track-detail', { code: order.code }) : navigate('delivery'));
  const steps: [string, (() => void) | null][] = order
    ? [order.sourceQuoteCode ? [tr('Devis', 'Quote'), () => navigate('quote-detail', { code: order.sourceQuoteCode! })] : [tr('Panier', 'Cart'), null], [tr('Livraison', 'Delivery'), null], [`3. ${tr('Paiement', 'Payment')}`, null]]
    : [[tr('Panier', 'Cart'), () => navigate('cart')], [tr('Livraison', 'Delivery'), () => navigate('delivery')], [`3. ${tr('Paiement', 'Payment')}`, null]];
  // La commande part à l’atelier avant tout envoi d’argent : l’acompte a toujours un code auquel se rattacher.
  const pay = async () => {
    if (busy) return;
    if (order) return navigate('payment-state', { state: 'attente', m: method, commande: order.code });
    if (d.name.trim().length < 2 || normalizePhone(d.phone).length !== 9 || (t.zone.fee > 0 && !d.address)) return navigate('delivery');
    setBusy(true);
    setErr('');
    try {
      const o = await createOrder({
        items: cart, customerName: d.name, customerPhone: d.phone,
        customerAddress: t.zone.fee === 0 ? settings.pickupAddress : [d.address, d.landmark].filter(Boolean).join(', '),
        deliveryZoneId: t.zone.id, notifyChannel: d.channel, paymentMethod: method, gift: d.gift,
        note: messageRemise(d.wishDate, d.gift ? d.giftNote : ''),
      });
      navigate('payment-state', { state: 'attente', m: method, commande: o.code });
    } catch (e) {
      setBusy(false);
      setErr(/trop_de_commandes/.test(String(e))
        ? tr('Trop de commandes en peu de temps. Réessayez dans une heure ou écrivez à l’atelier.', 'Too many orders in a short time. Try again in an hour or write to the workshop.')
        : /commande_invalide/.test(String(e))
          ? tr('L’atelier n’a pas pu enregistrer cette commande. Vérifiez vos informations de livraison.', 'The workshop could not save this order. Check your delivery details.')
          : tr('Commande non envoyée. Vérifiez votre connexion, puis réessayez : elle ne sera pas comptée deux fois.', 'Order not sent. Check your connection, then try again: it will not be counted twice.'));
    }
  };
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
      <Btn full size="lg" className="!min-h-13" disabled={!opts.length} busy={busy} onClick={() => void pay()}>{busy ? tr('Envoi de la commande…', 'Sending the order…') : order ? tr('Payer l’acompte', 'Pay the deposit') : tr('Commander et payer l’acompte', 'Order and pay the deposit')}{!busy && order && ` · ${formatFcfa(sum.deposit)}`}</Btn>
      {err && <p role="alert" className="text-sm font-bold accent text-center mt-3">{err}</p>}
      <p className="text-center text-xs ink-3 mt-3">{tr('Rien n’est débité automatiquement : vous envoyez l’acompte vous-même à l’étape suivante.', 'Nothing is charged automatically: you send the deposit yourself in the next step.')}</p>
    </div>
  );
};

/* ---------------------------------------------------------------- E04, E05, E06 */
export const PaymentStatePage: React.FC<{ params: Record<string, string>; navigate: Navigate }> = ({ params, navigate }) => {
  const { orders, payOrderDeposit, settings, pushToast } = useStore();
  const tr = useTr();
  const order = orders.find((o) => o.code === params.commande);
  const method: PaymentMethod = params.m === 'orange_money' ? 'orange_money' : 'wave';
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!order) return params.commande ? <MissingOrder code={params.commande} navigate={navigate} /> : <CartPage navigate={navigate} />;
  if (!busy && (order.paymentStatus !== 'deposit_unpaid' || order.depositRequired === 0)) return <ConfirmationPage code={order.code} navigate={navigate} />;
  const extra = { commande: order.code };
  const brand = paymentMethodLabel(method);
  const amount = formatFcfa(order.depositRequired);
  const tell = async (m: PaymentMethod) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await payOrderDeposit(order.code, m);
      navigate('confirmation', { code: order.code });
    } catch {
      setBusy(false);
      setFailed(true);
    }
  };
  const alert = failed && <p role="alert" className="text-sm font-bold accent">{tr('L’atelier n’a pas reçu votre réponse. Vérifiez votre connexion et touchez à nouveau le bouton. Ne payez pas une seconde fois.', 'The workshop did not get your answer. Check your connection and tap the button again. Do not pay twice.')}</p>;

  if (params.state === 'echec') {
    return (
      <StateCard icon={CircleX} tone="error" title={tr('Le paiement n’a pas abouti', 'The payment did not go through')} text={tr(`Votre commande ${order.code} est gardée. Réessayez, ou choisissez une autre solution.`, `Your order ${order.code} is kept. Try again, or pick another option.`)}>
        {alert}
        <Btn full size="lg" disabled={busy} onClick={() => navigate('payment-state', { state: 'attente', m: method, ...extra })}>{tr('Réessayer', 'Try again')}</Btn>
        {settings.paymentMethods.balanceOnDelivery && <Btn full size="lg" tone="outline" busy={busy} onClick={() => void tell('cash')}>{tr('Payer à la livraison', 'Pay on delivery')}</Btn>}
        <Btn full size="lg" tone="outline" href={buildWhatsappUrl(settings.whatsappPhone, tr(`Bonjour Jeemko Lab, le paiement de l’acompte de ma commande ${order.code} n’a pas abouti.`, `Hello Jeemko Lab, the deposit payment for my order ${order.code} did not go through.`))}>{tr('Écrire à l’atelier', 'Write to the workshop')}</Btn>
      </StateCard>
    );
  }
  const number = NUMEROS_PAIEMENT[method];
  return (
    <StateCard
      icon={busy ? LoaderCircle : Hourglass} tone="warn" spin={busy} live={busy ? 'busy' : 'wait'}
      title={busy ? tr('Envoi à l’atelier', 'Telling the workshop') : tr('Envoyez votre acompte', 'Send your deposit')}
      text={number
        ? tr(`Envoyez ${amount} par ${brand} à ce numéro, puis touchez « J’ai envoyé l’acompte ».`, `Send ${amount} by ${brand} to this number, then tap “I sent the deposit”.`)
        : tr(`Votre commande est enregistrée. Demandez le numéro ${brand} à l’atelier sur WhatsApp, envoyez ${amount}, puis touchez « J’ai envoyé l’acompte ».`, `Your order is saved. Ask the workshop for the ${brand} number on WhatsApp, send ${amount}, then tap “I sent the deposit”.`)}
    >
      <div className="soft border line rounded-xl p-4 text-left space-y-2">
        <div className="flex items-center gap-3"><PaymentBadge method={method} /><div className="flex-1 min-w-0"><p className="text-xs ink-3">{brand}</p><p className="font-display text-xl font-extrabold tabular-nums">{number || amount}</p></div>{number && <IconBtn icon={Copy} label={tr('Copier le numéro', 'Copy the number')} onClick={async () => { if (await copyText(number.replace(/\s/g, ''))) pushToast('Numéro copié'); }} />}</div>
        {number && <Row label={tr('Montant', 'Amount')} strong>{amount}</Row>}
        <Row label={tr('Commande', 'Order')}>{order.code}</Row>
      </div>
      {alert}
      {!number && <Btn full size="lg" tone="whatsapp" href={buildWhatsappUrl(settings.whatsappPhone, tr(`Bonjour Jeemko Lab, je veux payer l’acompte de ${amount} de ma commande ${order.code} par ${brand}. À quel numéro ?`, `Hello Jeemko Lab, I want to pay the ${amount} deposit for my order ${order.code} by ${brand}. Which number?`))}>{tr('Demander le numéro', 'Ask for the number')}</Btn>}
      <Btn full size="lg" busy={busy} onClick={() => void tell(method)}>{tr('J’ai envoyé l’acompte', 'I sent the deposit')}</Btn>
      <Btn full size="lg" tone="outline" disabled={busy} onClick={() => navigate('payment', extra)}>{tr('Changer de moyen', 'Change method')}</Btn>
      <Btn full tone="ghost" disabled={busy} onClick={() => navigate('payment-state', { state: 'echec', m: method, ...extra })}>{tr('Le paiement ne marche pas', 'The payment does not work')}</Btn>
      <p className="text-xs ink-3">{tr('L’atelier vérifie chaque acompte à la main avant de lancer la fabrication.', 'The workshop checks every deposit by hand before starting production.')}</p>
    </StateCard>
  );
};

/* ---------------------------------------------------------------- C14 */
const isOnDelivery = (o: Order) => o.depositRequired === 0;
/** L’acompte avance sous les yeux du client. « Validé » n’apparaît que lorsque l’atelier l’a vérifié. */
const DepositTrack: React.FC<{ done: boolean }> = ({ done }) => {
  const tr = useTr();
  const steps: [string, 'ok' | 'now' | 'next'][] = [[tr('Acompte envoyé', 'Deposit sent'), 'ok'], [done ? tr('Vérifié', 'Checked') : tr('Vérification', 'Checking'), done ? 'ok' : 'now'], [tr('Paiement validé', 'Payment approved'), done ? 'ok' : 'next']];
  return (
    <ol className="grid grid-cols-3 mt-6">
      {steps.map(([l, st], i) => (
        <li key={i} className="relative flex flex-col items-center gap-2">
          {i > 0 && <span aria-hidden="true" className="absolute top-5 right-1/2 w-full h-1 -translate-y-1/2 bg-slate-200 dark:bg-slate-700 overflow-hidden"><span className={cx('block h-full', st === 'ok' ? 'w-full bg-jeemko-green jeemko-fill' : st === 'now' ? 'w-full bg-jeemko-yellow jeemko-flow' : 'w-0')} /></span>}
          <span className={cx('relative z-10 w-10 h-10 rounded-full flex items-center justify-center', st === 'ok' ? 'bg-jeemko-green text-white animate-jeemko-pop' : st === 'now' ? 'bg-jeemko-yellow text-jeemko-navy' : 'bg-slate-200 dark:bg-slate-700 ink-3')}>{st === 'ok' ? <Check className="w-5 h-5" strokeWidth={3} /> : st === 'now' ? <LoaderCircle className="w-5 h-5 animate-spin" /> : <CircleCheck className="w-5 h-5" />}</span>
          <span className={cx('text-xs leading-tight px-1', st === 'next' ? 'ink-3 font-medium' : 'font-bold')}>{l}</span>
        </li>
      ))}
    </ol>
  );
};
export const ConfirmationPage: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { orders, lang } = useStore();
  const tr = useTr();
  const o = orders.find((x) => x.code === code);
  if (!o) return <MissingOrder code={code} navigate={navigate} />;
  const lost = !isOnDelivery(o) && !!o.depositNotFound;
  const due = !isOnDelivery(o) && !lost && o.paymentStatus === 'deposit_unpaid';
  const checked = o.paymentStatus === 'deposit_paid' || o.paymentStatus === 'paid';
  const wish = lireRemise(o);
  return (
    <div className="px-4 pt-8 sm:pt-12 pb-8">
      <Card className="max-w-[40rem] mx-auto px-5 sm:px-10 py-10 text-center">
        <span className={cx('w-16 h-16 rounded-full mx-auto flex items-center justify-center', lost ? 'bg-red-50 accent dark:bg-red-950/40' : 'bg-emerald-100 text-[#007A55] dark:bg-emerald-950 dark:text-[#00D492]')}>{lost ? <CircleX className="w-8 h-8" /> : <CircleCheck className="w-8 h-8" />}</span>
        <p className="text-sm font-bold accent mt-5">{o.code}</p>
        <h1 className="font-display text-[1.75rem] sm:text-[1.875rem] leading-tight font-extrabold">{lost ? tr('Acompte à renvoyer', 'Send the deposit again') : checked && !isOnDelivery(o) ? tr('Paiement validé', 'Payment approved') : tr('Merci ! Commande reçue', 'Thank you! Order received')}</h1>
        {!isOnDelivery(o) && !lost && !due && <DepositTrack done={checked} />}
        <div key={o.paymentStatus} className="animate-jeemko-swap" role="status">
          <div className="mt-3"><Badge tone={lost ? 'late' : checked ? 'ok' : isOnDelivery(o) ? 'neutral' : 'warn'}>{isOnDelivery(o) ? tr('Paiement à la livraison', 'Pay on delivery') : lost ? tr('Acompte introuvable', 'Deposit not found') : checked ? tr('Acompte vérifié', 'Deposit checked') : due ? tr('Acompte à envoyer', 'Deposit to send') : tr('Acompte à vérifier', 'Deposit to check')}</Badge></div>
          <p className="ink-2 text-sm mt-2.5">{lost ? tr('L’atelier n’a pas retrouvé votre acompte. Relancez le paiement ou écrivez-nous.', 'The workshop could not find your deposit. Pay again or write to us.') : checked ? tr('L’atelier a bien reçu votre acompte.', 'The workshop has received your deposit.') : isOnDelivery(o) ? tr('Vous payez à la livraison. L’atelier valide votre commande.', 'You pay on delivery. The workshop is checking your order.') : due ? tr('Envoyez votre acompte pour lancer la fabrication.', 'Send your deposit to start production.') : tr('Votre acompte est en cours de vérification par l’atelier.', 'The workshop is checking your deposit.')}</p>
        </div>
        <div className="flex justify-center mt-6"><QrCodeSvg value={trackingUrl(o)} size={132} /></div>
        <p className="text-xs ink-3 mt-2">{tr('Scannez pour retrouver votre suivi', 'Scan to find your tracking page')}</p>
        <div className="soft border line rounded-xl p-4 mt-6 space-y-2 text-left">
          <Row label="Total">{formatFcfa(o.total)}</Row>
          <Row label={tr('Acompte', 'Deposit')}>{isOnDelivery(o) ? tr('À la livraison', 'On delivery') : formatFcfa(o.depositRequired)}</Row>
          <Row label="Notification">{o.notifyChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'} · {o.customerPhone}</Row>
          <Row label={tr('Date prévue', 'Expected')}>{trData(o.dueDate, lang)}</Row>
          {wish.date && <Row label={tr('Date souhaitée', 'Requested date')}>{longDate(wish.date, lang)}</Row>}
          {wish.mot && <p className="border-t line pt-2 text-sm break-words"><span className="ink-3">{tr('Petit mot', 'Note')} : </span>« {wish.mot} »</p>}
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3 mt-6">
          {(lost || due) && <Btn size="lg" onClick={() => navigate('payment', { commande: o.code })}>{tr('Payer l’acompte', 'Pay the deposit')}</Btn>}
          <Btn size="lg" tone={lost || due ? 'outline' : 'primary'} onClick={() => navigate('track-detail', { code: o.code })}>{tr('Suivre ma commande', 'Track my order')}</Btn>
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
  if (!o) return <MissingOrder code={code} navigate={navigate} />;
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
          <div className="flex items-center gap-3"><QrCodeSvg value={trackingUrl(o)} size={92} /><p className="text-xs ink-3 max-w-40">{tr('Scannez pour suivre votre commande.', 'Scan to track your order.')}</p></div>
          <div className="sm:w-80 space-y-2">
            <Row label={tr('Sous-total', 'Subtotal')}>{formatFcfa(o.subtotal)}</Row>
            <Row label={tr('Livraison', 'Delivery')}>{feeText(o.deliveryFee, tr)}</Row>
            <Row label="Total" strong className="border-t line pt-2.5 !text-[1.0625rem]">{formatFcfa(o.total)}</Row>
            <PaidRow o={o} />
            <Row label={tr('Solde à la livraison', 'Balance on delivery')} strong>{formatFcfa(o.paymentStatus === 'to_verify' ? o.total - o.depositRequired : o.remainingBalance)}</Row>
          </div>
        </div>
        <p className="text-xs ink-3 mt-8 pt-4 border-t line">{tr('L’atelier vérifie chaque paiement à la main. Ce reçu n’est pas une facture.', 'The workshop checks every payment by hand. This receipt is not an invoice.')}</p>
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
