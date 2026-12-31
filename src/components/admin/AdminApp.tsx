import React, { useState } from 'react';
import { ArrowLeft, Bell, Box, ClipboardList, ExternalLink, FileBox, FileText, Globe, Grid3x3, Layers, LayoutDashboard, LoaderCircle, LogOut, Menu, MessageSquareHeart, Moon, Package, Settings, Sun, Truck, Users, WifiOff } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { AdminView, ClientView, NavigateAdmin } from '../../types/jeemko';
import { BrandMark, JeemkoTagSymbol } from '../shared/BrandMark';
import { Btn, Card, cx, Dialog, Field, Input, StateCard, useTr } from '../shared/ui';
import { useCounts } from './lib';
import { BoardOrListPage, DashboardPage, OrderPage } from './OrderPages';
import { DeliveriesPage, DeliveryPage, QuotePage, QuotesPage } from './RequestPages';
import { CatalogPage, FilamentPage, FilamentsPage, FilePage, FilesPage, PackEditPage, PacksPage, ProductEditPage, CreationsPage } from './StockPages';
import { ClientPage, ClientsPage, NotificationsPage, ReviewPage, ReviewsPage, SettingsPage } from './PeoplePages';

interface Props { view: AdminView; id: string; navigate: NavigateAdmin; goPublic: (v?: ClientView, p?: Record<string, string>) => void }

const PARENT: Partial<Record<AdminView, AdminView>> = {
  'order-detail': 'orders', 'quote-detail': 'quotes', 'delivery-detail': 'deliveries', 'product-edit': 'catalog', 'pack-edit': 'packs',
  'filament-detail': 'filaments', 'file-detail': 'files', 'client-detail': 'clients', 'review-detail': 'reviews',
};

/* ---------------------------------------------------------------- A01, A01b */
const Opening: React.FC = () => {
  const tr = useTr();
  return <div className="min-h-screen bg-jeemko-navy text-white flex flex-col items-center justify-center text-center px-6" role="status"><LoaderCircle className="w-14 h-14 animate-spin text-jeemko-yellow" /><h1 className="font-display text-[1.75rem] font-extrabold mt-5">{tr('Ouverture de l’atelier…', 'Opening the workshop…')}</h1><p className="text-[#DBE5F0] mt-1.5">{tr('Nous préparons le tableau de bord.', 'Getting the dashboard ready.')}</p></div>;
};
const Login: React.FC<{ goPublic: () => void }> = ({ goPublic }) => {
  const { signInAdmin, darkMode, setDarkMode, lang, setLang } = useStore();
  const tr = useTr();
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wait) return;
    if (!u.trim() || !p) return setErr(tr('Écrivez votre e-mail et votre mot de passe.', 'Enter your email and password.'));
    setWait(true);
    try {
      const r = await signInAdmin(u.trim(), p);
      if (r === 'ok') return;
      setErr(r === 'refus' ? tr('E-mail ou mot de passe incorrect.', 'Wrong email or password.') : tr('Ce compte n’a pas accès à l’atelier.', 'This account has no access to the workshop.'));
    } catch {
      setErr(tr('Connexion impossible. Vérifiez votre réseau, puis réessayez.', 'Cannot connect. Check your network, then try again.'));
    }
    setWait(false);
  };
  return (
    <div className="min-h-screen bg-jeemko-navy flex flex-col items-center justify-center px-4 py-10">
      <div className="absolute top-4 right-4 flex gap-2"><button type="button" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} aria-label={tr('Passer en anglais', 'Passer en français')} className="h-10 px-3 rounded-lg border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5"><Globe className="w-4 h-4" />{lang.toUpperCase()}</button><button type="button" onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? tr('Mode clair', 'Light mode') : tr('Mode sombre', 'Dark mode')} className="h-10 w-10 rounded-lg border border-white/25 text-white inline-flex items-center justify-center">{darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}</button></div>
      <BrandMark inverted subtitle={tr('Atelier', 'Workshop')} />
      <p className="text-sm text-[#DBE5F0] text-center mt-3 max-w-xs">{tr('Pilotage des commandes, devis, filaments et livraisons.', 'Manage orders, quotes, filaments and deliveries.')}</p>
      <Card className="w-full max-w-[25rem] p-6 mt-6">
        <h1 className="font-display text-[1.375rem] font-extrabold mb-4">{tr('Connexion atelier', 'Workshop sign-in')}</h1>
        <form noValidate className="space-y-4" onSubmit={(e) => void submit(e)}>
          <Field label="E-mail"><Input type="email" autoComplete="username" autoCapitalize="none" value={u} onChange={(e) => { setU(e.target.value); setErr(''); }} /></Field>
          <Field label={tr('Mot de passe', 'Password')} error={err}><Input type="password" autoComplete="current-password" value={p} onChange={(e) => { setP(e.target.value); setErr(''); }} /></Field>
          <Btn type="submit" full size="lg" busy={wait}>{tr('Se connecter', 'Sign in')}</Btn>
          <Btn full size="lg" tone="outline" icon={ArrowLeft} onClick={goPublic}>{tr('Retour au site public', 'Back to the public site')}</Btn>
        </form>
      </Card>
    </div>
  );
};

