import React, { useState } from 'react';
import { Check, CircleCheck, CircleX, Clock, FileText, ListChecks, MapPin, MessageCircle, Package, RotateCcw, SearchX, Send, Star, Truck, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trData } from '../../i18n/dynamic';
import type { Navigate, Order, QuoteRequest } from '../../types/jeemko';
import { buildWhatsappUrl, computeDeposit, deliveryStatusLabel, formatFcfa, normalizePhone, orderStatusLabel, paymentMethodLabel, paymentStatusLabel, productionStatusLabel, quoteStatusLabel, trackingUrl } from '../../utils/format';
import { QrCodeSvg } from '../shared/QrCodeSvg';
import { BackBtn, Badge, Btn, Card, cx, Dialog, Field, Info, Input, Row, Section, StateCard, Textarea, useTr } from '../shared/ui';
import { Eyebrow, hasIdea, ItemLine, toCartItem, useItemDetail, useItemName } from './parts';
import { PaidRow, Radio, zoneLabel } from './CheckoutPages';
import { MissingOrder } from './MissingOrder';
import { NotFoundPage } from './InfoPages';

type StepKey = keyof Order['timelineDates'];
export const orderStep = (o: Order) =>
  o.deliveryStatus === 'delivered' ? 5 : o.productionStatus === 'ready' ? 4 : o.productionStatus === 'quality_check' ? 3 : o.productionStatus === 'printing' ? 2 : o.productionStatus === 'to_launch' ? 1 : 0;

export function useSteps(): [StepKey, string][] {
  const tr = useTr();
  return [
    ['received', tr('Commande reçue', 'Order received')],
    ['validated', tr('Acompte & validation', 'Deposit & approval')],
    ['printing', tr('En fabrication', 'Being made')],
    ['quality_check', tr('Contrôle qualité', 'Quality check')],
    ['ready', tr('Prête à remettre', 'Ready to hand over')],
    ['delivered', tr('Livrée', 'Delivered')],
  ];
}

export function useOrderTitle() {
  const { lang } = useStore();
  const tr = useTr();
  return (o: Order) =>
    o.orderStatus === 'cancelled' ? orderStatusLabel('cancelled', lang)
      : o.deliveryStatus === 'delivered' ? tr('Livrée', 'Delivered')
        : o.productionStatus === 'ready' ? (o.deliveryStatus === 'in_delivery' ? tr('En livraison', 'Out for delivery') : tr('Prête à remettre', 'Ready to hand over'))
          : productionStatusLabel(o.productionStatus, lang);
}
const payText = (o: Order, lang: 'fr' | 'en') => (o.depositRequired === 0 && o.paymentStatus === 'deposit_unpaid' ? (lang === 'en' ? 'Pay on delivery' : 'Paiement à la livraison') : paymentStatusLabel(o.paymentStatus, lang));

function useReorder(navigate: Navigate) {
  const { findProduct, setPendingCreation, addToCart } = useStore();
  return (o: Order) => {
    const first = o.items[0];
    const p = findProduct(first.productId);
    if (o.items.length === 1 && p && !p.isPack && (p.customizable || first.config.tag || hasIdea(first.config))) {
      setPendingCreation(toCartItem(p, first.config, first.quantity));
      navigate('studio', { resume: '1' });
      return;
    }
    o.items.forEach(({ id: _id, ...i }) => addToCart(i));
    navigate('cart');
  };
}

