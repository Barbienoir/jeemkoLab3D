import React, { useState } from 'react';
import { Heart, Palette, ZoomIn } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { hasSizes, photoFor } from '../../data/collection';
import type { GalleryItem } from '../../data/collection';
import type { CartItem, CustomizationConfig, FilamentColor, Navigate, Product, ProductSize } from '../../types/jeemko';
import { formatFcfa } from '../../utils/format';
import { CartIcon } from '../shared/CartIcon';
import { ProductThumb } from '../shared/ProductThumb';
import { Btn, Card, cx, useTr } from '../shared/ui';

export const pname = (p: { name: string; nameEn: string }, lang: string) => (lang === 'en' ? p.nameEn : p.name);

export const shortColor = (c: FilamentColor | undefined, lang: string) => (c ? (lang === 'en' ? c.nameEn : c.name.split(' ')[0]) : '');

export function baseConfig(color: FilamentColor, patch: Partial<CustomizationConfig> = {}): CustomizationConfig {
  return { colorId: color.id, text: '', fontStyle: 'Bricolage', reliefStyle: 'relief', finish: color.finish, size: 'S', logoPreset: 'none', ...patch };
}

export function toCartItem(p: Product, config: CustomizationConfig, quantity = 1, unitPrice = p.basePrice): Omit<CartItem, 'id'> {
  return { productId: p.id, productName: p.name, unitPrice, quantity, imageUrl: photoFor(p, config.colorId), model3d: p.model3d, config };
}

/** Nom d’un article dans la langue choisie, à partir du catalogue. */
export function useItemName() {
  const { findProduct, products, lang } = useStore();
  const en = (n: string) => products.find((x) => x.name === n)?.nameEn || n;
  return (it: { productId: string; productName: string }) => {
    const p = findProduct(it.productId);
    if (lang !== 'en' || !p) return it.productName;
    // Pack composé : « Kit éducatif (Chiffres en relief, Formes géométriques) »
    const list = it.productName.startsWith(`${p.name} (`) && it.productName.endsWith(')') ? it.productName.slice(p.name.length + 2, -1) : '';
    return list ? `${p.nameEn} (${list.split(', ').map(en).join(', ')})` : p.name === it.productName ? p.nameEn : it.productName;
  };
}

export function useItemDetail() {
  const { colors, lang } = useStore();
  const tr = useTr();
  return (it: { productId: string; config: CustomizationConfig }) =>
    [
      shortColor(colors.find((c) => c.id === it.config.colorId), lang),
      hasSizes(it.productId) || it.config.size !== 'S' ? `${tr('Taille', 'Size')} ${it.config.size as ProductSize}` : '',
      it.config.tag
        ? `${tr('Étiquette offerte', 'Free label')} : ${[it.config.text && `«\u00a0${it.config.text}\u00a0»`, it.config.logoPreset !== 'none' && 'logo', shortColor(colors.find((c) => c.id === it.config.tagColorId), lang).toLowerCase()].filter(Boolean).join(', ')}`
        : it.config.text ? `«\u00a0${it.config.text}\u00a0»` : '',
      !it.config.tag && it.config.logoPreset !== 'none' ? 'Logo' : '',
      hasIdea(it.config) ? tr('Idée à confirmer', 'Idea to be confirmed') : '',
      it.config.stlFileName || '',
    ].filter(Boolean).join(' · ');
}

export function useQuickAdd() {
  const { colors, addToCart } = useStore();
  const [added, setAdded] = useState<string | null>(null);
  return {
    added,
    add: (p: Product) => {
      const color = colors.find((c) => c.available) || colors[0];
      addToCart(toCartItem(p, baseConfig(color)));
      setAdded(p.id);
      window.setTimeout(() => setAdded((v) => (v === p.id ? null : v)), 1300);
    },
  };
}

export const Eyebrow: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <p className={cx('text-xs font-bold uppercase tracking-[0.1em] ink-3', className)}>{children}</p>
);

