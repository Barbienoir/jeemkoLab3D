import React, { useState } from 'react';
import { ArrowRight, Bell, Box, Camera, ChevronDown, Clock, Gift, GraduationCap, Heart, IdCard, Mail, MapPin, MessageCircle, Mic, Phone, SearchX, Send, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BUSINESS_GALLERY, GALLERY } from '../../data/collection';
import { trData } from '../../i18n/dynamic';
import type { ClientView, Navigate, Product } from '../../types/jeemko';
import { buildWhatsappUrl, formatFcfa, normalizePhone } from '../../utils/format';
import { listen } from '../../utils/speech';
import { BrandMark } from '../shared/BrandMark';
import { BackBtn, Btn, Card, Chip, cx, Field, Input, Select, StateCard, Textarea, useTr } from '../shared/ui';
import { Eyebrow, openGallery, PageHead, PhotoCard, pname, ProductCard } from './parts';

const wrap = 'max-w-[73rem] mx-auto px-4 sm:px-6 pt-6 pb-10';

/* ---------------------------------------------------------------- S01 */
export const WelcomePage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const tr = useTr();
  const opts: [string, string, React.ElementType, () => void][] = [
    [tr('Personnaliser un objet', 'Customize an object'), tr('Couleur, texte et logo en 3D', 'Color, text and logo in 3D'), Box, () => navigate('studio')],
    [tr('Importer mon fichier 3D', 'Upload my 3D file'), tr('Fichier 3D analysé avant impression', '3D file checked before printing'), Upload, () => navigate('custom', { tab: 'stl' })],
    [tr('Partir d’une photo ou d’une idée', 'Start from a photo or an idea'), tr('L’atelier modélise pour vous', 'The workshop models it for you'), Camera, () => navigate('custom', { tab: 'photo' })],
  ];
  return (
    <div className="min-h-screen flex flex-col justify-center max-w-[35rem] mx-auto px-5 py-10">
      <button type="button" onClick={() => navigate('home')} aria-label={tr('Aller à l’accueil', 'Go to home')} className="mx-auto"><BrandMark /></button>
      <h1 className="font-display text-[1.75rem] sm:text-[2.375rem] leading-tight font-extrabold text-center mt-5 mb-5">{tr('Que voulez-vous fabriquer ?', 'What do you want to make?')}</h1>
      <div className="space-y-3">
        {opts.map(([a, b, I, go], i) => <button key={a} type="button" onClick={go} className={cx('w-full p-4 rounded-2xl flex items-center gap-3.5 text-left border', i === 0 ? 'bg-jeemko-yellow border-jeemko-yellow text-jeemko-navy' : 'surface line-strong')}><span className={cx('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', i === 0 ? 'bg-jeemko-navy text-jeemko-yellow' : 'bg-[#FFF0C2] dark:bg-slate-800 text-jeemko-gold-brown dark:text-jeemko-yellow')}><I className="w-5 h-5" /></span><span className="flex-1"><span className="block text-[1rem] font-bold">{a}</span><span className={cx('block text-xs', i > 0 && 'ink-3')}>{b}</span></span><ArrowRight className="w-4 h-4" /></button>)}
        <Btn full size="lg" tone="outline" onClick={() => navigate('catalog')}>{tr('Voir le catalogue', 'See the catalog')}</Btn>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- G01 */
export const GalleryPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { lang } = useStore();
  const tr = useTr();
  const [g, setG] = useState('all');
  const groups = GALLERY.filter((x) => g === 'all' || x.id === g);
  return (
    <div className={wrap}>
      <BackBtn />
      <div className="mt-2"><PageHead title={tr('Nos réalisations', 'Our work')} text={tr('De vraies pièces imprimées en 3D. Touchez une photo pour créer la vôtre.', 'Real 3D printed pieces. Tap a photo to create yours.')} /></div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap mb-2"><Chip on={g === 'all'} onClick={() => setG('all')}>{tr('Toutes', 'All')}</Chip>{GALLERY.map((x) => <Chip key={x.id} on={g === x.id} onClick={() => setG(x.id)}>{lang === 'en' ? x.titleEn : x.title}</Chip>)}</div>
      {groups.map((x) => (
        <section key={x.id} className="mt-6">
          <h2 className="font-display text-[1.375rem] font-extrabold mb-3.5">{lang === 'en' ? x.titleEn : x.title}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">{x.items.map((i) => <PhotoCard key={i.title} photo={i.photo} title={lang === 'en' ? i.titleEn : i.title} onClick={() => openGallery(i, navigate)} />)}</div>
        </section>
      ))}
      <Card className="mt-9 p-6 flex flex-wrap items-center justify-between gap-4"><p className="font-display text-[1.1875rem] font-extrabold">{tr('Une pièce vous plaît ?', 'Like one of these?')}</p><Btn iconRight={ArrowRight} onClick={() => navigate('custom', { tab: 'idea' })}>{tr('Demander la même chose', 'Ask for the same')}</Btn></Card>
    </div>
  );
};