/* ---------------------------------------------------------------- C16, E09 */
export const TrackSearchPage: React.FC<{ navigate: Navigate; initialCode?: string }> = ({ navigate, initialCode = '' }) => {
  const { quotes, settings, findOrder } = useStore();
  const tr = useTr();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [none, setNone] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const x: Record<string, string> = {};
    if (normalizePhone(phone).length !== 9) x.phone = tr('Le numéro doit avoir 9 chiffres.', 'The number must have 9 digits.');
    if (!code.trim()) x.code = tr('Le code est écrit sur votre reçu.', 'The code is on your receipt.');
    setErr(x);
    if (Object.keys(x).length) return;
    const c = code.trim().toUpperCase().replace(/\s+/g, '').replace(/^(JKL|DEV)-?/, '$1-').replace(/^(?!JKL-|DEV-)/, 'JKL-');
    if (quotes.some((q) => q.code === c && normalizePhone(q.customerPhone) === normalizePhone(phone))) return navigate('quote-detail', { code: c });
    setBusy(true);
    try {
      const r = await findOrder(phone, c);
      if (r === 'trouvee') navigate('track-detail', { code: c });
      else if (r === 'bloquee') setErr({ form: tr('Trop d’essais avec ce numéro. Réessayez dans une heure ou écrivez à l’atelier.', 'Too many tries with this number. Try again in an hour or write to the workshop.') });
      else setNone(true);
    } catch {
      setErr({ form: tr('Connexion impossible. Vérifiez votre réseau, puis réessayez.', 'Cannot connect. Check your network, then try again.') });
    }
    setBusy(false);
  };
  if (none) {
    return (
      <StateCard icon={SearchX} tone="warn" title={tr('Aucune commande trouvée', 'No order found')} text={tr('Vérifiez le code et le numéro donné lors de la commande.', 'Check the code and the number given with the order.')}>
        <Btn full size="lg" onClick={() => setNone(false)}>{tr('Corriger ma recherche', 'Fix my search')}</Btn>
        <Btn full size="lg" tone="outline" href={buildWhatsappUrl(settings.whatsappPhone, tr(`Bonjour, je ne retrouve pas ma commande ${code}.`, `Hello, I cannot find my order ${code}.`))}>{tr('Contacter l’atelier', 'Contact the workshop')}</Btn>
      </StateCard>
    );
  }
  return (
    <div className="max-w-[37rem] mx-auto px-4 pt-9 sm:pt-12 pb-10">
      <div className="text-center">
        <Eyebrow className="accent">{tr('Suivi en direct', 'Live tracking')}</Eyebrow>
        <h1 className="font-display text-[1.875rem] sm:text-[2.25rem] leading-tight font-extrabold">{tr('Suivre ma commande', 'Track my order')}</h1>
        <p className="ink-2 mt-2">{tr('Saisissez votre numéro et le code de la commande. Le code est écrit sur votre reçu.', 'Enter your number and the order code. The code is on your receipt.')}</p>
      </div>
      <Card className="p-5 sm:p-7 mt-6">
        <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
          <Field label={tr('Téléphone (+221)', 'Phone (+221)')} error={err.phone}><Input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="77 000 11 22" /></Field>
          <Field label={tr('Code de la commande ou du devis', 'Order or quote code')} error={err.code}><Input value={code} autoCapitalize="characters" onChange={(e) => setCode(e.target.value)} placeholder="JKL-7K4QX" /></Field>
          {err.form && <p role="alert" className="text-sm font-bold accent">{err.form}</p>}
          <Btn type="submit" full size="lg" busy={busy}>{tr('Voir l’avancement', 'See progress')}</Btn>
        </form>
      </Card>
    </div>
  );
};

const Timeline: React.FC<{ o: Order }> = ({ o }) => {
  const { lang } = useStore();
  const steps = useSteps();
  const at = orderStep(o);
  return (
    <ol>
      {steps.map(([k, l], i) => {
        const done = i < at;
        const now = i === at;
        const date = o.timelineDates[k];
        return (
          <li key={k} className="relative flex gap-3.5 pb-5 last:pb-0" aria-current={now ? 'step' : undefined}>
            {i < steps.length - 1 && <span className={cx('absolute left-[0.875rem] top-7 bottom-0 w-0.5 -translate-x-1/2', done ? 'bg-jeemko-red' : 'bg-slate-200 dark:bg-slate-700')} />}
            <span className={cx('relative w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0', done ? 'bg-jeemko-red text-white' : now ? 'bg-jeemko-yellow text-jeemko-navy ring-4 ring-jeemko-yellow/25' : 'bg-slate-100 dark:bg-slate-800 ink-2')}>{done ? <Check className="w-4 h-4" /> : i + 1}</span>
            <span className="pt-0.5"><span className={cx('block text-sm', done || now ? 'font-bold' : 'font-medium ink-2')}>{l}</span>{date && <span className="block text-xs ink-3">{trData(date, lang)}</span>}</span>
          </li>
        );
      })}
    </ol>
  );
};

