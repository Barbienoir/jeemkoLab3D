import React, { useState } from 'react';
import { Calculator, CircleCheck, CircleX, Copy, ListChecks, MapPin, MessageCircle, SearchX, Truck, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trData } from '../../i18n/dynamic';
import type { DeliveryStatus, NavigateAdmin, QuoteRequest } from '../../types/jeemko';
import { buildWhatsappUrl, computeQuoteEstimate, deliveryStatusLabel, formatFcfa, quoteStatusLabel } from '../../utils/format';
import { useItemName } from '../client/parts';
import { BackBtn, Badge, Btn, Card, Checks, Chip, copyText, Dialog, Field, Info, Input, OptionList, Pager, Section, StateCard, usePage, useTr } from '../shared/ui';
import { DepositDialog } from './OrderPages';
import { byDue, chipRow, DataTable, fold, isOpen, itemsText, quoteOpen, SearchBox, Title, Wrap } from './lib';

const qTone = (q: QuoteRequest) => (q.status === 'converted' || q.status === 'accepted' ? 'ok' : q.status === 'refused' ? 'neutral' : q.status === 'quoted' ? 'info' : 'warn');

/* ---------------------------------------------------------------- A08, W05 */
export const QuotesPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { quotes, lang } = useStore();
  const tr = useTr();
  const [f, setF] = useState('all');
  const list = quotes.filter((q) => f === 'all' || (f === 'todo' ? quoteOpen(q) : f === 'b2b' ? q.type === 'b2b' : q.type !== 'b2b'));
  const type: Record<string, string> = { b2b: tr('Entreprise ou école', 'Company or school'), stl: tr('Fichier 3D', '3D file'), photo: tr('Photo ou croquis', 'Photo or sketch'), idea: tr('Idée', 'Idea') };
  return (
    <Wrap>
      <Title title={tr('Demandes et devis', 'Requests and quotes')} />
      <div className={chipRow}>{[['all', tr('Tous', 'All')], ['todo', tr('À traiter', 'To handle')], ['b2b', tr('Entreprises', 'Companies')], ['custom', tr('Sur mesure et fichiers 3D', 'Custom and 3D files')]].map(([id, l]) => <Chip key={id} tone="yellow" on={f === id} onClick={() => setF(id)}>{l}</Chip>)}</div>
      {list.length ? <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">{list.map((q) => <button key={q.id} type="button" onClick={() => navigate('quote-detail', q.code)} className="surface border line rounded-2xl p-5 text-left hover:border-slate-400 flex flex-col"><span className="flex items-center justify-between gap-2"><span className="text-xs font-bold accent">{q.code}</span><Badge tone={qTone(q)}>{quoteOpen(q) ? tr('À traiter', 'To handle') : quoteStatusLabel(q.status, lang)}</Badge></span><span className="font-display text-[1.0625rem] font-extrabold mt-2.5 leading-snug">{trData(q.title, lang)}</span><span className="text-sm ink-2 mt-1 flex-1">{trData(q.details, lang).slice(0, 110)}</span><span className="border-t line mt-3.5 pt-3 flex items-center justify-between gap-2 text-xs"><span className="ink-3">{q.customerName}{q.customerOrg && ` · ${q.customerOrg}`}<br />{type[q.type]} · {trData(q.createdAt, lang)}</span>{!!q.quotedPrice && <strong className="text-sm tabular-nums whitespace-nowrap">{formatFcfa(q.quotedPrice)}</strong>}</span></button>)}</div>
        : <StateCard icon={CircleCheck} tone="ok" title={tr('Aucune demande à traiter', 'No requests to handle')} text={tr('Les nouvelles demandes de devis s’afficheront ici.', 'New quote requests will appear here.')}><Btn full size="lg" onClick={() => navigate('orders')}>{tr('Voir les commandes', 'See the orders')}</Btn></StateCard>}
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A09 */
export const QuotePage: React.FC<{ code: string; navigate: NavigateAdmin }> = ({ code, navigate }) => {
  const { quotes, colors, settings, sendQuoteProposal, refuseQuote, acceptQuote, getStlBuffer, lang } = useStore();
  const tr = useTr();
  const q = quotes.find((x) => x.code === code);
  const [g, setG] = useState(String(q?.estimatedGrams || 20));
  const [h, setH] = useState(String(q?.estimatedHours || 1));
  const [manual, setManual] = useState(q?.manualPrice && q.quotedPrice ? String(q.quotedPrice) : '');
  const [lead, setLead] = useState(q?.quotedLeadTime || tr('3 à 5 jours', '3 to 5 days'));
  const [dlg, setDlg] = useState<'sent' | 'refuse' | null>(null);
  const [busy, setBusy] = useState(false);
  if (!q) return <StateCard icon={SearchX} title={tr('Demande introuvable', 'Request not found')} text={tr('Vérifiez le code de la demande.', 'Check the request code.')}><Btn full size="lg" onClick={() => navigate('quotes')}>{tr('Retour aux demandes', 'Back to requests')}</Btn></StateCard>;
  const num = (s: string) => Math.max(0, parseFloat(s.replace(',', '.')) || 0);
  const estimate = computeQuoteEstimate(num(g), num(h), settings.pricing);
  const price = Math.round(num(manual.replace(/\s/g, ''))) || estimate;
  const color = colors.find((c) => c.id === q.colorId);
  const closed = q.status === 'converted' || q.status === 'refused';
  const buf = q.stlId ? getStlBuffer(q.stlId) : undefined;
  const wa = q.quotedPrice ? tr(`Bonjour ${q.customerName.split(' ')[0]}, votre devis ${q.code} est prêt : ${formatFcfa(q.quotedPrice)}, délai ${q.quotedLeadTime}.`, `Hello ${q.customerName.split(' ')[0]}, your quote ${q.code} is ready: ${formatFcfa(q.quotedPrice)}, lead time ${trData(q.quotedLeadTime || '', lang)}.`) : tr(`Bonjour ${q.customerName.split(' ')[0]}, nous avons bien reçu votre demande ${q.code}. Nous vous envoyons un prix sous 24 h.`, `Hello ${q.customerName.split(' ')[0]}, we have received your request ${q.code}. We will send a price within 24 h.`);
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('quotes')} label={tr('Retour aux demandes', 'Back to requests')} />
      <div className="grid lg:grid-cols-[1.42fr_1fr] gap-5 mt-3 items-start">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="flex justify-between gap-3"><p className="text-xs font-bold accent">{q.code}</p><Badge tone={qTone(q)}>{quoteStatusLabel(q.status, lang)}</Badge></div>
            <h1 className="font-display text-[1.5rem] leading-tight font-extrabold mt-1">{trData(q.title, lang)}</h1>
            <p className="text-sm ink-3">{[q.customerName, q.customerOrg, q.customerPhone].filter(Boolean).join(' · ')}</p>
            <p className="soft border line rounded-xl p-4 text-sm my-4">{trData(q.details, lang)}</p>
            <div className="grid sm:grid-cols-3 gap-2.5 mb-4"><Info label={tr('Quantité', 'Quantity')}>{q.quantity}</Info>{color && <Info label={tr('Couleur', 'Color')}>{lang === 'en' ? color.nameEn : color.name}</Info>}{q.desiredDeadlineOrBudget && <Info label={tr('Délai ou budget', 'Deadline or budget')}>{trData(q.desiredDeadlineOrBudget, lang)}</Info>}{q.fileName && <Info label={tr('Fichier', 'File')}>{q.fileName}</Info>}{q.stlDimensionsMm && <Info label="Dimensions">{q.stlDimensionsMm}</Info>}</div>
            {q.filePreviewDataUrl && <img src={q.filePreviewDataUrl} alt={q.fileName || ''} className="max-h-72 rounded-xl mb-4" />}
            <div className="flex flex-wrap gap-2.5"><Btn tone="whatsapp" icon={MessageCircle} href={buildWhatsappUrl(q.customerPhone, wa)}>{tr('Envoyer sur WhatsApp', 'Send on WhatsApp')}</Btn>{q.stlId && buf && <Btn tone="outline" onClick={() => navigate('file-detail', q.code)}>{tr('Voir le fichier 3D', 'See the 3D file')}</Btn>}{q.orderCode && <Btn onClick={() => navigate('order-detail', q.orderCode)}>{tr('Ouvrir la commande', 'Open the order')} {q.orderCode}</Btn>}</div>
          </Card>
          <Section title={tr('Historique', 'History')}><ul className="space-y-2.5">{q.history.map((x) => <li key={x.id} className="flex justify-between gap-4 text-sm"><span className="font-medium">{trData(x.text, lang)}</span><span className="text-xs ink-3 whitespace-nowrap">{trData(x.timestamp, lang)}</span></li>)}</ul></Section>
        </div>
        {!closed && <Section title={tr('Calculateur de devis', 'Quote calculator')} icon={Calculator}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3"><Field label={tr('Filament (grammes)', 'Filament (grams)')}><Input inputMode="decimal" value={g} onChange={(e) => setG(e.target.value)} /></Field><Field label={tr('Heures d’impression', 'Print hours')}><Input inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} /></Field></div>
            <div className="soft border line rounded-xl px-4 py-3.5 flex items-center justify-between gap-3"><span className="text-xs ink-2">{tr('Estimation formule atelier', 'Workshop formula estimate')}</span><strong className="tabular-nums whitespace-nowrap">{formatFcfa(estimate)}</strong></div>
            <Field label={tr('Prix final manuel (optionnel)', 'Manual final price (optional)')}><Input inputMode="numeric" value={manual} onChange={(e) => setManual(e.target.value)} placeholder={String(estimate)} /></Field>
            <Field label={tr('Délai annoncé', 'Lead time')}><Input value={lead} onChange={(e) => setLead(e.target.value)} /></Field>
            <Btn full size="lg" className="!text-sm" disabled={!lead.trim()} onClick={() => { sendQuoteProposal(q.code, { quotedPrice: price, quotedLeadTime: lead.trim(), manualPrice: !!num(manual) }); setDlg('sent'); }}>{q.status === 'quoted' ? tr('Renvoyer le devis', 'Resend the quote') : tr('Envoyer le devis', 'Send the quote')} ({formatFcfa(price)})</Btn>
            {q.status === 'quoted' && <Btn full tone="outline" busy={busy} onClick={async () => { if (busy) return; setBusy(true); const o = await acceptQuote(q.code, { deliveryZoneId: q.deliveryZoneId || settings.deliveryZones[0].id, deliveryAddress: q.deliveryAddress || '', acceptedBy: 'atelier' }); setBusy(false); if (o) navigate('order-detail', o.code); }}>{tr('Accepté par WhatsApp : créer la commande', 'Accepted on WhatsApp: create the order')}</Btn>}
            <Btn full tone="outline" onClick={() => setDlg('refuse')}>{tr('Marquer refusé', 'Mark as declined')}</Btn>
          </div>
        </Section>}
      </div>
      <Dialog open={dlg === 'sent'} onClose={() => setDlg(null)} icon={CircleCheck} title={tr('Devis prêt', 'Quote ready')} text={tr(`Envoyez-le à ${q.customerName} par WhatsApp.`, `Send it to ${q.customerName} on WhatsApp.`)}><Btn full tone="whatsapp" icon={MessageCircle} href={buildWhatsappUrl(q.customerPhone, wa)}>{tr('Envoyer sur WhatsApp', 'Send on WhatsApp')}</Btn><Btn full tone="outline" onClick={() => navigate('quotes')}>{tr('Retour aux demandes', 'Back to requests')}</Btn></Dialog>
      <Dialog open={dlg === 'refuse'} onClose={() => setDlg(null)} icon={CircleX} danger title={tr('Marquer ce devis refusé ?', 'Mark this quote as declined?')} text={tr('Cette action ne peut pas être annulée.', 'This cannot be undone.')}><Btn full tone="danger" onClick={() => { refuseQuote(q.code, 'atelier'); setDlg(null); }}>{tr('Marquer refusé', 'Mark as declined')}</Btn><Btn full tone="outline" onClick={() => setDlg(null)}>{tr('Annuler', 'Cancel')}</Btn></Dialog>
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A19 */
const dTone = (s: DeliveryStatus) => (s === 'delivered' ? 'ok' : s === 'to_prepare' ? 'warn' : 'info');
export const DeliveriesPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { orders, settings, lang } = useStore();
  const tr = useTr();
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [page, setPage] = useState(1);
  const list = orders.filter((o) => !o.archived && o.orderStatus !== 'cancelled' && (f === 'all' || (f === 'hand' ? ['to_hand_over', 'in_delivery'].includes(o.deliveryStatus) : o.deliveryStatus === f)) && fold(`${o.code} ${o.customerName} ${o.customerAddress}`).includes(fold(q))).sort(byDue);
  const pg = usePage(list, 5, page);
  return (
    <Wrap className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-4">{settings.deliveryZones.map((z) => <Card key={z.id} className="p-4 sm:p-5"><p className="text-sm font-semibold">{lang === 'en' ? z.labelEn : z.label}</p><p className="font-display text-[1.1875rem] font-extrabold tabular-nums">{z.fee ? formatFcfa(z.fee) : tr('Gratuit', 'Free')}</p></Card>)}</div>
      <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} label={tr('Code, nom ou quartier…', 'Code, name or district…')} />
      <div className={chipRow}>{[['all', tr('Toutes', 'All')], ['to_prepare', tr('À préparer', 'To prepare')], ['hand', tr('À remettre au livreur', 'Ready for courier')], ['delivered', tr('Livrées', 'Delivered')]].map(([id, l]) => <Chip key={id} tone="yellow" on={f === id} onClick={() => { setF(id); setPage(1); }}>{l}</Chip>)}</div>
      {list.length ? <DataTable rows={pg.slice} rowKey={(o) => o.id} onOpen={(o) => navigate('delivery-detail', o.code)} openLabel={(o) => `${tr('Ouvrir la livraison', 'Open delivery')} ${o.code}`} footer={<Pager {...pg} onPage={setPage} />} cols={[
        { head: tr('Client', 'Customer'), w: '1.3fr', cell: (o) => <><strong className="block">{o.customerName}</strong><span className="block text-xs ink-3">{o.code} · {trData(o.dueDate, lang)}</span></> },
        { head: tr('Quartier', 'District'), w: '1.3fr', cell: (o) => o.customerAddress },
        { head: tr('Statut', 'Status'), w: '1fr', cell: (o) => <Badge tone={dTone(o.deliveryStatus)}>{deliveryStatusLabel(o.deliveryStatus, lang)}</Badge> },
      ]} /> : <Card className="p-10 text-center text-sm ink-2">{tr('Aucune livraison ici.', 'No deliveries here.')}</Card>}
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A24 */
export const DeliveryPage: React.FC<{ code: string; navigate: NavigateAdmin }> = ({ code, navigate }) => {
  const { orders, updateOrderStatuses, pushToast, lang } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const o = orders.find((x) => x.code === code);
  const [dlg, setDlg] = useState<'status' | 'pay' | null>(null);
  const [s, setS] = useState<string>(o?.deliveryStatus || 'to_prepare');
  if (!o) return <StateCard icon={SearchX} title={tr('Livraison introuvable', 'Delivery not found')} text={tr('Vérifiez le code de la commande.', 'Check the order code.')}><Btn full size="lg" onClick={() => navigate('deliveries')}>{tr('Retour aux livraisons', 'Back to deliveries')}</Btn></StateCard>;
  const opts = (['to_prepare', 'to_hand_over', 'in_delivery', 'delivered'] as DeliveryStatus[]).map((x) => [x, deliveryStatusLabel(x, lang)] as [string, string]);
  const ready = o.productionStatus === 'ready';
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('deliveries')} />
      <div className="grid lg:grid-cols-[1.42fr_1fr] gap-5 mt-3 items-start">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6"><Badge tone={dTone(o.deliveryStatus)}>{deliveryStatusLabel(o.deliveryStatus, lang)}</Badge><h1 className="font-display text-[1.625rem] font-extrabold leading-tight mt-2.5">{o.customerName}</h1><p className="text-sm ink-2">{o.code} · {tr('prévue le', 'expected')} {trData(o.dueDate, lang)}</p>{!ready && <p className="text-sm font-semibold warn mt-2">{tr('La fabrication n’est pas terminée.', 'Production is not finished.')}</p>}<div className="flex flex-wrap gap-2.5 mt-4"><Btn icon={Truck} disabled={!ready || !isOpen(o)} onClick={() => { setS(o.deliveryStatus); setDlg('status'); }}>{tr('Modifier le statut', 'Change status')}</Btn><Btn tone="outline" icon={Copy} onClick={async () => { if (await copyText(`${o.customerName}, ${o.customerPhone}, ${o.customerAddress}`)) pushToast('Adresse copiée'); }}>{tr('Copier l’adresse', 'Copy the address')}</Btn><Btn tone="outline" onClick={() => navigate('order-detail', o.code)}>{tr('Ouvrir la commande', 'Open the order')}</Btn></div></Card>
          <Section title={tr('Étapes de la livraison', 'Delivery steps')} icon={ListChecks}><Checks items={tr(['Vérifier et emballer les objets.', 'Remettre le colis au livreur ou au client.', 'Encaisser le solde, puis marquer la commande livrée.'], ['Check and pack the objects.', 'Hand the parcel to the courier or customer.', 'Collect the balance, then mark the order as delivered.'])} /></Section>
        </div>
        <div className="space-y-5">
          <Section title={tr('Adresse', 'Address')} icon={MapPin}><div className="space-y-2.5"><Info label={tr('Quartier', 'District')}>{o.customerAddress}</Info><Info label={tr('Téléphone', 'Phone')}>{o.customerPhone}</Info><Info label={tr('Colis', 'Parcel')}>{itemsText(o, nameOf)}{o.gift && ` · ${tr('cadeau, sans prix', 'gift, no price')}`}</Info></div></Section>
          <Section title={tr('À encaisser', 'To collect')} icon={Wallet}><Info label={tr('Solde restant', 'Balance due')}>{formatFcfa(o.remainingBalance)}</Info>{o.remainingBalance > 0 && isOpen(o) && <Btn full tone="outline" className="mt-3" onClick={() => setDlg('pay')}>{tr('Mettre à jour le paiement', 'Update the payment')}</Btn>}</Section>
        </div>
      </div>
      <Dialog open={dlg === 'status'} onClose={() => setDlg(null)} icon={Truck} title={tr('Modifier le statut', 'Change status')}><OptionList value={s} options={opts} onChange={setS} /><Btn full onClick={() => { updateOrderStatuses(o.code, { deliveryStatus: s as DeliveryStatus }); setDlg(null); }}>{tr('Confirmer', 'Confirm')}</Btn></Dialog>
      <DepositDialog o={dlg === 'pay' ? o : null} onClose={() => setDlg(null)} />
    </Wrap>
  );
};
