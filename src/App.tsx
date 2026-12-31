import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import type { AdminView, ClientView, Navigate, NavigateAdmin } from './types/jeemko';
import { ToastContainer } from './components/shared/ToastContainer';
import { ClientLayout } from './components/client/ClientLayout';
import { HomePage } from './components/client/HomePage';
import { CatalogPage, ProductPage, SearchPage } from './components/client/CatalogPages';
import { AssistantPage, BusinessPage, ContactPage, FavoritesPage, GalleryPage, HelpPage, NotFoundPage, NotificationsPage, WelcomePage } from './components/client/InfoPages';
import { PackBuilderPage, PackPage, PacksPage } from './components/client/PackPages';
import { CustomPage } from './components/client/CustomPage';
import { CartPage, ConfirmationPage, DeliveryPage, PaymentPage, PaymentStatePage, ReceiptPage } from './components/client/CheckoutPages';
import { MyOrderPage, MyQuotePage, QuoteDetailPage, TrackDetailPage, TrackSearchPage } from './components/client/TrackingPages';
import { AccountCodePage, AccountCreatePage, AccountInfoPage, AccountPage, AccountReadyPage, CreationPage, CreationsPage, LoginPage } from './components/client/AccountPages';

const StudioPage = lazy(() => import('./components/client/StudioPages').then((m) => ({ default: m.StudioPage })));
const ReviewCreationPage = lazy(() => import('./components/client/StudioPages').then((m) => ({ default: m.ReviewCreationPage })));
const IntroAnimation = lazy(() => import('./components/shared/IntroAnimation').then((m) => ({ default: m.IntroAnimation })));
const AdminApp = lazy(() => import('./components/admin/AdminApp'));

/** Adresse de chaque page. « :x » est rangé dans les paramètres sous le nom x. */
const CLIENT: Record<Exclude<ClientView, 'not-found'>, string> = {
  home: '', welcome: 'bienvenue', search: 'recherche', catalog: 'catalogue', product: 'produit/:id',
  studio: 'studio', 'review-creation': 'verifier', custom: 'sur-mesure', gallery: 'realisations', business: 'entreprises',
  packs: 'packs', pack: 'packs/:id', 'pack-builder': 'packs/:id/composer', assistant: 'assistant', favorites: 'favoris',
  cart: 'panier', delivery: 'livraison', payment: 'paiement', 'payment-state': 'paiement/:state',
  confirmation: 'confirmation/:code', receipt: 'recu/:code', 'track-search': 'suivi', 'track-detail': 'suivi/:code', 'quote-detail': 'devis/:code',
  account: 'compte', login: 'connexion', 'account-create': 'compte/creer', 'account-code': 'compte/code-oublie', 'account-ready': 'compte/pret', 'account-info': 'compte/informations',
  'my-order': 'compte/commandes/:code', 'my-quote': 'compte/devis/:code', creations: 'creations', creation: 'creations/:id',
  notifications: 'notifications', help: 'aide', contact: 'contact',
};
const ADMIN: Record<AdminView, string> = {
  dashboard: '', menu: 'menu', orders: 'commandes', 'order-detail': 'commandes/:id', quotes: 'demandes', 'quote-detail': 'demandes/:id',
  deliveries: 'livraisons', 'delivery-detail': 'livraisons/:id', catalog: 'catalogue', 'product-edit': 'catalogue/:id', packs: 'packs', 'pack-edit': 'packs/:id',
  creations: 'creations', filaments: 'filaments', 'filament-detail': 'filaments/:id', files: 'fichiers', 'file-detail': 'fichiers/:id',
  clients: 'clients', 'client-detail': 'clients/:id', reviews: 'avis', 'review-detail': 'avis/:id', notifications: 'notifications', settings: 'reglages',
};

function match<V extends string>(table: Record<string, string>, segs: string[]): { view: V; params: Record<string, string> } | null {
  let best: { view: V; params: Record<string, string>; vars: number } | null = null;
  for (const [view, pattern] of Object.entries(table)) {
    const p = pattern.split('/').filter(Boolean);
    if (p.length !== segs.length) continue;
    const params: Record<string, string> = {};
    if (p.every((x, i) => (x.startsWith(':') ? ((params[x.slice(1)] = segs[i]), true) : x === segs[i]))) {
      const vars = Object.keys(params).length;
      if (!best || vars < best.vars) best = { view: view as V, params, vars };
    }
  }
  return best;
}
const fill = (pattern: string, params: Record<string, string>) => {
  const rest = { ...params };
  const path = pattern.replace(/:(\w+)/g, (_, k: string) => { const v = rest[k] || ''; delete rest[k]; return encodeURIComponent(v); });
  const q = new URLSearchParams(Object.entries(rest).filter(([, v]) => v)).toString();
  return path + (q ? `?${q}` : '');
};