/* ---------------------------------------------------------------- C17 à C20 */
export const TrackDetailPage: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { orders, settings, addOrderMessage, submitReview, lang } = useStore();
  const tr = useTr();
  const titleOf = useOrderTitle();
  const nameOf = useItemName();
  const reorder = useReorder(navigate);
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const o = orders.find((x) => x.code === code);
  if (!o) return <MissingOrder code={code} navigate={navigate} />;
  const step = orderStep(o);
  const photo = o.items.find((i) => i.imageUrl)?.imageUrl;
  const first = nameOf(o.items[0]).toLowerCase();
  const cancelled = o.orderStatus === 'cancelled';
  const story: [string, string] | null = cancelled ? null
    : step === 5 ? [tr('Envie du même objet ?', 'Want the same object?'), tr('Reprenez le même modèle. Vous pouvez changer la couleur avant de commander.', 'Start from the same model. You can change the color before ordering.')]
      : step === 4 ? [tr('Votre objet est prêt', 'Your object is ready'), o.deliveryStatus === 'in_delivery' ? tr(`${nameOf(o.items[0])} : votre commande est en route.`, `${nameOf(o.items[0])}: your order is on its way.`) : tr(`${nameOf(o.items[0])} : contrôlé et emballé. Il attend ${o.deliveryFee ? 'son livreur' : 'votre passage à l’atelier'}.`, `${nameOf(o.items[0])}: checked and packed. It is waiting for ${o.deliveryFee ? 'the courier' : 'you at the workshop'}.`)]
        : step >= 2 ? [tr('Votre objet en ce moment', 'Your object right now'), step === 2 ? tr(`En cours d’impression : ${first}. L’atelier met la photo à jour à chaque étape.`, `Printing now: ${first}. The workshop updates the photo at each step.`) : tr(`En contrôle qualité : ${first}.`, `In quality check: ${first}.`)]
          : null;
  const mustPay = !cancelled && o.paymentStatus === 'deposit_unpaid' && o.depositRequired > 0;
  return (
    <div className="max-w-[62rem] mx-auto px-4 sm:px-6 pt-6 pb-8 space-y-5">
      <div className="flex items-center justify-between gap-3"><BackBtn /><Btn tone="outline" size="sm" icon={FileText} onClick={() => navigate('receipt', { code: o.code })}>{tr('Télécharger le reçu', 'Download the receipt')}</Btn></div>
      <Card className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-bold accent">{o.code}</p><h1 className="font-display text-[1.75rem] sm:text-[1.875rem] leading-tight font-extrabold">{titleOf(o)}</h1><p key={`${o.paymentStatus}-${o.deliveryStatus}`} className="text-sm ink-3 animate-jeemko-swap">{payText(o, lang)} · {deliveryStatusLabel(o.deliveryStatus, lang)} · {tr('Prévu le', 'Expected')} {trData(o.dueDate, lang)}</p></div>
        <div className="sm:text-right"><p className="text-xs ink-3">{tr('Solde à la livraison', 'Balance on delivery')}</p><p className="font-display text-2xl font-extrabold tabular-nums">{formatFcfa(o.paymentStatus === 'to_verify' || mustPay ? o.total - o.depositRequired : o.remainingBalance)}</p></div>
      </Card>
      {mustPay && (
        <Card className="p-5 flex flex-wrap items-center justify-between gap-3 !border-jeemko-yellow"><div><p className="font-bold text-sm">{o.depositNotFound ? tr('Acompte introuvable', 'Deposit not found') : tr('Il reste l’acompte à envoyer', 'The deposit is still to be sent')}</p><p className="text-xs ink-3">{o.depositNotFound ? tr('L’atelier n’a pas retrouvé votre acompte. Relancez le paiement ou écrivez-nous.', 'The workshop could not find your deposit. Pay again or write to us.') : tr('La fabrication démarre après sa vérification.', 'Production starts once it is checked.')}</p></div><Btn onClick={() => navigate('payment', { commande: o.code })}>{tr('Payer l’acompte', 'Pay the deposit')} · {formatFcfa(o.depositRequired)}</Btn></Card>
      )}
      {story && (
        <Card className="p-4 flex flex-col sm:flex-row gap-4 sm:gap-5 sm:items-center">
          {photo && <img src={photo} alt="" className="w-full sm:w-52 aspect-[4/3] object-cover rounded-xl" />}
          <div><h2 className="font-display text-[1.1875rem] font-extrabold">{story[0]}</h2><p className="text-sm ink-2 mt-1">{story[1]}</p>{step === 5 && <Btn className="mt-3" onClick={() => reorder(o)}>{tr('Commander à nouveau', 'Order again')}</Btn>}</div>
        </Card>
      )}
      <div className="grid lg:grid-cols-[1.45fr_1fr] gap-5 items-start">
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-[1.125rem] font-extrabold mb-5">{tr('Avancement en atelier', 'Workshop progress')}</h2>
          {cancelled ? <p className="text-sm font-bold accent">{tr('Cette commande est annulée.', 'This order is cancelled.')}</p> : <Timeline o={o} />}
          <div className="border-t line mt-6 pt-5">
            <h3 className="text-sm font-bold mb-3">{tr('Message à l’atelier', 'Message to the workshop')}</h3>
            {o.messages.length > 0 && <ul className="space-y-2 mb-3">{o.messages.map((m) => <li key={m.id} className={cx('rounded-xl px-3.5 py-2.5 text-sm max-w-[85%]', m.sender === 'client' ? 'ml-auto bg-jeemko-navy text-white dark:bg-slate-700' : 'soft border line')}><p>{m.text}</p><p className="text-xs opacity-80 mt-0.5">{m.sender === 'client' ? tr('Vous', 'You') : tr('Atelier', 'Workshop')} · {trData(m.timestamp, lang)}</p></li>)}</ul>}
            <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!msg.trim() || sending) return; setSending(true); if (await addOrderMessage(o.code, 'client', msg.trim())) setMsg(''); setSending(false); }}>
              <Input value={msg} onChange={(e) => setMsg(e.target.value)} aria-label={tr('Message à l’atelier', 'Message to the workshop')} placeholder={tr('Ex. Livraison après 18 h svp…', 'E.g. Delivery after 6 pm please…')} />
              <Btn type="submit" tone="navy" icon={Send} aria-label={tr('Envoyer', 'Send')} disabled={!msg.trim() || sending} />
            </form>
          </div>
        </Card>
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-[1.125rem] font-extrabold mb-4">{tr('Détails', 'Details')}</h2>
            <div className="space-y-2.5">
              {o.items.map((i) => <div key={i.id} className="flex justify-between gap-4 text-sm"><span className="ink-2">{i.quantity} × {nameOf(i)}{i.config.tag ? ` (${tr('étiquette offerte', 'free label')}${i.config.text ? ` «\u00a0${i.config.text}\u00a0»` : ''})` : i.config.text && ` («\u00a0${i.config.text}\u00a0»)`}{hasIdea(i.config) && <span className="block text-xs font-semibold warn">{tr('Idée à confirmer par l’atelier', 'Idea to be confirmed by the workshop')}</span>}</span><span className="font-bold tabular-nums whitespace-nowrap">{formatFcfa(i.unitPrice * i.quantity)}</span></div>)}
              <div className="border-t line pt-2.5 space-y-2"><Row label={tr('Livraison', 'Delivery')}>{o.deliveryFee ? formatFcfa(o.deliveryFee) : tr('Gratuit', 'Free')}</Row><Row label="Total">{formatFcfa(o.total)}</Row><PaidRow o={o} /></div>
            </div>
            <div className="border-t line mt-4 pt-4 flex items-center gap-3.5"><QrCodeSvg value={trackingUrl(o)} size={84} /><div className="text-xs"><p className="ink-3">{tr('Lien de suivi personnel', 'Personal tracking link')}</p><a className="ok font-bold inline-flex items-center gap-1.5 min-h-9" target="_blank" rel="noreferrer" href={buildWhatsappUrl(settings.whatsappPhone, tr(`Bonjour, je vous écris au sujet de ma commande ${o.code}.`, `Hello, I am writing about my order ${o.code}.`))}><MessageCircle className="w-4 h-4" />{tr('WhatsApp atelier', 'Workshop WhatsApp')}</a></div></div>
          </Card>
          {step === 5 && !o.reviewSubmitted && (
            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-[1.125rem] font-extrabold mb-3">{tr('Votre avis', 'Your review')}</h2>
              <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (comment.trim()) void submitReview({ orderCode: o.code, author: o.customerName, role: 'Client vérifié', rating, comment }); }}>
                <div className="flex" role="radiogroup" aria-label={tr('Note', 'Rating')}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}/5`} onClick={() => setRating(n)} className="w-10 h-10 inline-flex items-center justify-center text-jeemko-yellow"><Star className={cx('w-6 h-6', n <= rating && 'fill-current')} /></button>)}</div>
                <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} aria-label={tr('Votre avis', 'Your review')} placeholder={tr('Que pensez-vous de votre objet ?', 'What do you think of your object?')} />
                <Btn type="submit" full tone="navy" disabled={!comment.trim()}>{tr('Envoyer mon avis', 'Send my review')}</Btn>
              </form>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- C21, E13 */
export const QuoteDetailPage: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { quotes, settings, acceptQuote, refuseQuote, accounts, lang } = useStore();
  const tr = useTr();
  const q = quotes.find((x) => x.code === code);
  const known = accounts.find((a) => q && normalizePhone(a.phone) === normalizePhone(q.customerPhone));
  const [zoneId, setZoneId] = useState(settings.deliveryZones[0].id);
  const [address, setAddress] = useState(q?.deliveryAddress || known?.address || '');
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState(false);
  const [refused, setRefused] = useState(false);
  if (!q) return <NotFoundPage navigate={navigate} />;
  if (refused || q.status === 'refused') {
    return (
      <StateCard icon={CircleX} tone="error" title={tr('Devis refusé', 'Quote declined')} text={tr('L’atelier est prévenu. Vous pouvez refaire une demande.', 'The workshop has been told. You can make a new request.')}>
        <Btn full size="lg" onClick={() => navigate('custom')}>{tr('Faire une nouvelle demande', 'Make a new request')}</Btn>
        <Btn full size="lg" tone="outline" onClick={() => navigate('home')}>{tr('Retour à l’accueil', 'Back to home')}</Btn>
      </StateCard>
    );
  }
  const zone = settings.deliveryZones.find((z) => z.id === zoneId) || settings.deliveryZones[0];
  const total = (q.quotedPrice || 0) + zone.fee;
  const accept = async () => {
    if (zone.fee > 0 && address.trim().length < 3) return setErr(tr('Indiquez où livrer votre commande.', 'Tell us where to deliver.'));
    const o = await acceptQuote(q.code, { deliveryZoneId: zone.id, deliveryAddress: zone.fee ? address.trim() : '' });
    if (o) navigate('payment', { commande: o.code });
  };
  return (
    <div className="max-w-[46rem] mx-auto px-4 sm:px-6 pt-6 pb-10">
      <BackBtn />
      <Card className="p-5 sm:p-8 mt-3">
        <div className="flex flex-wrap justify-between gap-4">
          <div><p className="text-sm font-bold accent">{q.code}</p><h1 className="font-display text-[1.625rem] sm:text-[1.75rem] leading-tight font-extrabold">{trData(q.title, lang)}</h1><p className="text-sm ink-3">{quoteStatusLabel(q.status, lang)}</p></div>
          {!!q.quotedPrice && <div className="sm:text-right"><p className="text-xs ink-3">{tr('Prix proposé', 'Proposed price')}</p><p className="font-display text-[1.75rem] leading-tight font-extrabold tabular-nums">{formatFcfa(q.quotedPrice)}</p>{q.quotedLeadTime && <p className="text-xs ink-3">{tr('Délai', 'Lead time')} : {trData(q.quotedLeadTime, lang)}</p>}</div>}
        </div>
        <p className="text-sm ink-2 border-y line py-5 my-5">{trData(q.details, lang)}</p>
        {q.filePreviewDataUrl && <img src={q.filePreviewDataUrl} alt="" className="max-h-56 rounded-xl mb-5" />}
        {q.status === 'quoted' && q.quotedPrice ? (
          <>
            <h2 className="font-display text-[1.1875rem] font-extrabold mb-3">{tr('Accepter ce devis', 'Accept this quote')}</h2>
            <div className="space-y-2.5" role="radiogroup" aria-label={tr('Livraison', 'Delivery')}>
              {settings.deliveryZones.map((z) => <button key={z.id} type="button" role="radio" aria-checked={z.id === zoneId} onClick={() => { setZoneId(z.id); setErr(''); }} className={cx('w-full min-h-12 px-4 rounded-xl border flex items-center gap-3 text-left text-sm font-bold', z.id === zoneId ? 'border-jeemko-navy dark:border-jeemko-yellow soft' : 'line-strong')}><Radio on={z.id === zoneId} /><span className="flex-1">{zoneLabel(z, lang)}</span><span className="whitespace-nowrap">{z.fee ? formatFcfa(z.fee) : tr('Gratuit', 'Free')}</span></button>)}
            </div>
            {zone.fee > 0 && <Field className="mt-4" label={tr('Adresse de livraison', 'Delivery address')} error={err}><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={tr('Ex. Mermoz, près de la pharmacie', 'E.g. Mermoz, near the pharmacy')} /></Field>}
            <div className="soft rounded-xl p-4 my-4 space-y-1.5"><Row label="Total" strong>{formatFcfa(total)}</Row><Row label={`${tr('Acompte', 'Deposit')} (${settings.depositPercent} %)`}>{formatFcfa(computeDeposit(total, settings.depositPercent))}</Row></div>
            <div className="flex flex-col sm:flex-row gap-2.5"><Btn size="lg" className="flex-1 !text-sm" onClick={() => void accept()}>{tr('Accepter et passer à l’acompte', 'Accept and go to deposit')}</Btn><Btn size="lg" tone="outline" className="!text-sm" onClick={() => setAsk(true)}>{tr('Refuser', 'Decline')}</Btn></div>
          </>
        ) : q.orderCode ? (
          <Btn full size="lg" onClick={() => navigate('track-detail', { code: q.orderCode! })}>{tr('Suivre ma commande', 'Track my order')} {q.orderCode}</Btn>
        ) : (
          <p className="text-sm font-semibold flex gap-2.5"><Clock className="w-5 h-5 warn shrink-0" />{tr('L’atelier étudie votre demande et vous envoie un prix sous 24 h. Vous n’avez rien à payer pour l’instant.', 'The workshop is reviewing your request and will send a price within 24 h. Nothing to pay for now.')}</p>
        )}
      </Card>
      <Dialog open={ask} onClose={() => setAsk(false)} icon={CircleX} danger title={tr('Refuser ce devis ?', 'Decline this quote?')} text={tr('L’atelier sera prévenu. Vous pourrez refaire une demande.', 'The workshop will be told. You can make a new request.')}>
        <Btn full tone="danger" onClick={() => { refuseQuote(q.code); setAsk(false); setRefused(true); window.scrollTo(0, 0); }}>{tr('Refuser', 'Decline')}</Btn>
        <Btn full tone="outline" onClick={() => setAsk(false)}>{tr('Revenir au devis', 'Back to the quote')}</Btn>
      </Dialog>
    </div>
  );
};

/* ---------------------------------------------------------------- D05 */
const StepList: React.FC<{ steps: [string, string | undefined][]; at: number }> = ({ steps, at }) => (
  <ol className="space-y-3">
    {steps.map(([l, d], i) => <li key={l} className="flex gap-3"><span className={cx('w-7 h-7 rounded-full flex items-center justify-center shrink-0', i <= at ? 'bg-jeemko-yellow text-jeemko-navy' : 'soft border line ink-3')}>{i <= at ? <Check className="w-4 h-4" /> : <Clock className="w-4 h-4" />}</span><span className="pt-0.5"><span className={cx('block text-sm', i <= at ? 'font-bold' : 'ink-2')}>{l}</span>{d && <span className="block text-xs ink-3">{d}</span>}</span></li>)}
  </ol>
);

export const MyOrderPage: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { orders, settings, lang } = useStore();
  const tr = useTr();
  const steps = useSteps();
  const titleOf = useOrderTitle();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  const reorder = useReorder(navigate);
  const o = orders.find((x) => x.code === code);
  if (!o) return <MissingOrder code={code} navigate={navigate} />;
  return (
    <div className="max-w-[73rem] mx-auto px-4 sm:px-6 pt-6 pb-10">
      <BackBtn onClick={() => navigate('account')} />
      <div className="grid lg:grid-cols-[1.27fr_1fr] gap-5 mt-3 items-start">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex flex-wrap gap-2"><Badge tone={o.deliveryStatus === 'delivered' ? 'ok' : o.orderStatus === 'cancelled' ? 'late' : 'warn'}>{titleOf(o)}</Badge><Badge tone={o.paymentStatus === 'paid' || o.paymentStatus === 'deposit_paid' ? 'ok' : 'warn'}>{payText(o, lang)}</Badge></div>
            <h1 className="font-display text-[1.75rem] font-extrabold mt-3 leading-tight">{o.code}</h1>
            <p className="text-sm ink-2">{tr('Commandée le', 'Ordered')} {trData(o.createdAt.split(',')[0], lang)}, {tr('prévue le', 'expected')} {trData(o.dueDate, lang)}</p>
            <div className="flex flex-wrap gap-2.5 mt-4"><Btn icon={MapPin} onClick={() => navigate('track-detail', { code: o.code })}>{tr('Suivre ma commande', 'Track my order')}</Btn><Btn tone="outline" icon={FileText} onClick={() => navigate('receipt', { code: o.code })}>{tr('Voir le reçu', 'See the receipt')}</Btn></div>
          </Card>
          <Section title={tr('Objets commandés', 'Ordered items')} icon={Package}><div className="space-y-2.5">{o.items.map((i) => <ItemLine key={i.id} photo={i.imageUrl} model={i.model3d} title={`${i.quantity} × ${nameOf(i)}`} sub={detailOf(i)} price={formatFcfa(i.unitPrice * i.quantity)} />)}</div></Section>
          <Section title={tr('Paiement', 'Payment')} icon={Wallet}><div className="grid sm:grid-cols-2 gap-2.5"><Info label="Total">{formatFcfa(o.total)}</Info><Info label={tr('Moyen de paiement', 'Payment method')}>{lang === 'en' && o.paymentMethod === 'cash' ? 'Cash' : paymentMethodLabel(o.paymentMethod)}</Info>{o.paymentStatus === 'to_verify' ? <Info tone="warn" label={tr('Acompte envoyé, en vérification', 'Deposit sent, being checked')}>{formatFcfa(o.depositRequired)}</Info> : <Info label={tr('Déjà payé', 'Already paid')}>{formatFcfa(o.paidAmount)}</Info>}<Info label={tr('Solde à la livraison', 'Balance on delivery')}>{formatFcfa(o.paymentStatus === 'to_verify' ? o.total - o.depositRequired : o.remainingBalance)}</Info></div></Section>
        </div>
        <div className="space-y-5">
          <Section title={tr('Avancement en atelier', 'Workshop progress')} icon={ListChecks}><StepList at={orderStep(o)} steps={steps.map(([k, l]) => [l, o.timelineDates[k] && trData(o.timelineDates[k]!, lang)])} /></Section>
          <Section title={tr('Livraison', 'Delivery')} icon={Truck}><div className="space-y-2.5"><Info label={tr('Adresse', 'Address')}>{o.customerAddress}</Info><Info label="Contact">{o.customerName} · {o.customerPhone}</Info></div></Section>
          <Section title={tr('Besoin d’aide ?', 'Need help?')}><div className="space-y-2.5"><Btn full tone="whatsapp" icon={MessageCircle} href={buildWhatsappUrl(settings.whatsappPhone, tr(`Bonjour, je vous écris au sujet de ma commande ${o.code}.`, `Hello, I am writing about my order ${o.code}.`))}>{tr('Écrire à l’atelier', 'Write to the workshop')}</Btn><Btn full tone="outline" icon={RotateCcw} onClick={() => reorder(o)}>{tr('Commander à nouveau', 'Order again')}</Btn></div></Section>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- D07 */
const quoteStep = (q: QuoteRequest) => (q.status === 'converted' ? 4 : q.status === 'accepted' ? 3 : q.status === 'quoted' ? 2 : q.status === 'studying' ? 1 : 0);
export const MyQuotePage: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { quotes, settings, lang } = useStore();
  const tr = useTr();
  const q = quotes.find((x) => x.code === code);
  if (!q) return <NotFoundPage navigate={navigate} />;
  const price = q.quotedPrice;
  return (
    <div className="max-w-[73rem] mx-auto px-4 sm:px-6 pt-6 pb-10">
      <BackBtn onClick={() => navigate('account')} />
      <div className="grid lg:grid-cols-[1.27fr_1fr] gap-5 mt-3 items-start">
        <div className="space-y-5">
          <Card className="p-5">
            <Badge tone={q.status === 'refused' ? 'late' : q.status === 'converted' ? 'ok' : 'warn'}>{q.status === 'quoted' ? tr('Devis prêt', 'Quote ready') : quoteStatusLabel(q.status, lang)}</Badge>
            <h1 className="font-display text-[1.625rem] font-extrabold mt-3 leading-tight">{trData(q.title, lang)}</h1>
            <p className="text-sm ink-2">{q.code} · {trData(q.createdAt, lang)}</p>
            {!!price && <p className="font-display text-2xl font-extrabold tabular-nums mt-2">{formatFcfa(price)}</p>}
            <div className="flex flex-wrap gap-2.5 mt-4">{q.status === 'quoted' && <Btn icon={CircleCheck} onClick={() => navigate('quote-detail', { code: q.code })}>{tr('Répondre au devis', 'Answer the quote')}</Btn>}{q.orderCode && <Btn onClick={() => navigate('my-order', { code: q.orderCode! })}>{tr('Voir ma commande', 'See my order')}</Btn>}<Btn tone="outline" icon={MessageCircle} href={buildWhatsappUrl(settings.whatsappPhone, tr(`Bonjour, j’ai une question sur le devis ${q.code}.`, `Hello, I have a question about quote ${q.code}.`))}>{tr('Poser une question', 'Ask a question')}</Btn></div>
          </Card>
          <Section title={tr('Ma demande', 'My request')} icon={FileText}>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <Info label={tr('Objet', 'Object')}>{trData(q.title, lang)}</Info><Info label={tr('Quantité', 'Quantity')}>{q.quantity}</Info>
              {!!price && <Info label={tr('Prix par pièce', 'Price per piece')}>{formatFcfa(price / q.quantity)}</Info>}
              {!!price && <Info label={tr('Acompte', 'Deposit')}>{formatFcfa(computeDeposit(price, settings.depositPercent))}</Info>}
              <Info label={tr('Matière', 'Material')}>PLA+</Info>
              <Info label={tr('Délai annoncé', 'Lead time')}>{q.quotedLeadTime ? trData(q.quotedLeadTime, lang) : tr('À confirmer', 'To be confirmed')}</Info>
            </div>
            <p className="text-sm ink-2 mt-3.5">{trData(q.details, lang)}</p>
          </Section>
        </div>
        <Section title={tr('Où en est ma demande', 'Where my request stands')} icon={ListChecks}><StepList at={quoteStep(q)} steps={tr(['Demande envoyée', 'Étudiée par l’atelier', 'Devis prêt', 'Votre accord', 'Fabrication'], ['Request sent', 'Reviewed by the workshop', 'Quote ready', 'Your approval', 'Production']).map((l, i) => [l, i === 0 ? trData(q.createdAt, lang) : undefined])} /></Section>
      </div>
    </div>
  );
};