/** Carte d’objet personnalisable (accueil et catalogue). */
export const ProductCard: React.FC<{ product: Product; navigate: Navigate; badge?: string; big?: boolean }> = ({ product: p, navigate, badge, big }) => {
  const { favorites, toggleFavorite, lang } = useStore();
  const { add, added } = useQuickAdd();
  const tr = useTr();
  const fav = favorites.includes(p.id);
  const name = pname(p, lang);
  return (
    <article className="jeemko-card group h-full surface rounded-2xl border line overflow-hidden flex flex-col">
      <div className="relative">
        <button type="button" onClick={() => navigate('product', { id: p.id })} className="block w-full" aria-label={name}>
          <ProductThumb name={name} imageUrl={p.imageUrl} model3d={p.model3d} />
        </button>
        {badge && <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/95 text-jeemko-navy text-[0.8125rem] font-bold">{badge}</span>}
        <button type="button" onClick={() => toggleFavorite(p.id)} aria-pressed={fav} aria-label={fav ? tr('Retirer des favoris', 'Remove from favorites') : tr('Ajouter aux favoris', 'Add to favorites')} className={cx('absolute top-2.5 right-2.5 w-10 h-10 rounded-full flex items-center justify-center surface border line-strong shadow-sm', fav ? 'text-[#E11D48]' : 'ink-2')}>
          <Heart className={cx('w-[1.125rem] h-[1.125rem]', fav && 'fill-current animate-jeemko-heart')} />
        </button>
      </div>
      <div className={cx('flex-1 flex flex-col', big ? 'p-5' : 'p-4')}>
        <p className="text-xs font-medium ink-3">{lang === 'en' ? p.categoryEn : p.category} · {p.leadTimeHours} h</p>
        <button type="button" onClick={() => navigate('product', { id: p.id })} className="text-left mt-0.5">
          <h3 className={cx('font-display font-bold leading-snug group-hover:text-jeemko-red dark:group-hover:text-jeemko-yellow', big ? 'text-[1.125rem]' : 'text-[1rem]')}>{name}</h3>
        </button>
        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <span className={cx('font-display font-extrabold tabular-nums whitespace-nowrap', big ? 'text-[1rem]' : 'text-sm')}>{formatFcfa(p.basePrice)}</span>
          <span className="flex gap-1.5 shrink-0">
            <button type="button" onClick={() => add(p)} aria-label={tr(`Ajouter ${name} au panier`, `Add ${name} to cart`)} title={tr('Ajouter au panier', 'Add to cart')} className={cx('w-10 h-10 rounded-xl inline-flex items-center justify-center border', added === p.id ? 'bg-jeemko-green border-jeemko-green text-white animate-jeemko-pop' : 'bg-jeemko-amber-light dark:bg-slate-800 border-jeemko-yellow/60 dark:border-slate-700 text-jeemko-navy dark:text-jeemko-yellow hover:bg-jeemko-yellow hover:text-jeemko-navy')}>
              <CartIcon className="w-5 h-5" variant={added === p.id ? 'added' : 'add'} />
            </button>
            {!p.isPack && (
              <button type="button" onClick={() => navigate('studio', { productId: p.id })} aria-label={`${tr('Personnaliser', 'Customize')} ${name}`} title={tr('Personnaliser', 'Customize')} className="w-10 h-10 rounded-xl inline-flex items-center justify-center bg-jeemko-navy dark:bg-jeemko-yellow text-white dark:text-jeemko-navy">
                <Palette className="w-[1.125rem] h-[1.125rem]" />
              </button>
            )}
          </span>
        </div>
      </div>
    </article>
  );
};

/** Carte simple : photo, nom, prix, « Détail ». */
export const PhotoCard: React.FC<{ photo?: string; title: string; price?: number; over?: string; onClick: () => void; detail?: boolean; className?: string }> = ({ photo, title, price, over, onClick, detail = true, className }) => {
  const tr = useTr();
  return (
    <button type="button" onClick={onClick} className={cx('jeemko-card group text-left surface border line rounded-2xl overflow-hidden flex flex-col h-full w-full', className)}>
      <span className="relative block w-full">
        <img src={photo} alt="" loading="lazy" className="w-full aspect-[5/4] object-cover bg-slate-100 dark:bg-slate-800" />
        {detail && <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 bg-white/95 text-jeemko-navy rounded-full px-2.5 py-1 text-[0.8125rem] font-bold"><ZoomIn className="w-3.5 h-3.5" />{tr('Détail', 'Details')}</span>}
      </span>
      <span className="p-3.5 sm:p-4 flex flex-col flex-1">
        {over && <span className="text-xs font-medium ink-3">{over}</span>}
        <span className="font-bold text-sm sm:text-[1rem] leading-snug">{title}</span>
        {price !== undefined && <span className="mt-auto pt-1.5 text-sm font-bold accent tabular-nums">{formatFcfa(price)}</span>}
      </span>
    </button>
  );
};

export function openGallery(item: GalleryItem, navigate: Navigate) {
  if (item.productId) navigate('product', { id: item.productId });
  else navigate('custom', { tab: 'idea', refProduct: item.title, photo: item.photo });
}

export const PageHead: React.FC<{ title: string; text?: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
    <div className="min-w-0">
      <h1 className="font-display text-[1.875rem] sm:text-[2.25rem] leading-tight font-extrabold tracking-tight">{title}</h1>
      {text && <p className="ink-2 text-[1rem] font-medium mt-1.5 max-w-2xl">{text}</p>}
    </div>
    {children}
  </div>
);

export const ItemLine: React.FC<{ photo?: string; title: string; sub?: string; price?: string; model?: Product['model3d'] }> = ({ photo, title, sub, price, model }) => (
  <div className="soft border line rounded-xl p-2.5 flex items-center gap-3">
    <span className="w-14 h-14 rounded-lg overflow-hidden shrink-0"><ProductThumb name={title} imageUrl={photo} model3d={model || 'stl-custom'} aspectClass="aspect-square" /></span>
    <span className="min-w-0">
      <span className="block text-sm font-bold">{title}</span>
      {sub && <span className="block text-xs ink-3 font-medium">{sub}</span>}
      {price && <span className="block text-sm font-bold tabular-nums">{price}</span>}
    </span>
  </div>
);
export { Btn, Card };

/** Objets difficiles à graver : le prénom et le logo vont sur une étiquette offerte. */
const TAGGED = ['support-triangle', 'vase-spirale'];
export const isTagged = (p: Product) => !p.customizable || p.maxTextLength === 0 || TAGGED.includes(p.id);
export const TAG_TEXT_MAX = 20;

/** Ce que le client peut changer sur un objet, annoncé dès le choix. */
export const useCustomizable = () => {
  const tr = useTr();
  return (p: Product) => (isTagged(p) ? tr('Couleur, étiquette offerte', 'Color, free label') : tr('Prénom, couleur, logo', 'Name, color, logo'));
};

export const hasIdea = (c: CustomizationConfig) => !!(c.idea || c.ideaPhotoUrl || c.ideaPhotoName);

/** Ajout au panier, partout la même icône : un panier, puis une coche. */
export const CartAddBtn: React.FC<{ onAdd: () => void; className?: string }> = ({ onAdd, className }) => {
  const tr = useTr();
  const [ok, setOk] = useState(false);
  const label = tr('Ajouter au panier', 'Add to cart');
  return (
    <button type="button" aria-label={label} title={label} onClick={() => { onAdd(); setOk(true); window.setTimeout(() => setOk(false), 1300); }} className={cx('w-14 h-12 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors', ok ? 'bg-jeemko-green text-white animate-jeemko-pop' : 'bg-jeemko-navy text-white hover:bg-jeemko-navy/90 dark:bg-white dark:text-jeemko-navy', className)}>
      <CartIcon className="w-6 h-6" variant={ok ? 'added' : 'add'} />
    </button>
  );
};
