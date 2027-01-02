import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Archive, ArrowDownNarrowWide, ArrowLeft, ArrowRight, Box, Check, CircleCheck, CircleX, Columns3, ExternalLink, Lightbulb, List, MessageCircle, Printer, SearchX, Send, SlidersHorizontal, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trData } from '../../i18n/dynamic';
import type { CartItem, NavigateAdmin, Order, ProductionStatus } from '../../types/jeemko';
import { buildWhatsappUrl, deliveryStatusLabel, formatFcfa, normalizePhone, paymentMethodLabel, paymentStatusLabel, productionStatusLabel, trackingUrl } from '../../utils/format';
import { hasIdea, useItemDetail, useItemName, shortColor } from '../client/parts';
import { lireRemise } from '../../utils/remise';
import { longDate } from '../shared/DatePicker';
import { TaggedPhoto } from '../shared/TagLabel';
import { Badge, Btn, Card, Chip, cx, Dialog, Input, OptionList, Pager, Row, StateCard, Textarea, usePage, useTr } from '../shared/ui';
import { byDue, chipRow, DataTable, fold, isLate, isOpen, isReady, itemsText, parseDay, SearchBox, today, useNext, waitsDeposit, Wrap } from './lib';

const Viewer3D = lazy(() => import('../studio/Viewer3D').then((m) => ({ default: m.Viewer3D })));
const stage = (o: Order) => (o.deliveryStatus === 'delivered' ? 5 : ['to_validate', 'to_launch', 'printing', 'quality_check', 'ready'].indexOf(o.productionStatus));

/* ---------------------------------------------------------------- Fenêtre « Vérifier l’acompte » */
type Found = 'deposit_paid' | 'paid' | 'deposit_unpaid';
export const DepositDialog: React.FC<{ o: Order | null; onClose: () => void }> = ({ o, onClose }) => {
  const { verifyDeposit, advanceOrderWorkflow, lang } = useStore();
  const tr = useTr();
  const next = useNext();
  const [busy, setBusy] = useState<Found | null>(null);
  const [done, setDone] = useState<Found | null>(null);
  const timer = useRef(0);
  const code = o?.code;
  useEffect(() => { setBusy(null); setDone(null); return () => window.clearTimeout(timer.current); }, [code]);
  if (!o) return null;
  const full = o.paymentStatus === 'deposit_paid' || (o.depositRequired === 0 && o.paymentStatus !== 'paid');
  const amount = full ? o.remainingBalance : o.depositRequired;
  const method = o.paymentMethod === 'card_soon' ? 'cash' : o.paymentMethod;
  const run = (s: Found) => { if (busy) return; setBusy(s); timer.current = window.setTimeout(() => { verifyDeposit(o.code, { paymentStatus: s, paymentMethod: method }); setBusy(null); setDone(s); }, 600); };
  const first = o.customerName.split(' ')[0];
  if (done) {
    const n = next(o);
    const lost = done === 'deposit_unpaid';
    const go = n && !n.pay;
    return (
      <Dialog open onClose={onClose} danger={lost} icon={lost ? CircleX : CircleCheck} title={lost ? tr('Paiement introuvable', 'Payment not found') : done === 'paid' ? tr('Solde encaissé', 'Balance collected') : tr('Acompte vérifié', 'Deposit checked')} text={lost ? tr(`${o.customerName} voit maintenant que l’acompte est à renvoyer.`, `${o.customerName} can now see that the deposit must be sent again.`) : undefined}>
        <div className="soft border line rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 animate-jeemko-swap" role="status"><span className="text-sm font-bold">{o.code}<span className="block text-xs ink-3 font-medium">{productionStatusLabel(o.productionStatus, lang)}</span></span><Badge tone={lost ? 'late' : 'ok'}>{lost ? tr('Acompte introuvable', 'Deposit not found') : paymentStatusLabel(o.paymentStatus, lang)}</Badge></div>
        {lost ? <Btn full tone="whatsapp" icon={MessageCircle} href={buildWhatsappUrl(o.customerPhone, tr(`Bonjour ${first}, nous n’avons pas retrouvé l’acompte de votre commande ${o.code}. Pouvez-vous vérifier votre paiement ?`, `Hello ${first}, we could not find the deposit for your order ${o.code}. Can you check your payment?`))}>{tr('Prévenir sur WhatsApp', 'Tell them on WhatsApp')}</Btn> : go && <Btn full iconRight={ArrowRight} onClick={() => { advanceOrderWorkflow(o.code); onClose(); }}>{n.label.charAt(0).toUpperCase() + n.label.slice(1)}</Btn>}
        <Btn full tone="outline" onClick={onClose}>{tr('Fermer', 'Close')}</Btn>
      </Dialog>
    );
  }
  return (
    <Dialog open onClose={onClose} icon={Wallet} title={full ? tr('Encaisser le solde', 'Collect the balance') : tr('Vérifier l’acompte', 'Check the deposit')} text={full ? tr(`${formatFcfa(amount)} à recevoir de ${o.customerName}.`, `${formatFcfa(amount)} to collect from ${o.customerName}.`) : o.paymentStatus === 'to_verify' ? tr(`${paymentMethodLabel(method)} · ${formatFcfa(amount)} annoncés par ${o.customerName}.`, `${paymentMethodLabel(method)} · ${formatFcfa(amount)} reported by ${o.customerName}.`) : tr(`${formatFcfa(amount)} attendus de ${o.customerName}.`, `${formatFcfa(amount)} expected from ${o.customerName}.`)}>
      <Btn full icon={Check} busy={!!busy && busy !== 'deposit_unpaid'} disabled={!!busy} onClick={() => run(full ? 'paid' : 'deposit_paid')}>{busy && busy !== 'deposit_unpaid' ? tr('Vérification en cours', 'Checking') : tr('Marquer comme payé', 'Mark as paid')}</Btn>
      {!full && <Btn full tone="outline" busy={busy === 'deposit_unpaid'} disabled={!!busy} onClick={() => run('deposit_unpaid')}>{busy === 'deposit_unpaid' ? tr('Vérification en cours', 'Checking') : tr('Paiement introuvable', 'Payment not found')}</Btn>}
      {full && <Btn full tone="outline" disabled={!!busy} onClick={onClose}>{tr('Plus tard', 'Later')}</Btn>}
      <p className="text-xs ink-3">{tr('Vérifiez d’abord dans votre application Wave ou Orange Money : aucun paiement n’est lu automatiquement.', 'Check your Wave or Orange Money app first: no payment is read automatically.')}</p>
    </Dialog>
  );
};

