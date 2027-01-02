import React, { useState } from 'react';
import { CircleCheck, Package, Sparkles, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { packTotal } from '../../data/collection';
import type { Navigate, Product } from '../../types/jeemko';
import { computeDeposit, formatFcfa } from '../../utils/format';
import { CartIcon } from '../shared/CartIcon';
import { ProductThumb } from '../shared/ProductThumb';
import { BackBtn, Btn, Card, Checks, Chip, cx, Info, Section, useTr } from '../shared/ui';
import { baseConfig, CartAddBtn, PageHead, pname, toCartItem } from './parts';
import { NotFoundPage } from './InfoPages';

const wrap = 'max-w-[73rem] mx-auto px-4 sm:px-6 pt-6 pb-10';

/* ---------------------------------------------------------------- P01 */
export const PacksPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { products, lang } = useStore();
  const tr = useTr();
  const [g, setG] = useState('all');
  const packs = products.filter((p) => p.isPack && p.visible && (g === 'all' || (p.packGroup || 'bureau') === g));
  return (
    <div className={wrap}>
      <BackBtn />
      <div className="mt-2"><PageHead title={tr('Packs personnalisables', 'Custom packs')} text={tr('Composez votre coffret, chaque objet reste personnalisable.', 'Build your set, every object can still be customized.')} /></div>
      <div className="flex flex-wrap gap-2 mb-5">{[['all', tr('Tous', 'All')], ['bureau', tr('Bureau', 'Desk')], ['enfants', tr('Enfants', 'Kids')], ['noel', tr('Noël', 'Christmas')]].map(([id, l]) => <Chip key={id} on={g === id} onClick={() => setG(id)}>{l}</Chip>)}</div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {packs.map((p) => (
          <article key={p.id} className="jeemko-card surface border line rounded-2xl overflow-hidden flex flex-col">
            <button type="button" onClick={() => navigate('pack', { id: p.id })} aria-label={pname(p, lang)}><ProductThumb name={pname(p, lang)} imageUrl={p.imageUrl} model3d={p.model3d} /></button>
            <div className="p-5 flex-1 flex flex-col">
              <h2 className="font-display text-[1.1875rem] font-extrabold leading-snug"><button type="button" className="text-left" onClick={() => navigate('pack', { id: p.id })}>{pname(p, lang)}</button></h2>
              <p className="text-sm ink-2 mt-1">{lang === 'en' ? p.taglineEn || p.descriptionEn : p.tagline || p.description}</p>
              <p className="font-display text-xl font-extrabold tabular-nums mt-auto pt-3">{formatFcfa(p.basePrice)}</p>
              <Btn full className="mt-3" onClick={() => navigate('pack-builder', { id: p.id })}>{tr('Composer ce pack', 'Build this pack')}</Btn>
            </div>
          </article>
        ))}
      </div>
      {!packs.length && <p className="ink-2 text-center py-10">{tr('Aucun pack dans cette catégorie pour le moment.', 'No pack in this category right now.')}</p>}
    </div>
  );
};

const usePack = (id: string) => {
  const { products, findProduct } = useStore();
  const pack = products.find((p) => p.id === id && p.isPack);
  const items = (pack?.packProductIds || []).map(findProduct).filter((p): p is Product => !!p);
  return { pack, items };
};

/* ---------------------------------------------------------------- D02 à D04 */
export const PackPage: React.FC<{ id: string; navigate: Navigate }> = ({ id, navigate }) => {
  const { colors, settings, addToCart, lang } = useStore();
  const tr = useTr();
  const { pack, items } = usePack(id);
  if (!pack) return <NotFoundPage navigate={navigate} />;
  const color = colors.find((c) => c.available) || colors[0];
  return (
    <div className={wrap}>
      <BackBtn />
      <div className="grid lg:grid-cols-[1.27fr_1fr] gap-5 mt-3 items-start">
        <div className="rounded-2xl overflow-hidden"><ProductThumb name={pname(pack, lang)} imageUrl={pack.imageUrl} model3d={pack.model3d} /></div>
        <Card className="p-5">
          <h1 className="font-display text-[1.75rem] sm:text-[1.875rem] leading-tight font-extrabold">{pname(pack, lang)}</h1>
          <p className="text-sm ink-2 mt-1">{lang === 'en' ? pack.taglineEn || pack.descriptionEn : pack.tagline || pack.description}</p>
          <p className="font-display text-[1.75rem] font-extrabold tabular-nums mt-2">{formatFcfa(pack.basePrice)}</p>
          {(pack.usage || pack.usageEn) && <p className="text-sm ink-2 mt-1">{lang === 'en' ? pack.usageEn : pack.usage}</p>}
          <div className="grid grid-cols-2 gap-2.5 my-4">
            <Info label={tr('Contenu', 'Contents')}>{items.length} {tr(items.length > 1 ? 'objets' : 'objet', items.length > 1 ? 'objects' : 'object')}</Info>
            <Info label={tr('Délai', 'Lead time')}>{tr('3 à 5 jours', '3 to 5 days')}</Info>
            <Info label={tr('Matière', 'Material')}>PLA+</Info>
            <Info label={`${tr('Acompte', 'Deposit')} (${settings.depositPercent} %)`}>{formatFcfa(computeDeposit(pack.basePrice, settings.depositPercent))}</Info>
          </div>
          <div className="flex gap-2.5"><Btn full size="lg" icon={Sparkles} onClick={() => navigate('pack-builder', { id: pack.id })}>{tr('Composer ce pack', 'Build this pack')}</Btn><CartAddBtn onAdd={() => addToCart(toCartItem(pack, baseConfig(color)))} /></div>
        </Card>
      </div>
      <Section className="mt-5" title={tr('Dans ce pack', 'In this pack')} icon={Package}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((p) => <div key={p.id} className="soft border line rounded-xl overflow-hidden flex flex-col"><ProductThumb name={pname(p, lang)} imageUrl={p.imageUrl} model3d={p.model3d} aspectClass="aspect-[8/5]" /><div className="p-3.5 flex-1 flex flex-col"><p className="text-sm font-bold">{pname(p, lang)}</p><div className="flex gap-2 mt-auto pt-3"><Btn size="sm" tone="navy" className="!min-h-10" onClick={() => navigate('studio', { productId: p.id })}>{tr('Personnaliser', 'Customize')}</Btn><Btn size="sm" tone="outline" className="!min-h-10" onClick={() => navigate('product', { id: p.id })}>{tr('Détail', 'Details')}</Btn></div></div></div>)}
        </div>
      </Section>
      <Section className="mt-5" title={tr('Ce qui est compris', 'What is included')} icon={CircleCheck}><Checks items={tr(['Chaque objet garde sa couleur, son texte et son logo.', 'Vous pouvez ajouter ou retirer un objet.', 'L’atelier vérifie tout avant l’impression.'], ['Each object keeps its color, text and logo.', 'You can add or remove an object.', 'The workshop checks everything before printing.'])} /></Section>
    </div>
  );
};