/* ---------------------------------------------------------------- Coquille */
const AdminApp: React.FC<Props> = ({ view, id, navigate, goPublic }) => {
  const { adminSession, adminReady, adminOffline, reloadOrders, signOutAdmin, darkMode, setDarkMode, lang, setLang } = useStore();
  const tr = useTr();
  const n = useCounts();
  const [ask, setAsk] = useState(false);
  if (adminSession === false) return <Login goPublic={() => goPublic()} />;
  if (!adminReady && adminOffline) return <StateCard icon={WifiOff} title={tr('Commandes inaccessibles', 'Orders unavailable')} text={tr('Vérifiez votre connexion, puis réessayez.', 'Check your connection, then try again.')}><Btn full size="lg" onClick={reloadOrders}>{tr('Réessayer', 'Try again')}</Btn><Btn full size="lg" tone="outline" onClick={signOutAdmin}>{tr('Se déconnecter', 'Sign out')}</Btn></StateCard>;
  if (!adminReady) return <Opening />;

  const active = PARENT[view] || view;
  const groups: [string, [AdminView, string, React.ElementType, number?][]][] = [
    ['', [['dashboard', tr('Tableau de bord', 'Dashboard'), LayoutDashboard]]],
    [tr('Commandes', 'Orders'), [['orders', tr('Commandes', 'Orders'), ClipboardList, n.orders], ['quotes', tr('Demandes et devis', 'Requests and quotes'), FileText, n.quotes], ['deliveries', tr('Livraisons', 'Deliveries'), Truck]]],
    [tr('Catalogue', 'Catalog'), [['catalog', tr('Catalogue', 'Catalog'), Grid3x3], ['packs', 'Packs', Package], ['creations', tr('Créations clients', 'Customer creations'), Box]]],
    [tr('Stock', 'Stock'), [['filaments', 'Filaments', Layers, n.filaments], ['files', tr('Fichiers 3D', '3D files'), FileBox]]],
    [tr('Clients', 'Customers'), [['clients', tr('Clients', 'Customers'), Users], ['reviews', tr('Avis clients', 'Reviews'), MessageSquareHeart, n.reviews]]],
    ['', [['settings', tr('Paramètres', 'Settings'), Settings]]],
  ];
  const titles = Object.fromEntries(groups.flatMap(([, l]) => l.map(([v, t]) => [v, t]))) as Partial<Record<AdminView, string>>;
  const title = titles[active] || (view === 'menu' ? tr('Menu de l’atelier', 'Workshop menu') : 'Notifications');
  const badge = (x: number | undefined, on: boolean) => (x ? <span className={cx('min-w-5 h-5 px-1.5 rounded-full text-[0.75rem] font-bold inline-flex items-center justify-center text-white tabular-nums', on ? 'bg-jeemko-navy' : 'bg-jeemko-red')}>{x}</span> : null);
  const top = 'h-9 rounded-lg border line-strong ink inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800';

  const page = () => {
    switch (view) {
      case 'orders': return <BoardOrListPage navigate={navigate} />;
      case 'order-detail': return <OrderPage key={id} code={id} navigate={navigate} openReceipt={(code) => goPublic('receipt', { code })} />;
      case 'quotes': return <QuotesPage navigate={navigate} />;
      case 'quote-detail': return <QuotePage key={id} code={id} navigate={navigate} />;
      case 'deliveries': return <DeliveriesPage navigate={navigate} />;
      case 'delivery-detail': return <DeliveryPage key={id} code={id} navigate={navigate} />;
      case 'catalog': return <CatalogPage navigate={navigate} />;
      case 'product-edit': return <ProductEditPage key={id} id={id} navigate={navigate} />;
      case 'packs': return <PacksPage navigate={navigate} />;
      case 'pack-edit': return <PackEditPage key={id} id={id} navigate={navigate} openPublic={(x) => goPublic('pack', { id: x })} />;
      case 'creations': return <CreationsPage />;
      case 'filaments': return <FilamentsPage navigate={navigate} />;
      case 'filament-detail': return <FilamentPage key={id} id={id} navigate={navigate} />;
      case 'files': return <FilesPage navigate={navigate} />;
      case 'file-detail': return <FilePage key={id} id={id} navigate={navigate} />;
      case 'clients': return <ClientsPage navigate={navigate} />;
      case 'client-detail': return <ClientPage key={id} phone={id} navigate={navigate} />;
      case 'reviews': return <ReviewsPage navigate={navigate} />;
      case 'review-detail': return <ReviewPage key={id} id={id} navigate={navigate} />;
      case 'notifications': return <NotificationsPage navigate={navigate} />;
      case 'settings': return <SettingsPage />;
      case 'menu': return (
        <div className="p-4 sm:p-6 max-w-[46rem] mx-auto">
          <h1 className="font-display text-[1.625rem] font-extrabold mb-4">{tr('Menu de l’atelier', 'Workshop menu')}</h1>
          {groups.map(([g, l], i) => <div key={i} className="mb-4">{g && <p className="text-xs font-bold uppercase tracking-wider ink-3 mb-2">{g}</p>}<Card className="overflow-hidden">{l.map(([v, t, I, x]) => <button key={v} type="button" onClick={() => navigate(v)} className="w-full min-h-13 px-4 flex items-center gap-3 text-sm font-bold border-b line last:border-b-0"><I className="w-5 h-5 accent" /><span className="flex-1 text-left">{t}</span>{badge(x, false)}</button>)}</Card></div>)}
          <div className="flex flex-col gap-2.5"><Btn full tone="outline" icon={ExternalLink} onClick={() => goPublic()}>{tr('Voir le site public', 'See the public site')}</Btn><Btn full tone="danger" icon={LogOut} onClick={() => setAsk(true)}>{tr('Se déconnecter', 'Sign out')}</Btn></div>
        </div>
      );
      default: return <DashboardPage navigate={navigate} />;
    }
  };

  const Head = ['orders', 'deliveries', 'catalog', 'clients', 'settings'].includes(view) ? 'h1' : 'p';
  return (
    <div className="min-h-screen bg-[#F1F4F9] dark:bg-[#080E17] ink lg:pl-60">
      <aside className="no-print hidden lg:flex fixed inset-y-0 left-0 w-60 bg-jeemko-navy text-white flex-col dark:border-r dark:border-slate-800">
        <button type="button" onClick={() => navigate('dashboard')} className="h-16 px-5 flex items-center border-b border-white/10 shrink-0" aria-label={tr('Tableau de bord', 'Dashboard')}><BrandMark inverted subtitle="Atelier · admin" /></button>
        <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label={tr('Atelier', 'Workshop')}>
          {groups.map(([g, l], i) => <div key={i} className="mb-2">{g && <p className="px-3 pt-1.5 pb-1.5 text-[0.75rem] font-bold uppercase tracking-wide text-[#AEBACB]">{g}</p>}{l.map(([v, t, I, x]) => <button key={v} type="button" onClick={() => navigate(v)} aria-current={active === v ? 'page' : undefined} className={cx('w-full min-h-10 px-3 rounded-xl flex items-center gap-2.5 text-[0.8125rem] font-semibold', active === v ? 'bg-jeemko-yellow text-jeemko-navy font-bold' : 'text-white hover:bg-white/10')}><I className="w-[1.125rem] h-[1.125rem] shrink-0" /><span className="flex-1 text-left truncate">{t}</span>{badge(x, active === v)}</button>)}</div>)}
        </nav>
        <div className="p-3 border-t border-white/10"><button type="button" onClick={() => goPublic()} className="w-full min-h-10 px-3 rounded-xl flex items-center gap-3 text-sm hover:bg-white/10"><ExternalLink className="w-4 h-4" />{tr('Voir le site public', 'See the public site')}</button><button type="button" onClick={() => setAsk(true)} className="w-full min-h-10 px-3 rounded-xl flex items-center gap-3 text-sm text-[#FF8A80] hover:bg-white/10"><LogOut className="w-4 h-4" />{tr('Se déconnecter', 'Sign out')}</button></div>
      </aside>

      <header className="no-print sticky top-0 z-30 h-16 surface border-b line px-4 sm:px-6 flex items-center gap-3">
        <button type="button" onClick={() => navigate('dashboard')} className="lg:hidden shrink-0" aria-label={tr('Tableau de bord', 'Dashboard')}><JeemkoTagSymbol mode={darkMode ? 'dark' : 'light'} px={32} /></button>
        <Head className="flex-1 font-display font-extrabold text-[0.8125rem] min-[26rem]:text-[1.0625rem] truncate">{title}</Head>
        <button type="button" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} aria-label={tr('Passer en anglais', 'Passer en français')} className={cx(top, 'px-2.5 gap-1.5 text-xs font-bold')}><Globe className="w-4 h-4 hidden sm:block" />{lang.toUpperCase()}</button>
        <button type="button" onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? tr('Mode clair', 'Light mode') : tr('Mode sombre', 'Dark mode')} className={cx(top, 'w-9')}>{darkMode ? <Sun className="w-4 h-4 text-jeemko-yellow" /> : <Moon className="w-4 h-4" />}</button>
        <button type="button" onClick={() => navigate('notifications')} aria-label={`Notifications (${n.unread})`} className={cx(top, 'w-9 relative')}><Bell className="w-4 h-4" />{n.unread > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-jeemko-red text-white text-[0.6875rem] font-bold flex items-center justify-center">{n.unread}</span>}</button>
        <button type="button" onClick={() => navigate('menu')} aria-label={tr('Ouvrir le menu', 'Open menu')} className={cx(top, 'w-9 lg:hidden')}><Menu className="w-5 h-5" /></button>
      </header>

      <main className="pb-24 lg:pb-8">{adminOffline && <p role="status" className="m-4 sm:mx-6 mb-0 rounded-xl border border-jeemko-red/40 bg-red-50 dark:bg-red-950/40 accent text-sm font-bold px-4 py-3">{tr('Connexion perdue : les nouvelles commandes n’arrivent plus. Nouvel essai automatique.', 'Connection lost: new orders are not coming in. Retrying automatically.')}</p>}<div key={`${view}-${id}`} className="animate-jeemko-page">{page()}</div></main>

      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-jeemko-navy text-white grid grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)] border-t border-white/10" aria-label={tr('Navigation de l’atelier', 'Workshop navigation')}>
        {([['dashboard', tr('Tableau', 'Board'), LayoutDashboard, 0], ['orders', tr('Commandes', 'Orders'), ClipboardList, n.orders], ['quotes', tr('Demandes', 'Requests'), FileText, n.quotes], ['catalog', tr('Catalogue', 'Catalog'), Grid3x3, 0], ['settings', tr('Réglages', 'Settings'), Settings, 0]] as [AdminView, string, React.ElementType, number][]).map(([v, l, I, x]) => <button key={v} type="button" onClick={() => navigate(v)} aria-current={active === v ? 'page' : undefined} className={cx('h-16 flex flex-col items-center justify-center gap-1 text-[0.75rem] font-semibold', active === v ? 'text-jeemko-yellow' : 'text-[#DBE5F0]')}><span className="relative"><I className="w-[1.375rem] h-[1.375rem]" />{x > 0 && <span className="absolute -top-1.5 -right-2.5 min-w-[1.0625rem] h-[1.0625rem] px-1 rounded-full bg-jeemko-red text-white text-[0.6875rem] font-bold flex items-center justify-center">{x}</span>}</span>{l}</button>)}
      </nav>

      <Dialog open={ask} onClose={() => setAsk(false)} icon={LogOut} title={tr('Se déconnecter ?', 'Sign out?')} text={tr('Les commandes restent enregistrées sur le serveur.', 'Orders stay saved on the server.')}><Btn full onClick={() => { setAsk(false); signOutAdmin(); }}>{tr('Se déconnecter', 'Sign out')}</Btn><Btn full tone="outline" onClick={() => setAsk(false)}>{tr('Rester connecté', 'Stay signed in')}</Btn></Dialog>
    </div>
  );
};
export default AdminApp;
