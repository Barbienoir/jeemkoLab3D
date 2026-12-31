import React, { useState } from 'react';
import { Check, ClipboardList, EyeOff, MessageCircle, Package, RotateCcw, Save, SearchX, Send, StickyNote, Trash2, User, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trData } from '../../i18n/dynamic';
import type { AdminView, NavigateAdmin, Order, Review } from '../../types/jeemko';
import { buildWhatsappUrl, computeQuoteEstimate, deliveryStatusLabel, formatFcfa, normalizePhone, paymentMethodLabel, productionStatusLabel } from '../../utils/format';
import { useItemName } from '../client/parts';
import { PaymentBadge } from '../shared/PaymentBadges';
import { BackBtn, Badge, Btn, Card, Chip, cx, Dialog, Field, Info, Input, Pager, Section, Stars, StateCard, Textarea, usePage, useTr } from '../shared/ui';
import { chipRow, DataTable, fold, itemsText, SearchBox, Title, Wrap } from './lib';
import { DeleteDialog } from './StockPages';

/* ---------------------------------------------------------------- A17, A22 */
interface Client { key: string; name: string; phone: string; address: string; orders: Order[]; total: number }
const useClients = (): Client[] => {
  const { orders } = useStore();
  const map = new Map<string, Client>();
  orders.forEach((o) => {
    const key = normalizePhone(o.customerPhone);
    const c = map.get(key) || { key, name: o.customerName, phone: o.customerPhone, address: o.customerAddress, orders: [], total: 0 };
    c.orders.push(o);
    if (o.orderStatus !== 'cancelled') c.total += o.total;
    map.set(key, c);
  });
  return [...map.values()].sort((a, b) => b.total - a.total);
};
const count = (n: number, tr: <T,>(a: T, b: T) => T) => `${n} ${tr(n > 1 ? 'commandes' : 'commande', n > 1 ? 'orders' : 'order')}`;
export const ClientsPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const clients = useClients();
  const { lang } = useStore();
  const tr = useTr();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const list = clients.filter((c) => fold(`${c.name} ${c.key} ${c.address}`).includes(fold(q)));
  const pg = usePage(list, 5, page);
  return (
    <Wrap className="space-y-4">
      <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} label={tr('Nom, téléphone, quartier…', 'Name, phone, district…')} />
      {list.length ? <DataTable rows={pg.slice} rowKey={(c) => c.key} onOpen={(c) => navigate('client-detail', c.key)} openLabel={(c) => `${tr('Ouvrir la fiche de', 'Open')} ${c.name}`} footer={<Pager {...pg} onPage={setPage} />} cols={[
        { head: tr('Client', 'Customer'), w: '1.6fr', cell: (c) => <><strong className="block">{c.name}</strong><span className="block text-xs ink-3">{count(c.orders.length, tr)}</span></> },
        { head: tr('Téléphone', 'Phone'), w: '1fr', cell: (c) => c.phone },
        { head: tr('Quartier', 'District'), w: '1.4fr', cell: (c) => trData(c.address, lang) },
        { head: 'Total', w: '1fr', right: true, cell: (c) => <strong className="tabular-nums whitespace-nowrap">{formatFcfa(c.total)}</strong> },
      ]} /> : <Card className="p-10 text-center text-sm ink-2">{tr('Aucun client trouvé.', 'No customer found.')}</Card>}
    </Wrap>
  );
};
export const ClientPage: React.FC<{ phone: string; navigate: NavigateAdmin }> = ({ phone, navigate }) => {
  const c = useClients().find((x) => x.key === phone);
  const { clientNotes, setClientNote, lang } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const [note, setNote] = useState(clientNotes[phone] || '');
  if (!c) return <StateCard icon={SearchX} title={tr('Client introuvable', 'Customer not found')} text={tr('Vérifiez la liste des clients.', 'Check the customer list.')}><Btn full size="lg" onClick={() => navigate('clients')}>{tr('Retour aux clients', 'Back to customers')}</Btn></StateCard>;
  const o = c.orders[0];
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('clients')} />
      <div className="grid lg:grid-cols-[1.38fr_1fr] gap-5 mt-3 items-start">
        <div className="space-y-5">
          <Card className="p-5 flex items-center gap-4"><span className="w-14 h-14 rounded-full bg-jeemko-yellow text-jeemko-navy flex items-center justify-center"><User className="w-6 h-6" /></span><div><h1 className="font-display text-[1.625rem] font-extrabold leading-tight">{c.name}</h1><p className="text-sm ink-2">{count(c.orders.length, tr)}</p></div></Card>
          <Section title={tr('Client', 'Customer')} icon={User}><div className="grid sm:grid-cols-2 gap-2.5"><Info label={tr('Nom', 'Name')}>{c.name}</Info><Info label={tr('Téléphone', 'Phone')}>{c.phone}</Info><Info label={tr('Quartier', 'District')} className="sm:col-span-2">{c.address}</Info></div><Btn full tone="whatsapp" icon={MessageCircle} className="mt-3.5" href={buildWhatsappUrl(c.phone, tr(`Bonjour ${c.name.split(' ')[0]}, ici Jeemko Lab.`, `Hello ${c.name.split(' ')[0]}, this is Jeemko Lab.`))}>{tr('Écrire sur WhatsApp', 'Write on WhatsApp')}</Btn></Section>
          <Section title={c.orders.length > 1 ? tr('Sa dernière commande', 'Latest order') : tr('Sa commande', 'Their order')} icon={Package}><div className="grid sm:grid-cols-2 gap-2.5"><Info label={tr('Commande', 'Order')}>{o.code}</Info><Info label={tr('Date prévue', 'Due date')}>{trData(o.dueDate, lang)}</Info><Info label={tr('Étape de fabrication', 'Production step')}>{productionStatusLabel(o.productionStatus, lang)}</Info><Info label={tr('Statut de la livraison', 'Delivery status')}>{deliveryStatusLabel(o.deliveryStatus, lang)}</Info><Info label={tr('Objets commandés', 'Ordered items')} className="sm:col-span-2">{itemsText(o, nameOf)}</Info></div><Btn full icon={ClipboardList} className="mt-3.5" onClick={() => navigate('order-detail', o.code)}>{tr('Ouvrir la commande', 'Open the order')}</Btn>
            {c.orders.length > 1 && <div className="mt-4 border-t line pt-3 flex flex-wrap gap-2">{c.orders.slice(1).map((x) => <Btn key={x.id} size="sm" tone="outline" onClick={() => navigate('order-detail', x.code)}>{x.code}</Btn>)}</div>}</Section>
        </div>
        <div className="space-y-5">
          <Section title={tr('Paiement', 'Payment')} icon={Wallet}><div className="grid grid-cols-2 gap-2.5"><Info label="Total">{formatFcfa(o.total)}</Info><Info label={tr('Déjà payé', 'Already paid')}>{formatFcfa(o.paidAmount)}</Info><Info label={tr('Solde restant', 'Balance due')}>{formatFcfa(o.remainingBalance)}</Info><Info label={tr('Moyen de paiement', 'Payment method')}>{lang === 'en' && o.paymentMethod === 'cash' ? 'Cash' : paymentMethodLabel(o.paymentMethod)}</Info></div></Section>
          <Section title={tr('Note interne', 'Internal note')} icon={StickyNote}><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} aria-label={tr('Note interne', 'Internal note')} placeholder={tr('Visible uniquement par l’équipe atelier…', 'Only visible to the workshop team…')} /><Btn full tone="outline" icon={Check} className="mt-2.5" onClick={() => setClientNote(phone, note.trim())}>{tr('Enregistrer la note', 'Save the note')}</Btn></Section>
        </div>
      </div>
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A16, A28 */
const rTone = (r: Review) => (r.status === 'approved' ? 'ok' : r.status === 'pending' ? 'warn' : 'neutral');
const useRLabel = () => { const tr = useTr(); return (r: Review) => (r.status === 'approved' ? tr('Publié', 'Published') : r.status === 'pending' ? tr('À valider', 'To approve') : tr('Masqué', 'Hidden')); };
export const ReviewList: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { reviews, updateReviewStatus, lang } = useStore();
  const label = useRLabel();
  const tr = useTr();
  return <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{reviews.map((r) => <Card key={r.id} className="p-5 flex flex-col"><div className="flex justify-between gap-2"><Stars n={r.rating} /><Badge tone={rTone(r)}>{label(r)}</Badge></div><button type="button" onClick={() => navigate('review-detail', r.id)} className="text-left text-sm ink-2 leading-relaxed my-3.5 flex-1">« {trData(r.comment, lang)} »</button><p className="text-sm font-bold">{r.author}</p><p className="text-xs ink-3">{trData(r.role, lang)} · {trData(r.createdAt, lang)}</p><div className="flex gap-2.5 mt-3.5">{r.status !== 'approved' && <Btn className="flex-1" onClick={() => updateReviewStatus(r.id, 'approved')}>{tr('Publier', 'Publish')}</Btn>}{r.status !== 'hidden' && <Btn tone="outline" className="flex-1" onClick={() => updateReviewStatus(r.id, 'hidden')}>{tr('Masquer', 'Hide')}</Btn>}</div></Card>)}</div>;
};
export const ReviewsPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { reviews } = useStore();
  const tr = useTr();
  const n = reviews.filter((r) => r.status === 'pending').length;
  return <Wrap><Title title={tr('Avis clients', 'Customer reviews')} text={n ? tr(`${n} avis à valider`, `${n} review${n > 1 ? 's' : ''} to approve`) : tr('Aucun avis à valider', 'No reviews to approve')} /><ReviewList navigate={navigate} /></Wrap>;
};
export const ReviewPage: React.FC<{ id: string; navigate: NavigateAdmin }> = ({ id, navigate }) => {
  const { reviews, orders, updateReviewStatus, deleteReview, lang } = useStore();
  const tr = useTr();
  const label = useRLabel();
  const [del, setDel] = useState(false);
  const r = reviews.find((x) => x.id === id);
  if (!r) return <StateCard icon={SearchX} title={tr('Avis introuvable', 'Review not found')} text={tr('Il a peut-être été supprimé.', 'It may have been deleted.')}><Btn full size="lg" onClick={() => navigate('reviews')}>{tr('Retour aux avis', 'Back to reviews')}</Btn></StateCard>;
  const phone = orders.find((o) => o.code === r.orderCode)?.customerPhone;
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('reviews')} />
      <div className="grid lg:grid-cols-[1.38fr_1fr] gap-5 mt-3 items-start">
        <Card className="p-5 sm:p-6"><div className="flex justify-between gap-2"><Stars n={r.rating} /><Badge tone={rTone(r)}>{label(r)}</Badge></div><p className="text-[1.0625rem] leading-relaxed my-5">« {trData(r.comment, lang)} »</p><h1 className="font-display text-[1.25rem] font-extrabold">{r.author}</h1><p className="text-sm ink-3">{trData(r.role, lang)} · {trData(r.createdAt, lang)}{r.orderCode && ` · ${r.orderCode}`}</p></Card>
        <Section title="Actions"><div className="space-y-2.5">{phone && <Btn full tone="whatsapp" icon={MessageCircle} href={buildWhatsappUrl(phone, tr(`Bonjour ${r.author.split(' ')[0]}, merci pour votre avis !`, `Hello ${r.author.split(' ')[0]}, thank you for your review!`))}>{tr('Répondre', 'Reply')}</Btn>}{r.status !== 'approved' && <Btn full icon={Send} onClick={() => updateReviewStatus(r.id, 'approved')}>{tr('Publier cet avis', 'Publish this review')}</Btn>}{r.status !== 'hidden' && <Btn full tone="outline" icon={EyeOff} onClick={() => updateReviewStatus(r.id, 'hidden')}>{tr('Masquer cet avis', 'Hide this review')}</Btn>}<Btn full tone="danger" icon={Trash2} onClick={() => setDel(true)}>{tr('Supprimer', 'Delete')}</Btn></div></Section>
      </div>
      <DeleteDialog open={del} onClose={() => setDel(false)} onDelete={() => { deleteReview(r.id); navigate('reviews'); }} />
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A20 */
export const NotificationsPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { notifications, markNotificationRead, markAllNotificationsRead, lang } = useStore();
  const tr = useTr();
  const [f, setF] = useState(false);
  const all = notifications.filter((n) => n.audience === 'atelier');
  const n = all.filter((x) => !x.read).length;
  const list = f ? all.filter((x) => !x.read) : all;
  return (
    <Wrap>
      <Title title={tr('Notifications atelier', 'Workshop notifications')} text={n ? tr(`${n} notification${n > 1 ? 's' : ''} non lue${n > 1 ? 's' : ''}`, `${n} unread notification${n > 1 ? 's' : ''}`) : tr('Tout est lu', 'All read')}>{n > 0 && <Btn tone="outline" icon={Check} onClick={() => markAllNotificationsRead('atelier')}>{tr('Tout marquer lu', 'Mark all as read')}</Btn>}</Title>
      <div className={cx(chipRow, 'mb-4')}><Chip tone="yellow" on={!f} onClick={() => setF(false)}>{tr('Toutes', 'All')}</Chip><Chip tone="yellow" on={f} onClick={() => setF(true)}>{tr('Non lues', 'Unread')}</Chip></div>
      <ul className="space-y-2.5">{list.map((x) => <li key={x.id}><button type="button" onClick={() => { markNotificationRead(x.id); if (x.link?.space === 'admin' && x.link.view !== 'notifications') navigate(x.link.view as AdminView, x.link.entityId); }} className={cx('w-full text-left surface border rounded-2xl p-4 flex gap-3.5', x.read ? 'line' : 'border-jeemko-yellow')}><span className={cx('w-2.5 h-2.5 rounded-full mt-1.5 shrink-0', x.read ? 'bg-slate-300 dark:bg-slate-600' : 'bg-jeemko-red')} /><span className="flex-1 min-w-0"><span className="block text-sm font-bold">{trData(x.title, lang)}</span><span className="block text-sm ink-2">{trData(x.message, lang)}</span></span><span className="text-xs ink-3 whitespace-nowrap">{trData(x.createdAt, lang)}</span></button></li>)}</ul>
      {!list.length && <Card className="p-10 text-center text-sm ink-2">{tr('Aucune notification.', 'No notifications.')}</Card>}
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A21 */
export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetDemoData } = useStore();
  const tr = useTr();
  const [s, setS] = useState(settings);
  const [n, setN] = useState({ dep: String(settings.depositPercent), g: String(settings.pricing.materialPerGram), h: String(settings.pricing.machinePerHour), c1: String(settings.pricing.coeffUnder1h), c2: String(settings.pricing.coeffOver1h), pilot: String(settings.pilotTarget) });
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState(false);
  const num = (v: string) => Math.max(0, parseFloat(v.replace(',', '.')) || 0);
  const pricing = { ...s.pricing, materialPerGram: num(n.g), machinePerHour: num(n.h), coeffUnder1h: num(n.c1), coeffOver1h: num(n.c2) };
  const ex: [string, number, number][] = [[tr('Petit (8 g · 0,5 h)', 'Small (8 g · 0.5 h)'), 8, 0.5], [tr('Moyen (40 g · 2 h)', 'Medium (40 g · 2 h)'), 40, 2], [tr('Grand (110 g · 5 h)', 'Large (110 g · 5 h)'), 110, 5]];
  const nf = (k: keyof typeof n, label: string) => <Field label={label}><Input inputMode="decimal" value={n[k]} onChange={(e) => setN({ ...n, [k]: e.target.value })} /></Field>;
  const save = () => {
    const dep = Math.round(num(n.dep));
    if (dep < 1 || dep > 100) return setErr(tr('L’acompte doit être entre 1 et 100 %.', 'The deposit must be between 1 and 100%.'));
    if (normalizePhone(s.whatsappPhone).length !== 9) return setErr(tr('Le numéro WhatsApp doit avoir 9 chiffres.', 'The WhatsApp number must have 9 digits.'));
    if (!s.paymentMethods.wave && !s.paymentMethods.orange_money) return setErr(tr('Gardez au moins un moyen de paiement.', 'Keep at least one payment method.'));
    if (!s.adminLogin.trim() || s.adminPassword.length < 4) return setErr(tr('Identifiant ou mot de passe trop court.', 'Username or password too short.'));
    setErr('');
    updateSettings({ ...s, depositPercent: dep, pilotTarget: Math.round(num(n.pilot)), pricing });
  };
  const h2 = 'font-display text-[1.1875rem] font-extrabold mb-4';
  return (
    <Wrap className="space-y-5">
      <Card className="p-5 sm:p-6"><h2 className={h2}>{tr('Identité de l’atelier', 'Workshop identity')}</h2><div className="grid sm:grid-cols-2 gap-4 max-w-[54rem]"><Field label={tr('Nom', 'Name')}><Input value={s.displayName} onChange={(e) => setS({ ...s, displayName: e.target.value })} /></Field><Field label={tr('WhatsApp atelier', 'Workshop WhatsApp')}><Input type="tel" value={s.whatsappPhone} onChange={(e) => setS({ ...s, whatsappPhone: e.target.value })} /></Field><Field label="E-mail"><Input type="email" value={s.email} onChange={(e) => setS({ ...s, email: e.target.value })} /></Field><Field label={tr('Adresse retrait', 'Pickup address')}><Input value={s.pickupAddress} onChange={(e) => setS({ ...s, pickupAddress: e.target.value })} /></Field></div></Card>
      <Card className="p-5 sm:p-6"><h2 className={h2}>{tr('Tarification & acompte', 'Pricing & deposit')}</h2><div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-[54rem]">{nf('dep', tr('Acompte (%)', 'Deposit (%)'))}{nf('g', tr('FCFA / gramme', 'FCFA / gram'))}{nf('h', tr('FCFA / heure', 'FCFA / hour'))}{nf('c1', 'Coeff ≤ 1 h')}{nf('c2', 'Coeff > 1 h')}{nf('pilot', tr('Objectif pilote', 'Pilot target'))}</div><div className="soft border line rounded-xl p-4 mt-4 grid sm:grid-cols-3 gap-3">{ex.map(([l, g, h]) => <div key={l}><p className="text-xs ink-3">{l}</p><p className="text-sm font-bold tabular-nums">{formatFcfa(computeQuoteEstimate(g, h, pricing))}</p></div>)}</div></Card>
      <Card className="p-5 sm:p-6"><h2 className={h2}>{tr('Moyens de paiement & accès', 'Payment methods & access')}</h2><div className="flex flex-wrap gap-x-6 gap-y-2 mb-4">{(['wave', 'orange_money'] as const).map((m) => <label key={m} className="flex items-center gap-2.5 min-h-11 text-sm font-semibold cursor-pointer"><input type="checkbox" className="w-5 h-5 accent-[#007A55]" checked={s.paymentMethods[m]} onChange={(e) => setS({ ...s, paymentMethods: { ...s.paymentMethods, [m]: e.target.checked } })} /><PaymentBadge method={m} size="sm" />{paymentMethodLabel(m)}</label>)}</div><div className="grid sm:grid-cols-2 gap-4 max-w-[54rem]"><Field label={tr('Identifiant admin', 'Admin username')}><Input autoComplete="off" value={s.adminLogin} onChange={(e) => setS({ ...s, adminLogin: e.target.value })} /></Field><Field label={tr('Mot de passe admin', 'Admin password')}><Input autoComplete="off" value={s.adminPassword} onChange={(e) => setS({ ...s, adminPassword: e.target.value })} /></Field></div><p className="text-xs ink-3 mt-3">{tr('Prototype : cet accès n’est pas une vraie protection, les réglages restent sur cet appareil.', 'Prototype: this access is not real protection, settings stay on this device.')}</p></Card>
      {err && <p role="alert" className="text-sm font-bold accent">{err}</p>}
      <div className="flex flex-wrap justify-between gap-3"><Btn size="lg" icon={Save} className="!text-sm" onClick={save}>{tr('Enregistrer les paramètres', 'Save settings')}</Btn><Btn size="lg" tone="danger" icon={RotateCcw} className="!text-sm" onClick={() => setAsk(true)}>{tr('Réinitialiser les données d’essai', 'Reset the test data')}</Btn></div>
      <Dialog open={ask} onClose={() => setAsk(false)} danger icon={RotateCcw} title={tr('Rétablir les réglages ?', 'Restore everything?')} text={tr('Les prix, délais, commandes et comptes reviennent aux valeurs de départ sur cet appareil.', 'Prices, lead times, orders and accounts go back to their starting values on this device.')}><Btn full tone="danger" onClick={() => { resetDemoData(); window.setTimeout(() => window.location.reload(), 400); }}>{tr('Rétablir', 'Restore')}</Btn><Btn full tone="outline" onClick={() => setAsk(false)}>{tr('Annuler', 'Cancel')}</Btn></Dialog>
    </Wrap>
  );
};