interface Route { space: 'client' | 'admin'; view: string; params: Record<string, string> }
function parseHash(): Route {
  const [path, query] = window.location.hash.replace(/^#\/?/, '').split('?');
  const segs = path.split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const q = Object.fromEntries(new URLSearchParams(query || ''));
  if (segs[0] === 'atelier') {
    const m = match<AdminView>(ADMIN, segs.slice(1));
    return { space: 'admin', view: m?.view || 'dashboard', params: { ...q, ...m?.params } };
  }
  const m = match<ClientView>(CLIENT, segs);
  return { space: 'client', view: m?.view || 'not-found', params: { ...q, ...m?.params } };
}

const INTRO_KEY = 'jeemko_intro_v2';
const Loading = () => <div className="max-w-[79rem] mx-auto px-4 sm:px-6 pt-8 grid lg:grid-cols-[1.42fr_1fr] gap-6" role="status" aria-label="…"><div className="aspect-[4/3] rounded-2xl animate-jeemko-shimmer bg-slate-200 dark:bg-slate-800" /><div className="h-72 rounded-2xl animate-jeemko-shimmer bg-slate-200 dark:bg-slate-800" /></div>;

const AppContent: React.FC = () => {
  const { lang, findProduct } = useStore();
  const [route, setRoute] = useState<Route>(parseHash);
  const [intro, setIntro] = useState(() => {
    try {
      return parseHash().view === 'home' && parseHash().space === 'client' && localStorage.getItem(INTRO_KEY) !== '1';
    } catch { return false; }
  });

  useEffect(() => {
    const on = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const go = useCallback((hash: string) => {
    if (window.location.hash === hash) { setRoute(parseHash()); window.scrollTo(0, 0); } else window.location.hash = hash;
  }, []);
  const navigate: Navigate = useCallback((view, params = {}) => go(`#/${view === 'not-found' ? '404' : fill(CLIENT[view], params)}`), [go]);
  const navigateAdmin: NavigateAdmin = useCallback((view, id) => go(`#/atelier${ADMIN[view] ? `/${fill(ADMIN[view], id ? { id } : {})}` : ''}`), [go]);
  const endIntro = useCallback(() => {
    try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* stockage bloqué */ }
    setIntro(false);
    navigate('welcome');
  }, [navigate]);

  useEffect(() => {
    document.title = route.space === 'admin' ? 'Atelier · Jeemko Lab' : lang === 'en' ? 'Jeemko Lab · 3D printing in Dakar' : 'Jeemko Lab · Impression 3D à Dakar';
  }, [route.space, lang]);

  const p = route.params;
  const key = useMemo(() => JSON.stringify([route.view, route.params]), [route]);

  if (route.space === 'admin') {
    return <><Suspense fallback={<Loading />}><AdminApp view={route.view as AdminView} id={p.id || ''} navigate={navigateAdmin} goPublic={(v?: ClientView, x?: Record<string, string>) => navigate(v || 'home', x)} /></Suspense><ToastContainer /></>;
  }

  const view = route.view as ClientView;
  const page = (): React.ReactNode => {
    switch (view) {
      case 'home': return <HomePage navigate={navigate} />;
      case 'welcome': return <WelcomePage navigate={navigate} />;
      case 'search': return <SearchPage navigate={navigate} />;
      case 'catalog': return <CatalogPage universe={p.universe} price={p.price} navigate={navigate} />;
      case 'product': { const x = findProduct(p.id); return !x || !x.visible ? <NotFoundPage navigate={navigate} /> : x.isPack ? <PackPage id={x.id} navigate={navigate} /> : <ProductPage id={x.id} navigate={navigate} />; }
      case 'studio': return <StudioPage params={p} navigate={navigate} />;
      case 'review-creation': return <ReviewCreationPage navigate={navigate} />;
      case 'custom': return <CustomPage params={p} navigate={navigate} />;
      case 'gallery': return <GalleryPage navigate={navigate} />;
      case 'business': return <BusinessPage navigate={navigate} />;
      case 'packs': return <PacksPage navigate={navigate} />;
      case 'pack': return <PackPage id={p.id} navigate={navigate} />;
      case 'pack-builder': return <PackBuilderPage id={p.id} navigate={navigate} />;
      case 'assistant': return <AssistantPage navigate={navigate} />;
      case 'favorites': return <FavoritesPage navigate={navigate} />;
      case 'cart': return <CartPage navigate={navigate} />;
      case 'delivery': return <DeliveryPage navigate={navigate} />;
      case 'payment': return <PaymentPage orderCode={p.commande} navigate={navigate} />;
      case 'payment-state': return <PaymentStatePage params={p} navigate={navigate} />;
      case 'confirmation': return <ConfirmationPage code={p.code} navigate={navigate} />;
      case 'receipt': return <ReceiptPage code={p.code} navigate={navigate} />;
      case 'track-search': return <TrackSearchPage navigate={navigate} />;
      case 'track-detail': return <TrackDetailPage code={p.code} navigate={navigate} />;
      case 'quote-detail': return <QuoteDetailPage code={p.code} navigate={navigate} />;
      case 'account': return <AccountPage navigate={navigate} />;
      case 'login': return <LoginPage navigate={navigate} />;
      case 'account-create': return <AccountCreatePage navigate={navigate} />;
      case 'account-code': return <AccountCodePage navigate={navigate} />;
      case 'account-ready': return <AccountReadyPage navigate={navigate} />;
      case 'account-info': return <AccountInfoPage navigate={navigate} />;
      case 'my-order': return <MyOrderPage code={p.code} navigate={navigate} />;
      case 'my-quote': return <MyQuotePage code={p.code} navigate={navigate} />;
      case 'creations': return <CreationsPage navigate={navigate} />;
      case 'creation': return <CreationPage id={p.id} navigate={navigate} />;
      case 'notifications': return <NotificationsPage navigate={navigate} />;
      case 'help': return <HelpPage navigate={navigate} />;
      case 'contact': return <ContactPage />;
      default: return <NotFoundPage navigate={navigate} />;
    }
  };

  return (
    <>
      <ClientLayout currentView={view} navigate={navigate}>
        <Suspense fallback={<Loading />}><React.Fragment key={key}>{page()}</React.Fragment></Suspense>
      </ClientLayout>
      {intro && <Suspense fallback={<div className="fixed inset-0 z-[100] bg-jeemko-navy" />}><IntroAnimation lang={lang} onFinish={endIntro} /></Suspense>}
      <ToastContainer />
    </>
  );
};

export default function App() {
  return <StoreProvider><AppContent /></StoreProvider>;
}
