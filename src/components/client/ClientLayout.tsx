import React, { useEffect, useState } from 'react';
import { Bell, Box, Grid, Globe, Heart, HelpCircle, Home, Menu, MessageCircle, Mic, Moon, PackageSearch, Search, Sparkles, Sun, User, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { ClientView, Navigate } from '../../types/jeemko';
import { buildWhatsappUrl } from '../../utils/format';
import { BrandMark, JeemkoTagSymbol } from '../shared/BrandMark';
import { BrandMotif } from '../shared/BrandMotif';
import { CartIcon } from '../shared/CartIcon';
import { PaymentBadge } from '../shared/PaymentBadges';
import { Btn, cx, useTr } from '../shared/ui';

interface Props {
  currentView: ClientView;
  navigate: Navigate;
  children: React.ReactNode;
}

const ACTIVE: Partial<Record<ClientView, ClientView[]>> = {
  catalog: ['catalog', 'product', 'packs', 'pack', 'pack-builder', 'search'],
  studio: ['studio', 'review-creation'],
  custom: ['custom', 'business'],
  'track-search': ['track-search', 'track-detail', 'quote-detail', 'my-order', 'my-quote'],
  account: ['account', 'login', 'account-create', 'account-code', 'account-ready', 'account-info', 'creations', 'creation'],
  cart: ['cart', 'delivery', 'payment', 'payment-state'],
};
const COMPACT: ClientView[] = ['delivery', 'payment', 'payment-state'];
const BARE: ClientView[] = ['welcome', 'login'];

const Dot: React.FC<{ n: number; tone?: 'red' | 'navy' }> = ({ n, tone = 'red' }) =>
  n > 0 ? (
    <span className={cx('absolute -top-1 -right-1 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full text-white text-[0.6875rem] font-bold flex items-center justify-center tabular-nums', tone === 'red' ? 'bg-jeemko-red' : 'bg-jeemko-navy ring-2 ring-white dark:ring-jeemko-navy')}>{n}</span>
  ) : null;

export const ClientLayout: React.FC<Props> = ({ currentView, navigate, children }) => {
  const { cart, favorites, notifications, settings, darkMode, setDarkMode, lang, setLang, currentAccountId, accounts } = useStore();
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const unread = notifications.filter((n) => n.audience === 'client' && !n.read).length;
  const account = accounts.find((a) => a.id === currentAccountId);
  const isOn = (v: ClientView) => (ACTIVE[v] || [v]).includes(currentView);
  const go = (v: ClientView, p?: Record<string, string>) => {
    setOpen(false);
    navigate(v, p);
  };
  const wa = (m: string) => buildWhatsappUrl(settings.whatsappPhone, m);
  const waHello = tr('Bonjour Jeemko Lab, j’ai une question pour une impression 3D.', 'Hello Jeemko Lab, I have a question about a 3D print.');

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [open]);

  if (BARE.includes(currentView)) return <main className="min-h-screen bg-jeemko-ice dark:bg-[#080E17] ink">{children}</main>;

  const nav: [ClientView, string][] = [
    ['home', tr('Accueil', 'Home')],
    ['catalog', tr('Catalogue', 'Catalog')],
    ['studio', tr('Studio 3D', '3D Studio')],
    ['custom', tr('Sur mesure', 'Custom')],
    ['track-search', tr('Suivre', 'Track')],
  ];
  const iconBtn = 'relative items-center justify-center w-9 h-9 rounded-lg ink-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0';
  const boxed = 'items-center justify-center h-9 rounded-lg border line-strong ink hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0';
  const langLabel = tr('Passer en anglais', 'Passer en français');
  const themeLabel = darkMode ? tr('Mode clair', 'Light mode') : tr('Mode sombre', 'Dark mode');
  const seg = 'flex-1 min-h-10 rounded-lg inline-flex items-center justify-center gap-1.5 text-sm font-bold transition-colors';
  const segOn = 'bg-jeemko-yellow text-jeemko-navy shadow-sm';
  const footLink = 'min-h-7 text-left hover:text-jeemko-yellow transition-colors';

  return (
    <div className="min-h-screen flex flex-col bg-jeemko-ice dark:bg-[#080E17] ink">
      <header className="no-print sticky top-0 z-40 h-16 bg-white/95 dark:bg-jeemko-navy/95 border-b border-jeemko-stone/80 dark:border-slate-800 backdrop-blur-sm">
        <div className="max-w-[88rem] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-2">
          <button type="button" onClick={() => go('home')} className="jeemko-tag-interactive flex items-center shrink-0 rounded-lg min-h-11" aria-label={tr('Accueil Jeemko Lab', 'Jeemko Lab home')}>
            <span className="sm:hidden"><BrandMark size="sm" /></span>
            <span className="hidden sm:inline-flex"><BrandMark subtitle={tr('Fabriquer autrement', 'Craft differently')} /></span>
          </button>

          <nav className="hidden lg:flex items-center gap-1 xl:gap-3" aria-label={tr('Navigation principale', 'Main navigation')}>
            {nav.map(([v, label]) => (
              <button key={v} type="button" onClick={() => go(v)} aria-current={isOn(v) ? 'page' : undefined} className={cx('relative px-2.5 py-2 text-sm font-semibold whitespace-nowrap rounded-lg transition-colors', isOn(v) ? 'text-jeemko-navy dark:text-jeemko-yellow' : 'ink-2 hover:bg-slate-100/80 dark:hover:bg-slate-800/70')}>
                {label}
                {isOn(v) && <span aria-hidden="true" className="absolute inset-x-2.5 bottom-0.5 h-[2.5px] rounded-full bg-jeemko-yellow" />}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => go('search')} className={cx(iconBtn, 'hidden md:inline-flex')} aria-label={tr('Rechercher', 'Search')}><Search className="w-[1.125rem] h-[1.125rem]" /></button>
            <button type="button" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} className={cx(boxed, 'inline-flex gap-1.5 px-2.5 text-xs font-bold')} aria-label={langLabel} title={langLabel}><Globe className="w-4 h-4 hidden sm:inline" />{lang.toUpperCase()}</button>
            <button type="button" onClick={() => setDarkMode(!darkMode)} className={cx(boxed, 'inline-flex w-9')} aria-label={themeLabel} title={themeLabel}>{darkMode ? <Sun className="w-4 h-4 text-jeemko-yellow" /> : <Moon className="w-4 h-4" />}</button>
            <button type="button" onClick={() => go('notifications')} className={cx(iconBtn, 'hidden sm:inline-flex')} aria-label={`Notifications (${unread})`}><Bell className="w-[1.125rem] h-[1.125rem]" /><Dot n={unread} /></button>
            <button type="button" onClick={() => go('favorites')} className={cx(iconBtn, 'hidden sm:inline-flex')} aria-label={`${tr('Favoris', 'Favorites')} (${favorites.length})`}><Heart className={cx('w-[1.125rem] h-[1.125rem]', favorites.length > 0 && 'text-[#E11D48]')} /><Dot n={favorites.length} /></button>
            <button type="button" onClick={() => go('account')} className="hidden xl:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg text-xs font-semibold ink-2 hover:bg-slate-100 dark:hover:bg-slate-800"><User className="w-4 h-4" />{account ? account.name.split(' ')[0] : tr('Compte', 'Account')}</button>
            <button type="button" onClick={() => go('cart')} className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-jeemko-yellow hover:bg-jeemko-yellow-hover text-jeemko-navy active:scale-95" aria-label={`${tr('Panier', 'Cart')} (${cartCount})`}><CartIcon className="w-5 h-5" /><Dot n={cartCount} tone="navy" /></button>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 ink border line-strong" aria-label={tr('Ouvrir le menu', 'Open menu')}><Menu className="w-5 h-5" /></button>
          </div>
        </div>
      </header>

      <main className={cx('flex-1', !COMPACT.includes(currentView) && 'pb-2')}>
        <div key={currentView} className="animate-jeemko-page">{children}</div>
      </main>

      {COMPACT.includes(currentView) ? (
        <footer className="no-print bg-jeemko-navy py-5 pb-24 lg:pb-5 flex justify-center px-4">
          <Btn tone="whatsapp" size="lg" icon={MessageCircle} href={wa(waHello)} className="min-w-[17.75rem]">{tr('Discuter sur WhatsApp', 'Chat on WhatsApp')}</Btn>
        </footer>
      ) : (
        <footer className="no-print relative overflow-hidden bg-jeemko-navy text-[#DEE6EF] mt-10 pb-16 lg:pb-0">
          <div className="absolute inset-0 pointer-events-none"><BrandMotif pattern="outline" tone="dark" opacity={0.7} /></div>
          <div className="relative max-w-[78rem] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-9">
            <div className="space-y-3">
              <BrandMark inverted subtitle={tr('Fabriquer autrement', 'Craft differently')} />
              <p className="text-sm leading-relaxed max-w-xs">{tr('Atelier d’impression 3D sur mesure à Dakar. Objets personnalisés, fichiers 3D et commandes pour entreprises et écoles.', 'Custom 3D printing workshop in Dakar. Personalized objects, 3D files and orders for companies and schools.')}</p>
              <p className="text-xs tabular-nums">{settings.pickupAddress} · +221 {settings.whatsappPhone}</p>
            </div>
            <div>
              <h2 className="font-display text-white font-semibold text-sm mb-2.5">{tr('Boutique & création', 'Shop & create')}</h2>
              <ul className="text-sm">
                <li><button type="button" className={footLink} onClick={() => go('catalog')}>{tr('Catalogue', 'Catalog')}</button></li>
                <li><button type="button" className={footLink} onClick={() => go('studio')}>{tr('Studio 3D', '3D Studio')}</button></li>
                <li><button type="button" className={footLink} onClick={() => go('custom', { tab: 'stl' })}>{tr('Importer un fichier 3D', 'Upload a 3D file')}</button></li>
                <li><button type="button" className={footLink} onClick={() => go('custom', { tab: 'photo' })}>{tr('Partir d’une photo', 'Start from a photo')}</button></li>
              </ul>
            </div>
            <div>
              <h2 className="font-display text-white font-semibold text-sm mb-2.5">{tr('Aide & suivi', 'Help & tracking')}</h2>
              <ul className="text-sm">
                <li><button type="button" className={footLink} onClick={() => go('track-search')}>{tr('Suivre ma commande', 'Track my order')}</button></li>
                <li><button type="button" className={footLink} onClick={() => go('help')}>{tr('FAQ & livraison', 'FAQ & delivery')}</button></li>
                <li><button type="button" className={footLink} onClick={() => go('contact')}>{tr('Contact atelier', 'Contact the workshop')}</button></li>
                <li><button type="button" className={footLink} onClick={() => go('account')}>{tr('Compte', 'Account')}</button></li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="font-display text-white font-semibold text-sm">{tr('Une question rapide ?', 'A quick question?')}</h2>
              <p className="text-sm">{tr('Écrivez directement à l’atelier pour un devis, un délai ou un fichier.', 'Write to the workshop for a quote, a lead time or a file.')}</p>
              <Btn tone="whatsapp" icon={MessageCircle} href={wa(waHello)}>{tr('Discuter sur WhatsApp', 'Chat on WhatsApp')}</Btn>
              <p className="text-xs"><a href={`mailto:${settings.email}`} className="hover:text-jeemko-yellow">{settings.email}</a></p>
              <div className="flex gap-2"><PaymentBadge method="wave" size="sm" /><PaymentBadge method="orange_money" size="sm" /><PaymentBadge method="card_soon" size="sm" /></div>
            </div>
          </div>
          <div className="relative border-t border-slate-800 py-4 px-4 lg:px-44 text-center text-xs text-[#BECADA]">
            © 2026 {settings.displayName} · {settings.pickupAddress} · {tr('Acomptes vérifiés à la main par l’atelier.', 'Deposits checked by hand by the workshop.')}
          </div>
        </footer>
      )}

      {!COMPACT.includes(currentView) && (
        <a href={wa(waHello)} target="_blank" rel="noreferrer" className="no-print hidden lg:inline-flex fixed bottom-6 left-6 z-30 items-center gap-2 px-4 h-10 rounded-full bg-[#00855C] hover:bg-jeemko-green text-white text-sm font-semibold shadow-lg"><MessageCircle className="w-[1.125rem] h-[1.125rem]" />WhatsApp</a>
      )}

      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 surface border-t line grid grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)]" aria-label={tr('Navigation mobile', 'Mobile navigation')}>
        {([
          ['home', tr('Accueil', 'Home'), Home, 0],
          ['catalog', tr('Catalogue', 'Catalog'), Grid, 0],
          ['studio', 'Studio', Box, 0],
          ['track-search', tr('Suivi', 'Track'), PackageSearch, 0],
          ['cart', tr('Panier', 'Cart'), CartIcon, cartCount],
        ] as [ClientView, string, React.ElementType, number][]).map(([v, label, I, n]) => (
          <button key={v} type="button" onClick={() => go(v)} aria-current={isOn(v) ? 'page' : undefined} className={cx('h-16 flex flex-col items-center justify-center gap-1 text-[0.75rem] font-semibold', isOn(v) ? 'text-jeemko-red dark:text-jeemko-yellow' : 'ink-3')}>
            <span className="relative"><I className="w-[1.375rem] h-[1.375rem]" />
              {n > 0 && <span className="absolute -top-1.5 -right-2.5 min-w-[1.0625rem] h-[1.0625rem] px-1 rounded-full bg-jeemko-yellow text-jeemko-navy text-[0.6875rem] font-bold flex items-center justify-center">{n}</span>}
            </span>
            {label}
          </button>
        ))}
      </nav>

      {open && (
        <div className="no-print fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-jeemko-navy/60" onClick={() => setOpen(false)} aria-label={tr('Fermer le menu', 'Close menu')} />
          <div className="relative w-full max-w-[20rem] h-full surface shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 h-16 border-b line shrink-0">
              <JeemkoTagSymbol mode={darkMode ? 'dark' : 'light'} px={34} />
              <span className="font-display font-bold">Menu</span>
              <button type="button" autoFocus onClick={() => setOpen(false)} className="w-10 h-10 rounded-lg inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={tr('Fermer', 'Close')}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {([
                ['home', tr('Accueil', 'Home'), Home],
                ['catalog', tr('Catalogue', 'Catalog'), Grid],
                ['studio', tr('Studio 3D', '3D Studio'), Box],
                ['custom', tr('Sur mesure', 'Custom'), Sparkles],
                ['track-search', tr('Suivre ma commande', 'Track my order'), PackageSearch],
                ['assistant', tr('Demander à l’assistant', 'Ask the assistant'), Mic],
                ['favorites', `${tr('Favoris', 'Favorites')} (${favorites.length})`, Heart],
                ['account', account ? account.name : tr('Compte', 'Account'), User],
                ['notifications', `Notifications (${unread})`, Bell],
                ['help', tr('Aide & FAQ', 'Help & FAQ'), HelpCircle],
                ['contact', 'Contact', MessageCircle],
              ] as [ClientView, string, React.ElementType][]).map(([v, label, I]) => (
                <button key={v} type="button" onClick={() => go(v)} className={cx('w-full flex items-center gap-3 px-3.5 min-h-11 rounded-xl text-sm font-semibold', isOn(v) ? 'bg-jeemko-navy text-white dark:bg-jeemko-yellow dark:text-jeemko-navy' : 'ink-2 hover:bg-slate-100 dark:hover:bg-slate-800')}><I className="w-[1.125rem] h-[1.125rem] shrink-0" />{label}</button>
              ))}
              <div className="pt-4 mt-3 border-t line flex gap-2">
                <div role="group" aria-label={tr('Thème', 'Theme')} className="flex-1 flex p-1 rounded-xl soft border line">
                  {([[false, tr('Clair', 'Light'), Sun], [true, tr('Sombre', 'Dark'), Moon]] as [boolean, string, React.ElementType][]).map(([v, l, I]) => <button key={l} type="button" aria-pressed={darkMode === v} onClick={() => setDarkMode(v)} className={cx(seg, darkMode === v ? segOn : 'ink-2')}><I className="w-4 h-4" />{l}</button>)}
                </div>
                <div role="group" aria-label={tr('Langue', 'Language')} className="flex p-1 rounded-xl soft border line">
                  {(['fr', 'en'] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} aria-label={l === 'fr' ? 'Français' : 'English'} onClick={() => setLang(l)} className={cx(seg, 'px-3', lang === l ? segOn : 'ink-2')}>{l.toUpperCase()}</button>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
