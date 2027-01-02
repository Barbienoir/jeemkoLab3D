import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Box, Layers, Minus, Package, Plus, Search, SearchX, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { photoFor, COLLECTION_SHOP, dimsFor } from '../../data/collection';
import type { Navigate, Product, UniverseId } from '../../types/jeemko';
import { computeDeposit, formatFcfa } from '../../utils/format';
import { BrandMotif } from '../shared/BrandMotif';
import { CartIcon } from '../shared/CartIcon';
import { ProductThumb } from '../shared/ProductThumb';
import { BackBtn, Btn, Card, Checks, Chip, cx, Info, Pager, Section, Select, usePage, useTr } from '../shared/ui';
import { useCustomizable, baseConfig, Eyebrow, PageHead, PhotoCard, pname, ProductCard, shortColor, toCartItem, useQuickAdd } from './parts';
import { FavBtn, Swatches } from './swatches';

const Viewer3D = React.lazy(() => import('../studio/Viewer3D').then((m) => ({ default: m.Viewer3D })));
const wrap = 'max-w-[79rem] mx-auto px-4 sm:px-6';
type Price = 'all' | 'low' | 'mid' | 'high';
const inPrice = (n: number, p: Price) => p === 'all' || (p === 'low' ? n <= 2500 : p === 'mid' ? n > 2500 && n <= 7500 : n > 7500);
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');