/* ---------------------------------------------------------------- A02 */
export const DashboardPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { orders, advanceOrderWorkflow } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const next = useNext();
  const [pay, setPay] = useState<string | null>(null);
  const late = orders.filter(isLate);
  const printing = orders.filter((o) => isOpen(o) && o.productionStatus === 'printing');
  const ready = orders.filter(isReady);
  // Nouvelle commande : acompte pas encore envoyé, ou paiement à la livraison à valider
  const fresh = orders.filter((o) => isOpen(o) && o.productionStatus === 'to_validate' && !waitsDeposit(o) && !isLate(o));
  const todo = [...late, ...orders.filter((o) => waitsDeposit(o) && !isLate(o)), ...fresh, ...ready].filter((o, i, a) => a.indexOf(o) === i);
  const tiles: [string, Order[], React.ElementType, boolean][] = [[tr('En retard', 'Late'), late, AlertTriangle, true], [tr('En fabrication', 'Being made'), printing, Printer, false], [tr('Prêtes à remettre', 'Ready to hand over'), ready, CircleCheck, false]];
  return (
    <Wrap>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6"><div><p className="text-sm font-bold warn">{tr('Atelier de Dakar', 'Dakar workshop')}</p><h1 className="font-display text-[1.75rem] sm:text-[2.125rem] leading-tight font-extrabold tracking-tight">{tr('Votre atelier aujourd’hui', 'Your workshop today')}</h1><p className="text-sm ink-2">{tr('Voici ce qu’il y a à faire aujourd’hui.', 'Here is what needs doing today.')}</p></div><Btn size="lg" iconRight={ArrowRight} className="!text-sm" onClick={() => navigate('orders')}>{tr('Voir les commandes', 'See the orders')}</Btn></div>
      <div className="grid sm:grid-cols-3 gap-4">
        {tiles.map(([l, list, I, red]) => <button key={l} type="button" onClick={() => (list.length === 1 ? navigate('order-detail', list[0].code) : navigate('orders'))} className="surface border line rounded-2xl p-5 text-left hover:border-slate-400"><span className="flex justify-between items-start"><span className="text-sm font-bold">{l}</span><span className="w-10 h-10 rounded-xl bg-jeemko-yellow text-jeemko-navy flex items-center justify-center"><I className="w-5 h-5" /></span></span><span className={cx('block font-display text-[2.25rem] leading-none font-extrabold tabular-nums mt-1', red && list.length > 0 && 'accent')}>{list.length}</span><span className="block text-xs ink-3 mt-2.5">{list.length ? list.slice(0, 3).map((o) => o.code).join(', ') : tr('Rien pour le moment', 'Nothing right now')}</span></button>)}
      </div>
      <Card className="mt-5 p-5 sm:p-7">
        <h2 className="font-display text-[1.3125rem] font-extrabold pb-3 border-b line">{tr('À faire maintenant', 'To do now')}</h2>
        {todo.length ? <ul>{todo.map((o) => {
          const n = next(o);
          const isNew = fresh.includes(o);
          const tone = isLate(o) ? 'late' : waitsDeposit(o) || isNew ? 'warn' : 'ok';
          const label = isLate(o) ? tr('En retard', 'Late') : waitsDeposit(o) ? tr(`Acompte ${paymentMethodLabel(o.paymentMethod)} à vérifier`, `${paymentMethodLabel(o.paymentMethod)} deposit to check`) : isNew ? (o.depositRequired ? tr('Nouvelle, acompte pas encore envoyé', 'New, deposit not sent yet') : tr('Nouvelle, paiement à la livraison', 'New, pay on delivery')) : o.deliveryStatus === 'in_delivery' ? tr('En livraison', 'Out for delivery') : tr('Prête à remettre', 'Ready to hand over');
          return <li key={o.id} className="flex items-center justify-between gap-4 py-4 border-b line last:border-b-0 last:pb-0"><button type="button" onClick={() => navigate('order-detail', o.code)} className="text-left min-w-0"><span className="block text-[1rem] font-bold">{o.customerName}</span><span className="block my-1"><Badge dot={false} tone={tone}>{o.code} · {label}</Badge></span><span className="block text-sm ink-2">{itemsText(o, nameOf)}</span></button>{n && <Btn tone="outline" className="sm:min-w-32 shrink-0" aria-label={`${n.short} ${o.code}`} onClick={() => (n.pay ? setPay(o.code) : advanceOrderWorkflow(o.code))}>{n.short}</Btn>}</li>;
        })}</ul> : <p className="text-sm ink-2 pt-4 flex gap-2"><CircleCheck className="w-5 h-5 ok" />{tr('Tout est à jour.', 'Everything is up to date.')}</p>}
      </Card>
      <DepositDialog o={orders.find((x) => x.code === pay) || null} onClose={() => setPay(null)} />
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A03, A04, W02 */
type F = 'all' | 'late' | 'pay' | 'print' | 'ready' | 'done' | 'week' | 'jan';
const payTone = (o: Order) => (o.paymentStatus === 'paid' || o.paymentStatus === 'deposit_paid' ? 'ok' : o.paymentStatus === 'to_verify' ? 'warn' : 'neutral');
export const BoardOrListPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { orders, colors, advanceOrderWorkflow, findProduct, lang } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const next = useNext();
  const [q, setQ] = useState('');
  const [f, setF] = useState<F>('all');
  const [board, setBoard] = useState(false);
  const [page, setPage] = useState(1);
  const [dlg, setDlg] = useState(false);
  const [arch, setArch] = useState(false);
  const [pay, setPay] = useState<string | null>(null);
  const filters: [F, string][] = [['all', tr('Toutes', 'All')], ['late', tr('En retard', 'Late')], ['pay', tr('Acompte à vérifier', 'Deposit to check')], ['print', tr('En fabrication', 'Being made')], ['ready', tr('Prêtes à remettre', 'Ready to hand over')], ['done', tr('Livrées', 'Delivered')], ['week', tr('Cette semaine', 'This week')], ['jan', tr('En janvier', 'In January')]];
  const test: Record<F, (o: Order) => boolean> = { all: () => true, late: isLate, pay: waitsDeposit, print: (o) => isOpen(o) && o.productionStatus === 'printing', ready: isReady, done: (o) => o.deliveryStatus === 'delivered', week: (o) => isOpen(o) && Math.abs(parseDay(o.dueDate) - today()) < 7 * 864e5, jan: (o) => /janv/.test(o.dueDate) };
  const nq = fold(q);
  const list = orders.filter((o) => !!o.archived === arch && test[f](o) && (!nq || fold(`${o.code} ${o.customerName} ${normalizePhone(o.customerPhone)}`).includes(nq))).sort(byDue);
  const pg = usePage(list, 5, page);
  const pick = (x: F) => { setF(x); setPage(1); };
  const cols: ProductionStatus[] = ['to_validate', 'to_launch', 'printing', 'quality_check', 'ready'];
  const onBoard = list.filter(isOpen).filter((o) => o.deliveryStatus !== 'delivered');
  const plan = onBoard.filter((o) => o.productionStatus === 'to_launch' || o.productionStatus === 'printing').flatMap((o) => o.items);
  const grams: Record<string, number> = {};
  plan.forEach((i) => { grams[i.config.colorId] = (grams[i.config.colorId] || 0) + (findProduct(i.productId)?.weightGrams || 20) * i.quantity; });
  const hours = plan.reduce((s, i) => s + (findProduct(i.productId)?.printHours || 1) * i.quantity, 0);
  const empty = <StateCard icon={SearchX} title={tr('Aucune commande ici', 'No orders here')} text={tr('Changez de filtre pour voir les autres commandes.', 'Change the filter to see other orders.')}><Btn full size="lg" onClick={() => { pick('all'); setQ(''); setArch(false); }}>{tr('Voir toutes les commandes', 'See all orders')}</Btn></StateCard>;
  return (
    <Wrap className="space-y-4">
      <div className="flex flex-wrap gap-2.5">
        <SearchBox className="flex-1 min-w-56" value={q} onChange={(v) => { setQ(v); setPage(1); }} label={tr('Code, client, téléphone…', 'Code, customer, phone…')} />
        <Btn tone="navy" icon={SlidersHorizontal} onClick={() => setDlg(true)}>{tr('Filtres', 'Filters')}</Btn>
        <div className="flex p-1 rounded-xl bg-slate-200 dark:bg-slate-800" role="group" aria-label={tr('Affichage', 'View')}>{[false, true].map((b) => <button key={String(b)} type="button" aria-pressed={board === b} aria-label={b ? tr('Tableau', 'Board') : tr('Liste', 'List')} onClick={() => setBoard(b)} className={cx('w-10 h-9 rounded-lg inline-flex items-center justify-center', board === b ? 'bg-white dark:bg-jeemko-yellow text-jeemko-navy shadow-sm' : 'ink-2')}>{b ? <Columns3 className="w-4 h-4" /> : <List className="w-4 h-4" />}</button>)}</div>
      </div>
      <div className={chipRow}>{filters.map(([id, l]) => <Chip key={id} tone="yellow" on={f === id} onClick={() => pick(id)}>{l}</Chip>)}</div>
      {arch && <p className="text-sm font-bold warn">{tr('Commandes archivées', 'Archived orders')}</p>}
      {board ? (
        <>
          <div className="rounded-2xl bg-jeemko-navy text-white p-5 flex flex-wrap items-center justify-between gap-3 dark:border dark:border-slate-800"><div><p className="text-xs font-bold uppercase tracking-wide text-jeemko-yellow">{tr('Filament à préparer', 'Filament to prepare')}</p><p className="font-display text-[1.125rem] font-extrabold">{hours.toFixed(1).replace('.', lang === 'fr' ? ',' : '.')} h {tr('d’impression planifiées', 'of printing planned')}</p></div><div className="flex flex-wrap gap-2">{Object.entries(grams).map(([id, g]) => { const c = colors.find((x) => x.id === id); return <span key={id} className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold"><span className="w-3 h-3 rounded-full border border-white/40" style={{ backgroundColor: c?.hex }} />{lang === 'en' ? c?.nameEn : c?.name} · {g} g</span>; })}</div></div>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 items-start">{cols.map((s) => { const l = onBoard.filter((o) => o.productionStatus === s); return <section key={s} className="min-w-56 flex-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900 p-2.5"><h2 className="flex justify-between text-sm font-bold px-1 pb-2.5">{productionStatusLabel(s, lang)}<span className="tabular-nums">{l.length}</span></h2><div className="space-y-2.5">{l.map((o) => { const n = next(o); return <div key={o.id} className="surface rounded-xl border line p-3"><button type="button" className="text-left w-full" onClick={() => navigate('order-detail', o.code)}><span className="block text-xs font-bold accent">{o.code}</span><span className="block text-sm font-bold">{o.customerName}</span><span className="block text-xs ink-2 mt-0.5">{itemsText(o, nameOf)}</span></button><div className="flex items-center justify-between gap-2 border-t line mt-2.5 pt-2.5"><span className={cx('text-xs', isLate(o) ? 'accent font-bold' : 'ink-3')}>{trData(o.dueDate, lang)}</span>{n && <Btn size="sm" title={n.label} onClick={() => (n.pay ? setPay(o.code) : advanceOrderWorkflow(o.code))}>{tr('Étape suiv.', 'Next step')}</Btn>}</div></div>; })}</div></section>; })}</div>
        </>
      ) : list.length ? (
        <>
          <p className="text-xs font-semibold ink-2 flex items-center gap-2"><ArrowDownNarrowWide className="w-4 h-4" />{tr('Triées par échéance, la plus proche en premier', 'Sorted by due date, soonest first')}</p>
          <DataTable rows={pg.slice} rowKey={(o) => o.id} onOpen={(o) => navigate('order-detail', o.code)} openLabel={(o) => `${tr('Ouvrir', 'Open')} ${o.code}`} footer={<Pager {...pg} onPage={setPage} />} cols={[
            { head: 'Code', w: '1fr', cell: (o) => <><strong className="block">{o.code}</strong>{isLate(o) && <span className="block text-xs font-bold accent">{tr('En retard', 'Late')}</span>}<span className="block text-xs ink-3">{tr('Pour le', 'Due')} {trData(o.dueDate, lang)}</span></> },
            { head: tr('Client', 'Customer'), w: '1.4fr', cell: (o) => <><strong className="block">{o.customerName}</strong><span className="block text-xs ink-3">{o.customerPhone}</span></> },
            { head: tr('Paiement', 'Payment'), w: '1.4fr', cell: (o) => <Badge tone={payTone(o)}>{o.depositRequired === 0 && o.paymentStatus === 'deposit_unpaid' ? tr('À la livraison', 'On delivery') : paymentStatusLabel(o.paymentStatus, lang)}</Badge> },
            { head: tr('Fabrication', 'Production'), w: '1.2fr', label: true, cell: (o) => (o.orderStatus === 'cancelled' ? tr('Annulée', 'Cancelled') : productionStatusLabel(o.productionStatus, lang)) },
            { head: tr('Livraison', 'Delivery'), w: '1.2fr', label: true, cell: (o) => deliveryStatusLabel(o.deliveryStatus, lang) },
            { head: 'Total', w: '1fr', right: true, cell: (o) => <strong className="tabular-nums whitespace-nowrap">{formatFcfa(o.total)}</strong> },
          ]} />
        </>
      ) : empty}
      <Dialog open={dlg} onClose={() => setDlg(false)} icon={SlidersHorizontal} title={tr('Filtrer les commandes', 'Filter orders')}><OptionList value={arch ? 'arch' : f} options={[...filters, ['arch', tr('Archivées', 'Archived')]]} onChange={(v) => { setArch(v === 'arch'); pick(v === 'arch' ? 'all' : (v as F)); setDlg(false); }} /></Dialog>
      <DepositDialog o={orders.find((x) => x.code === pay) || null} onClose={() => setPay(null)} />
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A05 à A07 */
export const OrderPage: React.FC<{ code: string; navigate: NavigateAdmin; openReceipt: (c: string) => void }> = ({ code, navigate, openReceipt }) => {
  const { orders, colors, findProduct, advanceOrderWorkflow, updateOrderStatuses, addOrderMessage, updateOrderNote, updateOrderDueDate, archiveOrder, cancelOrder, getStlBuffer, darkMode, pushToast, lang } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  const next = useNext();
  const o = orders.find((x) => x.code === code);
  const [due, setDue] = useState(o?.dueDate || '');
  const [note, setNote] = useState(o?.internalNote || '');
  const [reply, setReply] = useState('');
  const [dlg, setDlg] = useState<'pay' | 'status' | 'archive' | 'cancel' | null>(null);
  const [status, setStatus] = useState<string>(o?.productionStatus || 'to_launch');
  const [item, setItem] = useState<CartItem | null>(null);
  if (!o) return <StateCard icon={SearchX} title={tr('Commande introuvable', 'Order not found')} text={tr('Vérifiez le code de la commande.', 'Check the order code.')}><Btn full size="lg" onClick={() => navigate('orders')}>{tr('Voir toutes les commandes', 'See all orders')}</Btn></StateCard>;
  const n = next(o);
  const at = stage(o);
  const cancelled = o.orderStatus === 'cancelled';
  const need: Record<string, number> = {};
  o.items.forEach((i) => { need[i.config.colorId] = (need[i.config.colorId] || 0) + (findProduct(i.productId)?.weightGrams || 20) * i.quantity; });
  const first = o.customerName.split(' ')[0];
  const lien = cancelled ? '' : `\n${tr('Suivi', 'Tracking')} : ${trackingUrl(o)}`;
  const wa = (cancelled ? tr(`Bonjour ${first}, votre commande ${o.code} est annulée.`, `Hello ${first}, your order ${o.code} is cancelled.`)
    : o.deliveryStatus === 'delivered' ? tr(`Bonjour ${first}, votre commande ${o.code} est livrée. Merci pour votre confiance !`, `Hello ${first}, your order ${o.code} has been delivered. Thank you!`)
      : o.productionStatus === 'ready' ? (o.deliveryFee ? tr(`Bonjour ${first}, votre commande ${o.code} est prête. Nous la confions au livreur.`, `Hello ${first}, your order ${o.code} is ready. We are handing it to the courier.`) : tr(`Bonjour ${first}, votre commande ${o.code} est prête. Vous pouvez la retirer à l’atelier.`, `Hello ${first}, your order ${o.code} is ready. You can pick it up at the workshop.`))
        : o.productionStatus === 'to_validate' ? (o.depositRequired && o.paymentStatus === 'deposit_unpaid' ? tr(`Bonjour ${first}, nous avons bien reçu votre commande ${o.code}. Envoyez l’acompte de ${formatFcfa(o.depositRequired)} pour lancer la fabrication.`, `Hello ${first}, we have received your order ${o.code}. Send the ${formatFcfa(o.depositRequired)} deposit to start production.`) : o.depositRequired ? tr(`Bonjour ${first}, nous avons bien reçu votre commande ${o.code}. Nous vérifions votre acompte, puis nous lançons la fabrication.`, `Hello ${first}, we have received your order ${o.code}. We are checking your deposit, then we start production.`) : tr(`Bonjour ${first}, nous avons bien reçu votre commande ${o.code}. Vous payez à la livraison.`, `Hello ${first}, we have received your order ${o.code}. You pay on delivery.`))
          : tr(`Bonjour ${first}, votre commande ${o.code} est en fabrication. Livraison prévue le ${o.dueDate}`, `Hello ${first}, your order ${o.code} is being made. Expected delivery: ${trData(o.dueDate, lang)}`)) + lien;
  const h2 = 'font-display text-[1.125rem] font-extrabold mb-3.5';
  const wish = lireRemise(o);
  const itemColor = item && colors.find((c) => c.id === item.config.colorId);
  const buffer = item?.config.stlId ? getStlBuffer(item.config.stlId) : undefined;
  const prodOpts = (['to_launch', 'printing', 'quality_check', 'ready'] as ProductionStatus[]).map((s) => [s, s === 'ready' ? tr('Prête', 'Ready') : productionStatusLabel(s, lang)] as [string, string]);
  return (
    <Wrap className="space-y-5">
      <div className="flex items-center gap-3"><button type="button" onClick={() => navigate('orders')} aria-label={tr('Retour aux commandes', 'Back to orders')} className="w-10 h-10 rounded-xl surface border line-strong inline-flex items-center justify-center shrink-0"><ArrowLeft className="w-4 h-4" /></button><div className="flex-1 min-w-0"><p className="text-xs font-bold ink-2">{o.code} · {trData(o.createdAt, lang)}{o.archived && ` · ${tr('Archivée', 'Archived')}`}</p><h1 className="font-display text-[1.5rem] font-extrabold leading-tight">{o.customerName}</h1></div><Btn tone="outline" size="sm" icon={ExternalLink} className="!min-h-10" onClick={() => openReceipt(o.code)}>{tr('Reçu', 'Receipt')}</Btn></div>
      <Card className="p-5 sm:p-6">
        <div className="flex justify-between gap-3"><h2 className="font-display text-[1.1875rem] font-extrabold">{cancelled ? tr('Annulée', 'Cancelled') : <span key={at} className="inline-block animate-jeemko-swap">{at === 5 ? tr('Livrée', 'Delivered') : productionStatusLabel(o.productionStatus, lang)}</span>}{isLate(o) && <span className="accent text-sm ml-2.5">{tr('En retard', 'Late')}</span>}</h2><span className="text-xs font-semibold ink-2">{tr('Étape', 'Step')} {at + 1} {tr('sur', 'of')} 6</span></div>
        <div className="grid grid-cols-6 gap-1.5 my-3.5">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={cx('h-1.5 rounded-full transition-colors duration-200', i <= at && !cancelled ? 'bg-jeemko-yellow' : 'bg-slate-200 dark:bg-slate-700')} />)}</div>
        <p className="text-sm flex flex-wrap gap-x-6 gap-y-1"><span><span className="ink-3">{tr('Paiement', 'Payment')}</span> <strong key={o.paymentStatus} className="inline-block animate-jeemko-swap">{o.depositRequired === 0 && o.paymentStatus === 'deposit_unpaid' ? tr('À la livraison', 'On delivery') : paymentStatusLabel(o.paymentStatus, lang)}</strong></span><span><span className="ink-3">{tr('Livraison', 'Delivery')}</span> <strong key={o.deliveryStatus} className="inline-block animate-jeemko-swap">{deliveryStatusLabel(o.deliveryStatus, lang)}</strong></span></p>
        {!cancelled && <div className="flex flex-wrap gap-2.5 mt-4">{n && <Btn size="lg" iconRight={ArrowRight} className="!text-sm" onClick={() => (n.pay ? setDlg('pay') : advanceOrderWorkflow(o.code))}>{tr('Étape suivante', 'Next step')} : {n.label}</Btn>}{at > 0 && at < 5 && <Btn size="lg" tone="outline" className="!text-sm" onClick={() => { setStatus(o.productionStatus); setDlg('status'); }}>{tr('Modifier le statut', 'Change status')}</Btn>}</div>}
      </Card>
      <div className="grid lg:grid-cols-[1.42fr_1fr] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          <Card className="p-5 sm:p-6"><h2 className={h2}>{tr('Pièces à fabriquer', 'Pieces to make')}</h2>
            <ul>{o.items.map((i) => { const c = colors.find((x) => x.id === i.config.colorId); return <li key={i.id} className="flex items-center justify-between gap-3 py-3 border-b line first:pt-0"><div className="min-w-0"><p className="text-sm font-bold">{i.quantity} × {nameOf(i)}</p><p className="text-xs ink-3 flex flex-wrap items-center gap-x-2.5"><span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: c?.hex }} />{shortColor(c, lang)}</span><span>{tr('Taille', 'Size')} {i.config.size}</span>{i.config.tag && <span className="font-bold">{tr('Étiquette', 'Label')} : {shortColor(colors.find((x) => x.id === i.config.tagColorId), lang).toLowerCase()}</span>}{i.config.text && <span>{tr('Texte', 'Text')} : « {i.config.text} »</span>}{i.config.logoPreset !== 'none' && <span>Logo : {i.config.customLogoName || ({ heart: tr('cœur', 'heart'), star: tr('étoile', 'star'), jeemko: 'Jeemko' } as Record<string, string>)[i.config.logoPreset] || i.config.logoPreset}</span>}{i.config.stlDimensionsMm && <span>{i.config.stlDimensionsMm}</span>}</p>{hasIdea(i.config) && <button type="button" onClick={() => setItem(i)} className="mt-1 min-h-8 text-left inline-flex items-center gap-1.5 text-xs font-bold warn underline underline-offset-4"><Lightbulb className="w-4 h-4 shrink-0" />{tr('Idée du client à confirmer', 'Customer idea to confirm')}</button>}</div><div className="flex items-center gap-2.5 shrink-0"><Btn size="sm" tone="outline" icon={Box} onClick={() => setItem(i)}>3D</Btn><strong className="text-sm tabular-nums whitespace-nowrap">{formatFcfa(i.unitPrice * i.quantity)}</strong></div></li>; })}</ul>
            <div className="space-y-2 mt-3.5">{Object.entries(need).map(([id, g]) => { const c = colors.find((x) => x.id === id); const ok = !!c?.available && c.stockGrams >= g; return <p key={id} className={cx('rounded-xl soft border line px-4 py-3 text-sm font-medium flex gap-2.5', !ok && 'accent')}>{ok ? <Check className="w-5 h-5 ok shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}<span>Filament {lang === 'en' ? c?.nameEn : c?.name} : {g} g {tr('nécessaires', 'needed')}, {(c?.stockGrams || 0).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')} g {tr('en stock', 'in stock')}</span></p>; })}</div>
          </Card>
          <Card className="p-5 sm:p-6"><h2 className={h2}>{tr('Message WhatsApp prêt', 'WhatsApp message ready')}</h2><p className="soft border line rounded-xl p-4 text-sm font-medium leading-relaxed mb-3.5 whitespace-pre-line break-words">{wa}</p><Btn tone="whatsapp" icon={MessageCircle} href={buildWhatsappUrl(o.customerPhone, wa)}>{tr('Envoyer sur WhatsApp', 'Send on WhatsApp')}</Btn></Card>
          <Card className="p-5 sm:p-6"><h2 className={h2}>{tr('Messages client', 'Customer messages')}</h2>
            {o.messages.length ? <ul className="space-y-2 mb-3.5">{o.messages.map((m) => <li key={m.id} className={cx('rounded-xl px-3.5 py-2.5 text-sm max-w-[85%] w-fit', m.sender === 'atelier' ? 'ml-auto bg-jeemko-navy text-white dark:bg-slate-700' : 'soft border line')}>{m.text}<span className="block text-xs opacity-80">{trData(m.timestamp, lang)}</span></li>)}</ul> : <p className="text-sm ink-3 mb-3.5">{tr('Aucun message pour l’instant.', 'No messages yet.')}</p>}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (reply.trim()) { void addOrderMessage(o.code, 'atelier', reply.trim()); setReply(''); } }}><Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={tr('Répondre au client…', 'Reply to the customer…')} aria-label={tr('Répondre au client', 'Reply to the customer')} /><Btn type="submit" tone="navy" icon={Send} disabled={!reply.trim()}><span className="max-sm:sr-only">{tr('Envoyer', 'Send')}</span></Btn></form>
          </Card>
          <Card className="p-5 sm:p-6"><h2 className={h2}>{tr('Historique', 'History')}</h2><ul className="space-y-2.5">{o.history.map((h) => <li key={h.id} className="flex justify-between gap-4 text-sm"><span className="font-medium">{trData(h.text, lang)}</span><span className="text-xs ink-3 whitespace-nowrap">{trData(h.timestamp, lang)}</span></li>)}</ul></Card>
        </div>
        <div className="space-y-5 min-w-0">
          <Card className="p-5"><h2 className={cx(h2, '!text-[1rem]')}>{tr('Client & livraison', 'Customer & delivery')}</h2><p className="text-sm font-bold">{o.customerName}</p><p className="text-sm ink-2">{o.customerPhone}</p><p className="text-sm ink-2">{o.customerAddress} · {trData(o.deliveryZoneLabel, lang)}</p>{o.gift && <p className="text-sm font-bold warn mt-1">{tr('Cadeau : ne pas écrire le prix sur le colis.', 'Gift: do not show the price on the parcel.')}</p>}{wish.date && <p className="text-sm font-bold mt-1">{tr('Date souhaitée', 'Requested date')} : {longDate(wish.date, lang)}</p>}{wish.mot && <p className="soft border line rounded-xl p-3 mt-2 text-sm break-words"><strong className="block text-xs ink-2">{tr('Petit mot à joindre', 'Note to include')}</strong>« {wish.mot} »</p>}<form className="flex items-center gap-2 border-t line pt-3.5 mt-3.5" onSubmit={(e) => { e.preventDefault(); if (!parseDay(due)) return pushToast(tr('Écrivez la date comme « 31 déc. ».', 'Write the date like “31 déc.”.'), 'error'); updateOrderDueDate(o.code, due.trim()); }}><label className="text-xs font-semibold ink-2 whitespace-nowrap" htmlFor="due">{tr('Date prévue', 'Due date')} :</label><Input id="due" value={due} onChange={(e) => setDue(e.target.value)} className="!min-h-10 !py-1.5" /><Btn type="submit" size="sm" tone="outline" className="!min-h-10">OK</Btn></form></Card>
          <Card className="p-5"><h2 className={cx(h2, '!text-[1rem]')}>{tr('Paiement', 'Payment')}</h2><div className="space-y-2"><Row label="Total">{formatFcfa(o.total)}</Row>{o.depositRequired > 0 && <Row label={o.paymentStatus === 'to_verify' ? tr('Acompte envoyé, à vérifier', 'Deposit sent, to check') : tr('Acompte requis', 'Deposit required')}>{formatFcfa(o.depositRequired)}</Row>}<div className="flex justify-between text-sm ok font-semibold"><span>{tr('Payé et vérifié', 'Paid and checked')}</span><span className="tabular-nums">{formatFcfa(o.paidAmount)}</span></div><Row strong label={tr('Solde restant', 'Balance due')} className="pt-1">{formatFcfa(o.remainingBalance)}</Row><p className="text-xs ink-3">{tr('Moyen', 'Method')} : {lang === 'en' && o.paymentMethod === 'cash' ? 'Cash' : paymentMethodLabel(o.paymentMethod)}</p></div>{!cancelled && o.remainingBalance > 0 && <Btn full tone="outline" className="mt-3.5" onClick={() => setDlg('pay')}>{tr('Vérifier / mettre à jour le paiement', 'Check / update the payment')}</Btn>}</Card>
          <Card className="p-5"><h2 className={cx(h2, '!text-[1rem]')}>{tr('Note interne atelier', 'Internal workshop note')}</h2><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== o.internalNote) { updateOrderNote(o.code, note); pushToast('Modifications enregistrées'); } }} aria-label={tr('Note interne atelier', 'Internal workshop note')} placeholder={tr('Visible uniquement par l’équipe atelier…', 'Only visible to the workshop team…')} className="!bg-[#FFFBEB] dark:!bg-slate-800" /></Card>
          <div className="flex gap-2.5">{!o.archived && <Btn tone="outline" className="flex-1" onClick={() => setDlg('archive')}>{tr('Archiver', 'Archive')}</Btn>}{isOpen(o) && at < 5 && <Btn tone="danger" className="flex-1" onClick={() => setDlg('cancel')}>{tr('Annuler la commande', 'Cancel the order')}</Btn>}</div>
        </div>
      </div>
      <DepositDialog o={dlg === 'pay' ? o : null} onClose={() => setDlg(null)} />
      <Dialog open={dlg === 'status'} onClose={() => setDlg(null)} title={tr('Modifier le statut', 'Change status')}><OptionList value={status} options={prodOpts} onChange={setStatus} /><Btn full onClick={() => { updateOrderStatuses(o.code, { productionStatus: status as ProductionStatus, deliveryStatus: status === 'ready' ? 'to_hand_over' : 'to_prepare' }); setDlg(null); }}>{tr('Confirmer', 'Confirm')}</Btn></Dialog>
      <Dialog open={dlg === 'archive'} onClose={() => setDlg(null)} icon={Archive} title={tr('Archiver cette commande ?', 'Archive this order?')} text={tr('Elle quitte la liste mais reste dans l’historique.', 'It leaves the list but stays in the history.')}><Btn full onClick={() => { archiveOrder(o.code); navigate('orders'); }}>{tr('Archiver', 'Archive')}</Btn><Btn full tone="outline" onClick={() => setDlg(null)}>{tr('Annuler', 'Cancel')}</Btn></Dialog>
      <Dialog open={dlg === 'cancel'} onClose={() => setDlg(null)} icon={CircleX} danger title={tr('Annuler la commande ?', 'Cancel the order?')} text={tr('Cette action ne peut pas être annulée.', 'This cannot be undone.')}><Btn full tone="danger" onClick={() => { cancelOrder(o.code); setDlg(null); }}>{tr('Annuler la commande', 'Cancel the order')}</Btn><Btn full tone="outline" onClick={() => setDlg(null)}>{tr('Garder la commande', 'Keep the order')}</Btn></Dialog>
      <Dialog open={!!item} onClose={() => setItem(null)} icon={Box} title={item ? nameOf(item) : ''} text={item?.config.stlFileName && !buffer ? tr('Le fichier 3D a été envoyé depuis un autre appareil : voici un aperçu générique.', 'The 3D file was sent from another device: this is a generic preview.') : undefined}>{item && <>{item.model3d === 'stl-custom' && !item.config.stlFileName ? <div className="rounded-xl overflow-hidden"><TaggedPhoto name={nameOf(item)} imageUrl={item.imageUrl} model3d={item.model3d} config={item.config} /></div> : <Suspense fallback={<div className="h-64" />}><div className="rounded-xl overflow-hidden"><Viewer3D modelKind={item.model3d} stlBuffer={buffer} colorHex={itemColor?.hex || '#F6C343'} text={item.config.text} textColorHex={colors.find((c) => c.id === item.config.textColorId)?.hex} fontStyle={item.config.fontStyle} finish={item.config.finish} size={item.config.size} logoPreset={item.config.logoPreset} customLogoDataUrl={item.config.customLogoDataUrl} tagHex={item.config.tag ? colors.find((c) => c.id === item.config.tagColorId)?.hex : undefined} darkBg={darkMode} showControls={false} heightClass="h-64" /></div></Suspense>}
        {item.config.tag && <p className="text-sm">{detailOf(item)}</p>}
        {hasIdea(item.config) && <div className="soft border line rounded-xl p-3.5 text-left"><p className="text-sm font-bold flex items-center gap-2"><Lightbulb className="w-4 h-4 warn" />{tr('Idée à confirmer avec le client', 'Idea to confirm with the customer')}</p>{item.config.idea && <p className="text-sm ink-2 mt-1 break-words">{item.config.idea}</p>}{item.config.ideaPhotoUrl && <img src={item.config.ideaPhotoUrl} alt={tr('Photo envoyée par le client', 'Photo sent by the customer')} className="mt-2.5 w-full max-h-64 object-contain rounded-lg bg-white" />}</div>}
      </>}</Dialog>
    </Wrap>
  );
};