/* ---------------------------------------------------------------- B01 */
export const BusinessPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { lang } = useStore();
  const tr = useTr();
  const quote = (ref?: string) => navigate('custom', { tab: 'idea', b2b: '1', ...(ref ? { refProduct: ref } : {}) });
  const cards: [string, string, React.ElementType][] = [
    [tr('Cadeaux clients', 'Client gifts'), tr('Porte-clés et objets à votre logo', 'Keychains and objects with your logo'), Gift],
    [tr('Événements', 'Events'), tr('Badges, trophées et décor', 'Badges, trophies and decor'), IdCard],
    [tr('Écoles et crèches', 'Schools and nurseries'), tr('Kits à toucher et à compter', 'Kits to touch and count'), GraduationCap],
  ];
  return (
    <div className={wrap}>
      <BackBtn />
      <div className="mt-2"><PageHead title={tr('Entreprises et écoles', 'Companies and schools')} text={tr('Cadeaux, badges et kits, à partir de 10 pièces.', 'Gifts, badges and kits, from 10 pieces.')} /></div>
      <div className="grid sm:grid-cols-3 gap-4">{cards.map(([a, b, I]) => <button key={a} type="button" onClick={() => quote(a)} className="jeemko-card surface border line rounded-2xl p-5 text-left"><span className="w-11 h-11 rounded-xl bg-[#FFF0C2] dark:bg-slate-800 text-jeemko-gold-brown dark:text-jeemko-yellow flex items-center justify-center"><I className="w-5 h-5" /></span><span className="block font-display font-extrabold text-[1.1875rem] mt-3">{a}</span><span className="block text-sm ink-2 mt-1">{b}</span></button>)}</div>
      <Card className="p-5 sm:p-6 mt-5 flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-display text-[1.25rem] font-extrabold">{tr('Réponse sous 24 h', 'Reply within 24 h')}</h2><p className="text-sm ink-2">{tr('Dites-nous la quantité et la date, nous envoyons un prix.', 'Tell us the quantity and date, we send a price.')}</p></div><Btn size="lg" onClick={() => quote()}>{tr('Demander un devis', 'Request a quote')}</Btn></Card>
      <div className="mt-9 mb-4"><Eyebrow className="accent">{tr('Déjà fabriqué', 'Already made')}</Eyebrow><h2 className="font-display text-[1.625rem] font-extrabold">{tr('Pour les entreprises et les écoles', 'For companies and schools')}</h2></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">{BUSINESS_GALLERY.map((i) => <PhotoCard key={i.title} photo={i.photo} title={lang === 'en' ? i.titleEn : i.title} onClick={() => (i.productId ? openGallery(i, navigate) : quote(i.title))} />)}</div>
    </div>
  );
};