/* ---------------------------------------------------------------- P02 à P04 */
export const PackBuilderPage: React.FC<{ id: string; navigate: Navigate }> = ({ id, navigate }) => {
  const { colors, addToCart, findProduct, lang } = useStore();
  const tr = useTr();
  const { pack, items } = usePack(id);
  const [sel, setSel] = useState<string[]>(() => items.map((p) => p.id));
  if (!pack) return <NotFoundPage navigate={navigate} />;
  const extras = (pack.compatibleProductIds || []).map(findProduct).filter((p): p is Product => !!p);
  const rows = [...items, ...extras];
  const total = packTotal(pack, sel, findProduct);
  const color = colors.find((c) => c.available) || colors[0];
  const text = pack.packGroup === 'noel' ? tr('Commandez avant le 18 décembre pour être livré à temps.', 'Order before December 18 for on-time delivery.')
    : pack.packGroup === 'enfants' ? tr('Choisissez les pièces que les enfants vont manipuler.', 'Choose the pieces children will handle.')
      : tr('Ajoutez ou retirez des objets, le total suit.', 'Add or remove objects, the total follows.');
  const title = pack.packGroup === 'noel' ? tr('Sélection Noël', 'Christmas selection') : pack.packGroup === 'enfants' ? tr('Kit éducatif', 'Learning kit') : pname(pack, lang);
  const add = () => {
    const names = rows.filter((p) => sel.includes(p.id)).map((p) => p.name);
    const same = names.length === items.length && items.every((p) => sel.includes(p.id));
    addToCart({ ...toCartItem(pack, baseConfig(color), 1, total), productName: same ? pack.name : `${pack.name} (${names.join(', ')})` });
  };
  const firstCustom = rows.find((p) => sel.includes(p.id));
  return (
    <div className={wrap}>
      <BackBtn />
      <div className="mt-2"><PageHead title={title} text={text} /></div>
      <div className="grid lg:grid-cols-[1.78fr_1fr] gap-5 items-start">
        <ul className="space-y-3">
          {rows.map((p) => {
            const on = sel.includes(p.id);
            return (
              <li key={p.id}><Card className={cx('p-3 flex items-center gap-3.5', !on && 'border-dashed')}>
                <span className="w-15 h-15 rounded-xl overflow-hidden shrink-0"><ProductThumb name={pname(p, lang)} imageUrl={p.imageUrl} model3d={p.model3d} aspectClass="aspect-square" /></span>
                <span className="flex-1 min-w-0"><span className="block text-sm font-bold">{pname(p, lang)}</span><span className="block text-xs ink-3 tabular-nums">{formatFcfa(p.basePrice)}</span></span>
                <button type="button" aria-pressed={on} aria-label={`${on ? tr('Retirer', 'Remove') : tr('Ajouter', 'Add')} ${pname(p, lang)}`} title={on ? tr('Retirer du pack', 'Remove from the pack') : tr('Ajouter au pack', 'Add to the pack')} disabled={on && sel.length === 1} onClick={() => setSel((s) => (on ? s.filter((x) => x !== p.id) : [...s, p.id]))} className={cx('w-12 h-12 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors disabled:opacity-40', on ? 'bg-red-50 accent hover:bg-red-100 dark:bg-red-950/40' : 'bg-jeemko-navy text-white dark:bg-white dark:text-jeemko-navy')}>{on ? <Trash2 className="w-5 h-5" /> : <CartIcon className="w-6 h-6" variant="add" />}</button>
              </Card></li>
            );
          })}
        </ul>
        <Card className="p-5 lg:sticky lg:top-20">
          <h2 className="font-display text-[1.25rem] font-extrabold">{tr('Votre pack', 'Your pack')}</h2>
          <div className="flex items-baseline justify-between gap-3 my-3"><span className="text-sm font-bold">Total</span><span className="font-display text-2xl font-extrabold tabular-nums" aria-live="polite">{formatFcfa(total)}</span></div>
          <div className="space-y-2.5"><Btn full size="lg" onClick={add}><CartIcon className="w-5 h-5" variant="add" />{tr('Ajouter au panier', 'Add to cart')}</Btn>{firstCustom && <Btn full size="lg" tone="outline" onClick={() => navigate('studio', { productId: firstCustom.id })}>{tr('Personnaliser en 3D', 'Customize in 3D')}</Btn>}</div>
        </Card>
      </div>
    </div>
  );
};