/* ---------------------------------------------------------------- C03 */
export const CatalogPage: React.FC<{ universe?: string; price?: string; navigate: Navigate }> = ({ universe: u0, price: p0, navigate }) => {
  const { products, lang } = useStore();
  const tr = useTr();
  const canChange = useCustomizable();
  const [q, setQ] = useState('');
  const [universe, setUniverse] = useState<'all' | UniverseId>((['bureau', 'enfants', 'cadeaux', 'maison'].includes(u0 || '') ? u0 : 'all') as 'all' | UniverseId);
  const [price, setPrice] = useState<Price>((['low', 'mid', 'high'].includes(p0 || '') ? p0 : 'all') as Price);
  const [sort, setSort] = useState('pop');
  const [fast, setFast] = useState(false);
  const [filters, setFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [cPage, setCPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);
  const { add, added } = useQuickAdd();

  useEffect(() => {
    if (u0 || p0) window.setTimeout(() => listRef.current?.scrollIntoView({ block: 'start' }), 60);
  }, [u0, p0]);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return products
      .filter((p) => p.visible && !p.isPack && (universe === 'all' || p.universe === universe) && inPrice(p.basePrice, price) && (!fast || p.leadTimeHours <= 24))
      .filter((p) => !nq || norm(`${p.name} ${p.nameEn} ${p.category} ${p.categoryEn} ${p.description}`).includes(nq))
      .sort((a, b) => (sort === 'asc' ? a.basePrice - b.basePrice : sort === 'desc' ? b.basePrice - a.basePrice : sort === 'fast' ? a.leadTimeHours - b.leadTimeHours : b.popularity - a.popularity));
  }, [products, q, universe, price, sort, fast]);
  const pg = usePage(list, 8, page);
  const col = usePage(COLLECTION_SHOP, 8, cPage);
  const packs = products.filter((p) => p.isPack && p.visible);
  const reset = () => { setQ(''); setUniverse('all'); setPrice('all'); setFast(false); setPage(1); };
  const pick = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return (
    <div className={cx(wrap, 'pt-6 pb-6 space-y-12')}>
      <section>
        <Eyebrow>{tr('Collection de l’atelier', 'Workshop collection')}</Eyebrow>
        <h2 className="font-display text-[1.625rem] sm:text-[1.875rem] font-extrabold tracking-tight">{tr('Encore plus d’objets à commander', 'Even more objects to order')}</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mt-5">
          {col.slice.map((p) => <PhotoCard key={p.id} photo={p.imageUrl} title={pname(p, lang)} over={lang === 'en' ? p.categoryEn : p.category} price={p.basePrice} onClick={() => navigate('product', { id: p.id })} />)}
        </div>
        <Pager {...col} onPage={setCPage} className="mt-5" />
      </section>

      <section ref={listRef} className="scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <Eyebrow className="accent">{tr('Modèles prêts à personnaliser', 'Models ready to customize')}</Eyebrow>
            <h1 className="font-display text-[1.875rem] sm:text-[2.25rem] font-bold tracking-tight">{tr('Catalogue', 'Catalog')}</h1>
          </div>
          <p className="text-sm ink-3" role="status">{list.length} {tr(list.length > 1 ? 'modèles disponibles' : 'modèle disponible', list.length > 1 ? 'models available' : 'model available')}</p>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <label className="relative flex-1">
            <Search className="w-[1.125rem] h-[1.125rem] absolute left-3.5 top-1/2 -translate-y-1/2 ink-3" />
            <input value={q} onChange={(e) => pick(setQ)(e.target.value)} placeholder={tr('Rechercher un objet…', 'Search an object…')} aria-label={tr('Rechercher un objet', 'Search an object')} className="w-full min-h-11 surface border line-strong rounded-xl pl-11 pr-3 text-sm font-medium placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-jeemko-yellow" />
          </label>
          <div className="flex gap-2.5">
            <div className="flex-1 sm:w-48">
              <Select value={sort} onChange={(e) => pick(setSort)(e.target.value)} aria-label={tr('Trier', 'Sort')}>
                <option value="pop">{tr('Populaires', 'Popular')}</option>
                <option value="asc">{tr('Prix croissant', 'Price: low to high')}</option>
                <option value="desc">{tr('Prix décroissant', 'Price: high to low')}</option>
                <option value="fast">{tr('Les plus rapides', 'Fastest')}</option>
              </Select>
            </div>
            <Btn tone="outline" icon={SlidersHorizontal} aria-expanded={filters} onClick={() => setFilters((v) => !v)}>{tr('Filtres', 'Filters')}</Btn>
          </div>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          {([['all', tr('Tous', 'All')], ['bureau', tr('Bureau', 'Desk')], ['enfants', tr('Enfants', 'Kids')], ['cadeaux', tr('Cadeaux', 'Gifts')], ['maison', tr('Maison et déco', 'Home & decor')]] as ['all' | UniverseId, string][]).map(([id, l]) => <Chip key={id} on={universe === id} onClick={() => pick(setUniverse)(id)}>{l}</Chip>)}
        </div>
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          <span className="text-sm font-semibold ink-2 mr-1">{tr('Prix', 'Price')}</span>
          {([['low', tr('Jusqu’à 2 500 FCFA', 'Up to 2 500 FCFA')], ['mid', tr('2 501 à 7 500 FCFA', '2 501 to 7 500 FCFA')], ['high', tr('Plus de 7 500 FCFA', 'Over 7 500 FCFA')]] as [Price, string][]).map(([id, l]) => <Chip key={id} on={price === id} onClick={() => pick(setPrice)(price === id ? 'all' : id)}>{l}</Chip>)}
        </div>
        {filters && (
          <Card className="mt-3 p-4 flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold ink-2">{tr('Délai', 'Lead time')}</span>
            <Chip on={fast} onClick={() => pick(setFast)(!fast)}>{tr('Prêt en 24 h', 'Ready in 24 h')}</Chip>
            <Btn tone="ghost" icon={X} onClick={reset} className="ml-auto">{tr('Tout effacer', 'Clear all')}</Btn>
          </Card>
        )}

        {list.length ? (
          <>
            <div className="grid grid-cols-1 min-[26rem]:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 mt-5">
              {pg.slice.map((p) => (
                <ProductCard key={p.id} product={p} navigate={navigate} badge={canChange(p)} />
              ))}
            </div>
            <Pager {...pg} onPage={(n) => { setPage(n); listRef.current?.scrollIntoView({ block: 'start' }); }} className="mt-5" />
          </>
        ) : (
          <Card className="mt-5 p-10 text-center">
            <SearchX className="w-10 h-10 mx-auto warn" />
            <p className="font-display text-xl font-extrabold mt-3">{tr('Aucun objet trouvé', 'No object found')}</p>
            <div className="mt-4 flex flex-col sm:flex-row justify-center gap-2.5"><Btn onClick={reset}>{tr('Voir tout le catalogue', 'See the full catalog')}</Btn><Btn tone="outline" onClick={() => navigate('custom', { tab: 'idea' })}>{tr('Décrire mon idée', 'Describe my idea')}</Btn></div>
          </Card>
        )}
      </section>

      {packs.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-bold flex items-center gap-2 mb-4"><Package className="w-5 h-5 accent" />{tr('Nos coffrets & packs', 'Our sets & packs')}</h2>
          <div className="grid lg:grid-cols-2 gap-5">
            {packs.map((p) => (
              <Card key={p.id} className="p-5 min-w-0 flex flex-col sm:flex-row gap-5 sm:items-center">
                <button type="button" onClick={() => navigate('pack', { id: p.id })} className="sm:w-44 lg:w-36 xl:w-44 shrink-0 rounded-xl overflow-hidden" aria-label={pname(p, lang)}><ProductThumb name={pname(p, lang)} imageUrl={p.imageUrl} model3d={p.model3d} /></button>
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <Eyebrow className="accent">Pack</Eyebrow>
                  <h3 className="font-display font-bold text-xl leading-snug">{pname(p, lang)}</h3>
                  <p className="text-sm ink-2 leading-relaxed">{lang === 'en' ? p.descriptionEn : p.description}</p>
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-display font-extrabold text-[1.125rem] tabular-nums whitespace-nowrap">{formatFcfa(p.basePrice)}</span>
                    <span className="flex gap-2">
                      <button type="button" onClick={() => add(p)} aria-label={tr(`Ajouter ${p.name} au panier`, `Add ${p.nameEn} to cart`)} className="w-10 h-10 rounded-xl inline-flex items-center justify-center border bg-jeemko-amber-light dark:bg-slate-800 border-jeemko-yellow/60 dark:border-slate-700 text-jeemko-navy dark:text-jeemko-yellow"><CartIcon className="w-5 h-5" variant={added === p.id ? 'added' : 'add'} /></button>
                      <Btn iconRight={ArrowRight} onClick={() => navigate('pack', { id: p.id })}>{tr('Commander', 'Order')}</Btn>
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="relative overflow-hidden rounded-2xl bg-jeemko-navy text-white p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 dark:border dark:border-slate-800">
        <div className="absolute -inset-y-4 right-0 w-1/3 pointer-events-none opacity-20 hidden sm:block"><BrandMotif pattern="strata" tone="dark" /></div>
        <div className="relative space-y-1.5">
          <p className="flex items-center gap-2 text-jeemko-yellow text-xs font-bold uppercase tracking-wider"><Sparkles className="w-4 h-4" />{tr('Sur mesure', 'Custom')}</p>
          <h2 className="font-display text-2xl font-bold">{tr('Rien ne correspond exactement à votre besoin ?', 'Nothing quite fits your need?')}</h2>
          <p className="text-sm text-[#DBE5F0] max-w-xl">{tr('Décrivez votre idée, envoyez une photo ou importez votre fichier 3D : nous réalisons votre pièce à Dakar.', 'Describe your idea, send a photo or upload your 3D file: we make your piece in Dakar.')}</p>
        </div>
        <Btn iconRight={ArrowRight} className="relative shrink-0" onClick={() => navigate('custom')}>{tr('Créer sur mesure', 'Create custom')}</Btn>
      </section>
    </div>
  );
};

/* ---------------------------------------------------------------- C04 */
export const ProductPage: React.FC<{ id: string; navigate: Navigate }> = ({ id, navigate }) => {
  const { findProduct, allProducts, colors, addToCart, settings, darkMode, lang } = useStore();
  const tr = useTr();
  const product = findProduct(id) as Product;
  const has3d = product.model3d !== 'stl-custom';
  const [colorId, setColorId] = useState(colors.find((c) => c.available)?.id || colors[0].id);
  const [view, setView] = useState<'photo' | '3d'>(product.imageUrl ? 'photo' : '3d');
  const [tab, setTab] = useState<'desc' | 'specs'>('desc');
  const [open, setOpen] = useState<Record<string, boolean>>({ all: true, how: true, pay: true });
  const [more, setMore] = useState(false);
  const color = colors.find((c) => c.id === colorId) || colors[0];
  const name = pname(product, lang);
  const isCollection = !product.customizable;
  const dims = dimsFor(product.dimensionsCm, lang === 'en');
  const suggestions = ['pc-dino', 'lampe-sablier', 'plateau-chiffres', 'creche-noel', 'chat-bleu'].filter((x) => x !== product.id).slice(0, 4).map((x) => findProduct(x)!).filter(Boolean);
  const canChange = useCustomizable();
  const related = allProducts.filter((p) => p.visible && !p.isPack && p.id !== product.id && p.universe === product.universe && p.customizable && !suggestions.includes(p)).slice(0, 3);

  const fold = (key: string, title: string, Ico: React.ElementType, body: React.ReactNode, cls?: string) => (
    <Card className={cx('p-5 h-fit', cls)}>
      <button type="button" aria-expanded={open[key]} onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))} className="w-full flex items-center justify-between gap-3 text-left">
        <span className="font-display text-[1.1875rem] font-extrabold flex items-center gap-2.5"><Ico className="w-5 h-5 accent" />{title}</span>
        {open[key] ? <Minus className="w-5 h-5 ink-3" /> : <Plus className="w-5 h-5 ink-3" />}
      </button>
      {open[key] && <div className="mt-4">{body}</div>}
    </Card>
  );

  return (
    <div className={cx(wrap, 'pt-4 pb-6 space-y-8')}>
      <BackBtn onClick={() => navigate('catalog')} />
      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start !mt-3">
        <div className="lg:col-span-7">
          <div className="rounded-2xl overflow-hidden border line surface">
            {view === '3d' && has3d ? (
              <React.Suspense fallback={<div className="aspect-[4/3] animate-jeemko-shimmer bg-slate-200 dark:bg-slate-800" />}>
                <Viewer3D modelKind={product.model3d} colorHex={color.hex} finish={color.finish} darkBg={darkMode} heightClass="aspect-[4/3]" labels={{ front: tr('Face', 'Front'), spin: '360°', reset: tr('Recentrer', 'Recenter') }} />
              </React.Suspense>
            ) : (
              <ProductThumb name={name} imageUrl={photoFor(product, colorId)} model3d={product.model3d} colorHex={color.hex} />
            )}
          </div>
          {has3d && product.imageUrl && (
            <div className="flex gap-2 mt-3">
              <Chip on={view === 'photo'} onClick={() => setView('photo')}>{tr('Photo atelier', 'Workshop photo')}</Chip>
              <Chip on={view === '3d'} onClick={() => setView('3d')}><Box className="w-4 h-4 inline -mt-0.5 mr-1.5" />{tr('Aperçu 3D interactif', 'Interactive 3D view')}</Chip>
            </div>
          )}
        </div>

        <Card className="lg:col-span-5 p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Eyebrow className="accent">{lang === 'en' ? product.categoryEn : product.category}</Eyebrow>
              <h1 className="font-display text-[1.625rem] sm:text-[1.875rem] font-bold leading-tight mt-0.5">{name}</h1>
            </div>
            <FavBtn id={product.id} />
          </div>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="font-display text-[1.875rem] font-bold tabular-nums">{formatFcfa(product.basePrice)}</span>
            <span className="text-xs ink-3">{tr('Acompte', 'Deposit')} {settings.depositPercent} % : {formatFcfa(computeDeposit(product.basePrice, settings.depositPercent))}</span>
          </div>
          <p className="text-sm ink-2 mt-3"><strong>{tr('Personnalisable', 'You can customize')} :</strong> {canChange(product).toLowerCase()}</p>
          <p className="text-sm font-bold mt-4">{tr('Couleur', 'Color')} : {shortColor(color, lang)}</p>
          <Swatches value={colorId} onChange={setColorId} className="mt-2.5" />
          {!isCollection && <p className="text-xs ink-3 mt-2.5">{tr('Toutes les 12 couleurs & finitions sont disponibles dans le Studio 3D.', 'All 12 colors & finishes are available in the 3D Studio.')}</p>}
          <dl className="grid grid-cols-3 gap-3 mt-5 py-4 border-y line text-xs">
            {[[tr('Délai', 'Lead time'), `${product.leadTimeHours} h`], ['Dimensions', dims], [tr('Matière', 'Material'), tr('Plastique solide', 'Solid plastic')]].map(([a, b]) => <div key={a}><dt className="ink-3">{a}</dt><dd className="font-bold mt-0.5">{b}</dd></div>)}
          </dl>
          <div className="mt-5 space-y-2.5">
            <Btn full size="lg" icon={Sparkles} onClick={() => navigate('studio', { productId: product.id, colorId })}>{product.customizable ? tr('Personnaliser en 3D', 'Customize in 3D') : tr('Personnaliser', 'Customize')}</Btn>
            <Btn full size="lg" tone="navy" onClick={() => addToCart(toCartItem(product, baseConfig(color)))}><CartIcon className="w-5 h-5" variant="add" />{tr('Ajouter au panier', 'Add to cart')}</Btn>
          </div>
          <button type="button" onClick={() => navigate('custom', { tab: 'idea', b2b: '1', refProduct: name })} className="mt-3 text-left text-xs font-semibold ink-2 underline underline-offset-4 py-1">{tr('Besoin d’un lot pour votre entreprise, école ou événement ? Demander un devis.', 'Need a batch for your company, school or event? Request a quote.')}</button>
          <div className="mt-4 flex gap-5 border-b line" role="tablist">
            {(['desc', 'specs'] as const).map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('pb-2.5 text-sm font-bold border-b-2 -mb-px', tab === k ? 'border-jeemko-red dark:border-jeemko-yellow' : 'border-transparent ink-3')}>{k === 'desc' ? 'Description' : tr('Dimensions & matière', 'Size & material')}</button>)}
          </div>
          {tab === 'desc' ? (
            <p className="text-sm ink-2 leading-relaxed pt-3.5">{lang === 'en' ? product.descriptionEn : product.description}</p>
          ) : (
            <dl className="pt-3.5 text-sm space-y-2.5">
              {[[tr('Matière', 'Material'), tr(product.material, product.material.replace('couches', 'layers').replace('0,2', '0.2'))], [tr('Dimensions standard', 'Standard size'), dims], [tr('Poids estimé', 'Estimated weight'), `${product.weightGrams} g`], [tr('Impression', 'Print time'), `${String(product.printHours).replace('.', lang === 'en' ? '.' : ',')} h`]].map(([a, b]) => <div key={a} className="flex justify-between gap-3"><dt className="ink-3">{a}</dt><dd className="font-semibold text-right">{b}</dd></div>)}
            </dl>
          )}
        </Card>
      </div>

      {fold('all', tr('Tous les détails', 'All details'), Layers, (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          <Info label="Dimensions">{dims}</Info>
          <Info label={tr('Poids', 'Weight')}>{product.weightGrams} g</Info>
          <Info label={tr('Temps d’impression', 'Print time')}>{String(product.printHours).replace('.', lang === 'en' ? '.' : ',')} h</Info>
          <Info label={tr('Délai', 'Lead time')}>{product.leadTimeHours} h</Info>
          <Info label={tr('Matière', 'Material')}>{tr('Plastique solide et léger', 'Solid, light plastic')}</Info>
          <Info label={tr('Fabrication', 'Made in')}>{tr('Atelier de Yeumbeul, Dakar', 'Yeumbeul workshop, Dakar')}</Info>
        </div>
      ))}
      <div className="grid lg:grid-cols-2 gap-5 !mt-5">
        {fold('how', tr('Comment il est fabriqué', 'How it is made'), Sparkles, <Checks items={tr(['Vous choisissez la couleur, le texte et le logo.', 'L’atelier vérifie votre création avant d’imprimer.', 'L’objet est imprimé en 3D, puis contrôlé à la main.', 'Vous suivez chaque étape avec votre lien.'], ['You choose the color, text and logo.', 'The workshop checks your design before printing.', 'The object is 3D printed, then checked by hand.', 'You follow each step with your link.'])} />)}
        {fold('pay', tr('Livraison et paiement', 'Delivery and payment'), Package, <Checks items={[
          `Dakar : ${formatFcfa(settings.deliveryZones[0].fee)}.`,
          `${tr('Régions du Sénégal', 'Senegal regions')} : ${formatFcfa(settings.deliveryZones[1].fee)}.`,
          tr('Retrait à l’atelier de Yeumbeul : gratuit.', 'Pickup at the Yeumbeul workshop: free.'),
          tr(`Acompte de ${settings.depositPercent} % par Wave ou Orange Money, le reste à la livraison.`, `${settings.depositPercent}% deposit by Wave or Orange Money, the rest on delivery.`),
        ]} />)}
      </div>

      <section>
        <h2 className="font-display text-[1.375rem] font-extrabold mb-4">{tr('Vous aimerez aussi', 'You may also like')}</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {suggestions.map((p) => <PhotoCard key={p.id} photo={p.imageUrl} title={pname(p, lang)} price={p.basePrice} detail={false} onClick={() => navigate('product', { id: p.id })} />)}
        </div>
      </section>
      {related.length > 0 && (
        <section className="text-center">
          <Btn tone="outline" onClick={() => setMore((v) => !v)} aria-expanded={more}>{more ? tr('Masquer les autres articles', 'Hide other items') : tr(`Voir plus d’articles (${related.length})`, `See more items (${related.length})`)}</Btn>
          {more && <div className="grid grid-cols-1 min-[26rem]:grid-cols-2 lg:grid-cols-3 gap-4 mt-5 text-left">{related.map((p) => <ProductCard key={p.id} product={p} navigate={navigate} />)}</div>}
        </section>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------- R01, R02 */
export const SearchPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { allProducts, lang } = useStore();
  const tr = useTr();
  const [q, setQ] = useState('');
  const nq = norm(q.trim());
  const words = nq.split(/\s+/).filter(Boolean);
  const found = words.length ? allProducts.filter((p) => p.visible && words.every((w) => norm(`${p.name} ${p.nameEn} ${p.category} ${p.categoryEn}`).includes(w))) : [];
  const chips: [string, string][] = [['Porte-clés', 'Keychain'], ['Vase', 'Vase'], ['Support', 'Stand'], ['Aimant', 'Magnet']];
  return (
    <div className="max-w-[73rem] mx-auto px-4 sm:px-6 pt-5 pb-10">
      <BackBtn />
      <div className="mt-2"><PageHead title={tr('Rechercher', 'Search')} /></div>
      <label className="relative block">
        <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 ink-3" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Que cherchez-vous ?', 'What are you looking for?')} aria-label={tr('Rechercher', 'Search')} className="w-full min-h-13 surface border line-strong rounded-2xl pl-12 pr-12 text-[1rem] font-medium placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-jeemko-yellow" />
        {q && <button type="button" onClick={() => setQ('')} aria-label={tr('Effacer', 'Clear')} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center ink-3"><X className="w-5 h-5" /></button>}
      </label>
      <div className="flex flex-wrap gap-2 mt-3">{chips.map(([a, b]) => { const l = tr(a, b); return <Chip key={a} on={norm(l) === nq} onClick={() => setQ(l)}>{l}</Chip>; })}</div>
      {words.length > 0 && (found.length ? (
        <>
          <p className="text-sm font-bold mt-6 mb-3" role="status">{found.length} {tr(found.length > 1 ? 'objets trouvés' : 'objet trouvé', found.length > 1 ? 'objects found' : 'object found')}</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">{found.map((p) => <PhotoCard key={p.id} photo={p.imageUrl} title={pname(p, lang)} over={lang === 'en' ? p.categoryEn : p.category} price={p.basePrice} detail={false} onClick={() => navigate(p.isPack ? 'pack' : 'product', { id: p.id })} />)}</div>
        </>
      ) : (
        <Card className="mt-6 px-5 py-12 text-center">
          <span className="w-[5.25rem] h-[5.25rem] rounded-full mx-auto flex items-center justify-center bg-jeemko-amber-light dark:bg-slate-800 warn"><SearchX className="w-10 h-10" /></span>
          <h2 className="font-display text-[1.625rem] font-extrabold mt-4">{tr('Aucun objet trouvé', 'No object found')}</h2>
          <p className="ink-2 mt-2">{tr('Nous pouvons quand même le fabriquer : décrivez votre idée à l’atelier.', 'We can still make it: describe your idea to the workshop.')}</p>
          <div className="flex flex-col gap-2.5 mt-5 max-w-[20rem] mx-auto"><Btn full onClick={() => navigate('custom', { tab: 'idea', refProduct: q })}>{tr('Décrire mon idée', 'Describe my idea')}</Btn><Btn full tone="outline" onClick={() => navigate('catalog')}>{tr('Voir tout le catalogue', 'See the full catalog')}</Btn></div>
        </Card>
      ))}
    </div>
  );
};
export { Section };