/* ---------------------------------------------------------------- I01 à I03 */
interface Msg { me?: boolean; text: string; products?: Product[]; go?: [string, () => void] }
export const AssistantPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { allProducts, findProduct, lang, pushToast, settings } = useStore();
  const tr = useTr();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const [hearing, setHearing] = useState(false);
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
  const answer = (raw: string): Msg => {
    const t = norm(raw);
    const has = (...w: string[]) => w.some((x) => t.includes(x));
    if (has('lot', 'entreprise', 'ecole', 'evenement', 'batch', 'company', 'school')) return { text: tr('Pour un lot, l’atelier vous envoie un prix sous 24 h. Dites-nous la quantité et la date.', 'For a batch, the workshop sends a price within 24 h. Tell us the quantity and date.'), go: [tr('Demander un devis', 'Request a quote'), () => navigate('custom', { tab: 'idea', b2b: '1' })] };
    if (has('fichier', 'stl', 'file', 'imprimer')) return { text: tr(`Envoyez votre fichier 3D (.STL, ${settings.limits.maxStlMb} Mo maximum). Il est analysé avant impression.`, `Send your 3D file (.STL, ${settings.limits.maxStlMb} MB maximum). It is checked before printing.`), go: [tr('Importer mon fichier 3D', 'Upload my 3D file'), () => navigate('custom', { tab: 'stl' })] };
    if (has('commande', 'suivi', 'suivre', 'order', 'track')) return { text: tr('Il me faut votre numéro et le code écrit sur votre reçu.', 'I need your number and the code on your receipt.'), go: [tr('Suivre ma commande', 'Track my order'), () => navigate('track-search')] };
    if (has('livr', 'deliver', 'shipping')) return { text: `${tr('Livraison', 'Delivery')} : ${settings.deliveryZones.map((z) => `${lang === 'en' ? z.labelEn : z.label}, ${z.fee ? formatFcfa(z.fee) : tr('gratuit', 'free')}`).join(' ; ')}.` };
    if (has('photo', 'croquis', 'dessin', 'sketch')) return { text: tr('Envoyez une photo ou un croquis, l’atelier modélise pour vous.', 'Send a photo or sketch, the workshop models it for you.'), go: [tr('Partir d’une photo', 'Start from a photo'), () => navigate('custom', { tab: 'photo' })] };
    const words = t.split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !['pour', 'avec', 'vous', 'veux', 'voudrais', 'want', 'with', 'dans', 'moins', 'fcfa', 'cadeau', 'gift', 'under', 'quel', 'quelle'].includes(w));
    const budget = parseInt((raw.replace(/(\d)[\s\u00a0\u202f](?=\d{3})/g, '$1').match(/\d{4,6}/) || [])[0] || '', 10);
    const visible = allProducts.filter((p) => p.visible && !p.isPack);
    const scored = visible.map((p) => ({ p, s: words.filter((w) => norm(lang === 'en' ? `${p.nameEn} ${p.categoryEn}` : `${p.name} ${p.category}`).split(/[^a-z0-9]+/).some((x) => x.startsWith(w.replace(/s$/, '')))).length })).filter((x) => x.s > 0 && (!budget || x.p.basePrice <= budget)).sort((a, b) => b.s - a.s || b.p.popularity - a.p.popularity);
    const kid = has('enfant', 'bebe', 'child', 'kid', 'baby');
    const gifts = () => [findProduct('porte-cles-prenom'), ...[...visible].sort((a, b) => Number(kid && b.universe === 'enfants') - Number(kid && a.universe === 'enfants') || b.popularity - a.popularity)]
      .filter((p, n, l): p is Product => !!p && p.visible && (!budget || p.basePrice <= budget) && l.indexOf(p) === n);
    // Un mot de la demande nomme un objet : on le montre. Sinon, des idées de cadeaux dans le budget.
    const picks = (scored.length ? scored.map((x) => x.p) : budget || has('cadeau', 'gift', 'anniversaire', 'birthday') ? gifts() : []).slice(0, 3);
    if (picks.length) return { text: picks.length > 1 ? tr('Voici mes propositions. Touchez un objet pour le voir ou le personnaliser.', 'Here are my suggestions. Tap an object to see or customize it.') : tr('Je vous propose cet objet. Voulez-vous le personnaliser ?', 'I suggest this object. Would you like to customize it?'), products: picks };
    return { text: tr('Je n’ai pas trouvé d’objet tout prêt. Décrivez votre idée, l’atelier vous répond sous 24 h.', 'I found no ready-made object. Describe your idea and the workshop replies within 24 h.'), go: [tr('Décrire mon idée', 'Describe my idea'), () => navigate('custom', { tab: 'idea' })] };
  };
  const ask = (text: string) => { const t = text.trim(); if (!t) return; setMsgs((m) => [...m, { me: true, text: t }, answer(t)]); setQ(''); };
  const mic = () => { if (listen(lang, ask, () => setHearing(false))) setHearing(true); else pushToast(tr('La dictée n’est pas disponible sur ce navigateur.', 'Dictation is not available in this browser.'), 'info'); };
  const chips = tr(['Un cadeau à moins de 2 500 FCFA', 'Un lot pour mon entreprise', 'Imprimer mon fichier 3D', 'Où en est ma commande ?'], ['A gift under 2 500 FCFA', 'A batch for my company', 'Print my 3D file', 'Where is my order?']);
  const bubble = 'soft border line rounded-2xl px-4 py-3 text-sm max-w-[28rem]';
  return (
    <div className="max-w-[50rem] mx-auto px-4 sm:px-6 pt-6 pb-10">
      <BackBtn />
      <div className="mt-2"><PageHead title={tr('Assistant Jeemko', 'Jeemko assistant')} text={tr('Parlez ou écrivez, je vous aide à choisir.', 'Speak or type, I help you choose.')} /></div>
      <Card className="p-4 sm:p-6 min-h-64 space-y-3.5" aria-live="polite">
        <p className={bubble}>{tr('Bonjour ! Que souhaitez-vous fabriquer ?', 'Hello! What would you like to make?')}</p>
        {!msgs.length && <div className="flex flex-wrap gap-2">{chips.map((c) => <button key={c} type="button" onClick={() => ask(c)} className="min-h-10 px-4 rounded-full border line-strong text-sm font-semibold hover:border-jeemko-yellow">{c}</button>)}</div>}
        {msgs.map((m, i) => m.me ? <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl px-4 py-3 text-sm font-medium bg-jeemko-yellow text-jeemko-navy">{m.text}</p> : (
          <div key={i} className="space-y-3">
            <p className={bubble}>{m.text}</p>
            {m.products && <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{m.products.map((p) => (
              <div key={p.id} className="flex flex-col gap-2">
                <div className="flex-1"><PhotoCard photo={p.imageUrl} over={lang === 'en' ? p.categoryEn : p.category} title={pname(p, lang)} price={p.basePrice} detail={false} onClick={() => navigate('product', { id: p.id })} /></div>
                <Btn full size="sm" className="!min-h-11" onClick={() => navigate('studio', { productId: p.id })}>{tr('Personnaliser', 'Customize')}</Btn>
              </div>
            ))}</div>}
            <div className="flex flex-wrap gap-2.5">{m.go && <Btn onClick={m.go[1]}>{m.go[0]}</Btn>}{i === msgs.length - 1 && <Btn tone="outline" onClick={() => setMsgs([])}>{tr('Recommencer', 'Start over')}</Btn>}</div>
          </div>
        ))}
        {hearing && <p className="text-sm font-bold warn animate-pulse">{tr('Je vous écoute…', 'Listening…')}</p>}
      </Card>
      <form className="flex gap-2.5 mt-4" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr('Écrivez votre question', 'Type your question')} placeholder={tr('Écrivez votre question…', 'Type your question…')} className="!min-h-13" />
        {q.trim() ? <button type="submit" aria-label={tr('Envoyer', 'Send')} className="w-13 h-13 rounded-full bg-jeemko-navy text-white dark:bg-white dark:text-jeemko-navy inline-flex items-center justify-center shrink-0"><Send className="w-5 h-5" /></button> : <button type="button" onClick={mic} aria-pressed={hearing} aria-label={tr('Parler', 'Speak')} className="w-13 h-13 rounded-full bg-jeemko-yellow text-jeemko-navy inline-flex items-center justify-center shrink-0"><Mic className="w-5 h-5" /></button>}
      </form>
    </div>
  );
};

/* ---------------------------------------------------------------- C10, E02 */
export const FavoritesPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { favorites, findProduct } = useStore();
  const tr = useTr();
  const list = favorites.map(findProduct).filter((p): p is Product => !!p);
  if (!list.length) return <StateCard icon={Heart} title={tr('Aucun favori pour l’instant', 'No favorites yet')} text={tr('Touchez le cœur d’un objet pour le retrouver ici.', 'Tap the heart on an object to find it here.')}><Btn full size="lg" onClick={() => navigate('catalog')}>{tr('Parcourir le catalogue', 'Browse the catalog')}</Btn></StateCard>;
  return <div className={wrap}><PageHead title={tr('Mes favoris', 'My favorites')} /><div className="grid grid-cols-1 min-[26rem]:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">{list.map((p) => <ProductCard key={p.id} product={p} navigate={navigate} />)}</div></div>;
};

/* ---------------------------------------------------------------- C24, E11 */
export const NotificationsPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { notifications, markNotificationRead, markAllNotificationsRead, lang } = useStore();
  const tr = useTr();
  const list = notifications.filter((n) => n.audience === 'client');
  if (!list.length) return <StateCard icon={Bell} title={tr('Aucune notification', 'No notifications')} text={tr('Vos commandes et vos devis s’afficheront ici.', 'Your orders and quotes will appear here.')}><Btn full size="lg" onClick={() => navigate('account')}>{tr('Voir mon compte', 'See my account')}</Btn><Btn full size="lg" tone="outline" onClick={() => navigate('catalog')}>{tr('Parcourir le catalogue', 'Browse the catalog')}</Btn></StateCard>;
  return (
    <div className="max-w-[46rem] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <PageHead title="Notifications">{list.some((n) => !n.read) && <Btn tone="outline" onClick={() => markAllNotificationsRead('client')}>{tr('Tout marquer lu', 'Mark all as read')}</Btn>}</PageHead>
      <ul className="space-y-2.5">{list.map((n) => <li key={n.id}><button type="button" onClick={() => { markNotificationRead(n.id); if (n.link?.space === 'client') navigate(n.link.view as ClientView, n.link.entityId ? { code: n.link.entityId } : undefined); }} className={cx('w-full text-left surface border rounded-2xl p-4 flex gap-3.5', n.read ? 'line' : 'border-jeemko-yellow')}><span className={cx('w-2.5 h-2.5 rounded-full mt-1.5 shrink-0', n.read ? 'bg-slate-300 dark:bg-slate-600' : 'bg-jeemko-red')} /><span className="flex-1 min-w-0"><span className="block text-sm font-bold">{trData(n.title, lang)}</span><span className="block text-sm ink-2">{trData(n.message, lang)}</span></span><span className="text-xs ink-3 whitespace-nowrap">{trData(n.createdAt, lang)}</span></button></li>)}</ul>
    </div>
  );
};

/* ---------------------------------------------------------------- C25 */
export const HelpPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { settings } = useStore();
  const tr = useTr();
  const [open, setOpen] = useState(0);
  const pct = settings.depositPercent;
  const [z1, z2] = settings.deliveryZones;
  const qa: [string, string][] = [
    [tr(`Comment fonctionne l’acompte de ${pct} % ?`, `How does the ${pct}% deposit work?`), tr(`Un acompte de ${pct} % (arrondi aux 100 FCFA supérieurs) valide la commande et lance l’impression. Le solde est réglé à la livraison ou au retrait.`, `A ${pct}% deposit (rounded up to 100 FCFA) confirms the order and starts printing. The balance is paid on delivery or pickup.`)],
    [tr('Puis-je payer à la livraison ?', 'Can I pay on delivery?'), tr('Le solde se paie toujours à la livraison : espèces, Wave ou Orange Money. Si l’acompte ne passe pas, vous pouvez aussi choisir de tout payer à la livraison.', 'The balance is always paid on delivery: cash, Wave or Orange Money. If the deposit does not go through, you can also choose to pay everything on delivery.')],
    [tr('Quels fichiers 3D acceptez-vous ?', 'Which 3D files do you accept?'), tr(`Les fichiers .STL jusqu’à ${settings.limits.maxStlMb} Mo, compatibles avec notre plateau de ${settings.limits.buildPlate}.`, `.STL files up to ${settings.limits.maxStlMb} MB that fit our ${settings.limits.buildPlate} plate.`)],
    [tr('Quels sont les délais de fabrication ?', 'How long does it take?'), tr('Comptez 24 h à 72 h selon la taille et le volume de la pièce, à compter de la validation de la commande.', 'Allow 24 to 72 hours depending on size and volume, once the order is approved.')],
    [tr('Livrez-vous hors de Dakar ?', 'Do you deliver outside Dakar?'), tr(`Oui, dans tout le Sénégal par groupage (${formatFcfa(z2?.fee || 0)}). Dakar : ${formatFcfa(z1?.fee || 0)}. Retrait à Yeumbeul : gratuit.`, `Yes, across Senegal by group shipping (${formatFcfa(z2?.fee || 0)}). Dakar: ${formatFcfa(z1?.fee || 0)}. Pickup in Yeumbeul: free.`)],
  ];
  return (
    <div className="max-w-[46rem] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <PageHead title={tr('Aide & questions fréquentes', 'Help & frequent questions')}><Btn tone="outline" onClick={() => navigate('contact')}>{tr('Contacter l’atelier', 'Contact the workshop')}</Btn></PageHead>
      <div className="space-y-2.5">{qa.map(([q, a], i) => <Card key={q}><button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left font-bold text-[1rem]">{q}<ChevronDown className={cx('w-5 h-5 shrink-0 transition-transform', open === i && 'rotate-180')} /></button>{open === i && <p className="px-4 sm:px-5 pb-5 text-sm ink-2 leading-relaxed">{a}</p>}</Card>)}</div>
    </div>
  );
};

/* ---------------------------------------------------------------- C26 */
export const ContactPage: React.FC = () => {
  const { settings, accounts, currentAccountId } = useStore();
  const tr = useTr();
  const a = accounts.find((x) => x.id === currentAccountId);
  const [f, setF] = useState({ name: a?.name || '', phone: a?.phone || '', subject: 'Devis / information', message: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const hello = tr('Bonjour Jeemko Lab, j’ai une question.', 'Hello Jeemko Lab, I have a question.');
  const lines: [React.ElementType, string, React.ReactNode][] = [
    [MapPin, tr('Adresse atelier', 'Workshop address'), settings.pickupAddress],
    [Phone, tr('WhatsApp / Téléphone', 'WhatsApp / Phone'), <a key="p" href={`tel:+221${normalizePhone(settings.whatsappPhone)}`}>+221 {settings.whatsappPhone}</a>],
    [Mail, 'Email', <a key="m" href={`mailto:${settings.email}`}>{settings.email}</a>],
    [Clock, tr('Horaires atelier', 'Workshop hours'), tr('Lun – Sam : 9 h 00 – 19 h 00', 'Mon – Sat: 9 am – 7 pm')],
  ];
  return (
    <div className="max-w-[64rem] mx-auto px-4 sm:px-6 pt-8 pb-10">
      <Eyebrow className="accent">{tr('Atelier Dakar', 'Dakar workshop')}</Eyebrow>
      <PageHead title={tr('Contacter Jeemko Lab', 'Contact Jeemko Lab')} text={tr('Une question sur un objet, un fichier 3D ou une commande groupée ? Écrivez-nous directement.', 'A question about an object, a 3D file or a group order? Write to us directly.')} />
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <Card className="p-5 sm:p-6 space-y-4">{lines.map(([I, l, v]) => <div key={l} className="flex gap-3.5"><span className="w-10 h-10 rounded-xl soft border line accent flex items-center justify-center shrink-0"><I className="w-5 h-5" /></span><div className="min-w-0"><p className="text-xs ink-3">{l}</p><p className="text-sm font-bold break-words">{v}</p></div></div>)}<Btn full size="lg" tone="whatsapp" icon={MessageCircle} href={buildWhatsappUrl(settings.whatsappPhone, hello)}>{tr('Écrire sur WhatsApp', 'Write on WhatsApp')}</Btn></Card>
        <Card className="p-5 sm:p-6"><h2 className="font-display text-[1.1875rem] font-extrabold mb-4">{tr('Envoyer un message rapide', 'Send a quick message')}</h2>
          <form noValidate className="space-y-3.5" onSubmit={(e) => { e.preventDefault(); const x: Record<string, string> = {}; if (f.name.trim().length < 2) x.name = tr('Indiquez votre nom.', 'Enter your name.'); if (normalizePhone(f.phone).length !== 9) x.phone = tr('Le numéro doit avoir 9 chiffres.', 'The number must have 9 digits.'); if (!f.message.trim()) x.message = tr('Écrivez votre message.', 'Write your message.'); setErr(x); if (!Object.keys(x).length) window.open(buildWhatsappUrl(settings.whatsappPhone, `${f.subject}\n${f.message.trim()}\n\n${f.name.trim()} · ${f.phone.trim()}`), '_blank', 'noopener'); }}>
            <Field label={tr('Nom complet *', 'Full name *')} error={err.name}><Input autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label={tr('Téléphone / WhatsApp *', 'Phone / WhatsApp *')} error={err.phone}><Input type="tel" autoComplete="tel-national" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="77 000 00 00" /></Field>
            <Field label={tr('Sujet', 'Subject')}><Select value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}>{([['Devis / information', 'Quote / information'], ['Suivi de commande', 'Order tracking'], ['Commande groupée', 'Group order'], ['Autre', 'Other']]).map(([x, y]) => <option key={x} value={x}>{tr(x, y)}</option>)}</Select></Field>
            <Field label="Message *" error={err.message}><Textarea rows={4} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
            <Btn type="submit" full size="lg" icon={Send}>{tr('Envoyer sur WhatsApp', 'Send on WhatsApp')}</Btn>
          </form>
        </Card>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- C27 */
export const NotFoundPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const tr = useTr();
  return <StateCard icon={SearchX} title={tr('404 · Page introuvable', '404 · Page not found')} text={tr('Cette page n’existe pas ou n’est plus disponible.', 'This page does not exist or is no longer available.')}><Btn full size="lg" onClick={() => navigate('home')}>{tr('Accueil', 'Home')}</Btn></StateCard>;
};
