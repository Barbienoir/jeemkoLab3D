import React, { lazy, Suspense, useRef, useState } from 'react';
import { Box, Check, CircleAlert, CircleCheck, Download, Eye, EyeOff, FileBox, Info as InfoIcon, Layers, Package, Palette, Plus, RotateCcw, SearchX, Settings, Tag, Trash2, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trData } from '../../i18n/dynamic';
import type { FilamentColor, NavigateAdmin, Product, UniverseId } from '../../types/jeemko';
import { formatFcfa } from '../../utils/format';
import { ProductThumb } from '../shared/ProductThumb';
import { pname, useItemDetail, useItemName } from '../client/parts';
import { BackBtn, Badge, Btn, Card, Checks, Chip, cx, Dialog, Field, IconBtn, Info, Input, Pager, Section, Select, StateCard, Textarea, Toggle, usePage, useTr } from '../shared/ui';
import { chipRow, fold, LOW, SearchBox, Title, Wrap } from './lib';
import { ReviewList } from './PeoplePages';

const Viewer3D = lazy(() => import('../studio/Viewer3D').then((m) => ({ default: m.Viewer3D })));
const toInt = (s: string) => Math.max(0, parseInt(s.replace(/[^\d]/g, ''), 10) || 0);
const CATEGORIES: [string, string, UniverseId][] = [['Accessoires', 'Accessories', 'cadeaux'], ['Supports', 'Stands', 'bureau'], ['Bureau', 'Desk', 'bureau'], ['Maison et déco', 'Home & decor', 'maison'], ['Éducatif', 'Learning', 'enfants']];
export const DeleteDialog: React.FC<{ open: boolean; onClose: () => void; onDelete: () => void }> = ({ open, onClose, onDelete }) => {
  const tr = useTr();
  return <Dialog open={open} onClose={onClose} danger icon={Trash2} title={tr('Supprimer définitivement ?', 'Delete for good?')} text={tr('Cette action ne peut pas être annulée.', 'This cannot be undone.')}><Btn full tone="danger" onClick={onDelete}>{tr('Supprimer', 'Delete')}</Btn><Btn full tone="outline" onClick={onClose}>{tr('Annuler', 'Cancel')}</Btn></Dialog>;
};

/* ---------------------------------------------------------------- A11 */
export const CatalogPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { products, reviews, upsertProduct, deleteProduct, lang } = useStore();
  const tr = useTr();
  const [tab, setTab] = useState<'p' | 'c' | 'r'>('p');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [hidden, setHidden] = useState(false);
  const [page, setPage] = useState(1);
  const [del, setDel] = useState<string | null>(null);
  const pending = reviews.filter((r) => r.status === 'pending').length;
  const list = products.filter((p) => (cat === 'all' || (cat === 'packs' ? p.isPack : !p.isPack && p.category === cat)) && (!hidden || !p.visible) && fold(`${p.name} ${p.nameEn} ${p.category}`).includes(fold(q)));
  const pg = usePage(list, 7, page);
  return (
    <Wrap className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5"><div className={chipRow}>{([['p', tr('Produits & packs', 'Products & packs')], ['c', tr('Couleurs & stocks', 'Colors & stock')], ['r', `${tr('Avis clients', 'Reviews')} (${pending})`]] as ['p' | 'c' | 'r', string][]).map(([id, l]) => <Chip key={id} on={tab === id} onClick={() => setTab(id)}>{l}</Chip>)}</div>{tab === 'p' && <Btn icon={Plus} onClick={() => navigate('product-edit', 'nouveau')}>{tr('Ajouter un produit', 'Add a product')}</Btn>}</div>
      {tab === 'c' ? <FilamentStock navigate={navigate} /> : tab === 'r' ? <ReviewList navigate={navigate} /> : (
        <>
          <div className="flex gap-2.5"><SearchBox className="flex-1" value={q} onChange={(v) => { setQ(v); setPage(1); }} label={tr('Rechercher un produit', 'Search a product')} /><Btn tone={hidden ? 'primary' : 'navy'} icon={EyeOff} aria-pressed={hidden} onClick={() => { setHidden(!hidden); setPage(1); }}>{tr('Masqués', 'Hidden')}</Btn></div>
          <div className={chipRow}>{[['all', tr('Tous', 'All')], ...CATEGORIES.map(([a, b]) => [a, lang === 'en' ? b : a]), ['packs', 'Packs']].map(([id, l]) => <Chip key={id} tone="yellow" on={cat === id} onClick={() => { setCat(id); setPage(1); }}>{l}</Chip>)}</div>
          {list.length ? <Card className="overflow-hidden"><ul>{pg.slice.map((p) => <li key={p.id} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3.5 border-b line"><span className={cx('w-15 h-15 rounded-xl overflow-hidden shrink-0', !p.visible && 'opacity-50')}><ProductThumb name={p.name} imageUrl={p.imageUrl} model3d={p.model3d} aspectClass="aspect-square" /></span><div className="flex-1 min-w-0"><p className="text-sm font-bold">{pname(p, lang)}{!p.visible && <span className="ink-3 font-medium"> · {tr('masqué', 'hidden')}</span>}</p><p className="text-xs ink-3">{p.isPack ? 'Pack' : lang === 'en' ? p.categoryEn : p.category} · {formatFcfa(p.basePrice)} · {p.leadTimeHours} h</p></div><div className="flex items-center gap-1.5 sm:gap-2 shrink-0 max-sm:flex-col"><span className="flex gap-1.5"><IconBtn icon={p.visible ? Eye : EyeOff} label={`${p.visible ? tr('Masquer', 'Hide') : tr('Afficher', 'Show')} ${p.name}`} className="border line-strong" onClick={() => upsertProduct({ ...p, visible: !p.visible })} /><IconBtn icon={Trash2} label={`${tr('Supprimer', 'Delete')} ${p.name}`} className="border line-strong" onClick={() => setDel(p.id)} /></span><Btn size="sm" tone="outline" className="!min-h-10" onClick={() => navigate(p.isPack ? 'pack-edit' : 'product-edit', p.id)}>{tr('Modifier', 'Edit')}</Btn></div></li>)}</ul><Pager {...pg} onPage={setPage} className="px-4 sm:px-6 py-4" /></Card>
            : <Card className="p-10 text-center text-sm ink-2">{tr('Aucun produit ici.', 'No products here.')}</Card>}
        </>
      )}
      <DeleteDialog open={!!del} onClose={() => setDel(null)} onDelete={() => { if (del) deleteProduct(del); setDel(null); }} />
    </Wrap>
  );
};

/* ---------------------------------------------------------------- W04 */
const usePhoto = () => {
  const { pushToast } = useStore();
  const tr = useTr();
  return (file: File | undefined, done: (url: string) => void) => {
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); done(c.toDataURL('image/webp', 0.8)); };
    img.onerror = () => { URL.revokeObjectURL(url); pushToast(tr('Cette image ne s’ouvre pas. Essayez-en une autre.', 'This image cannot be opened. Try another one.'), 'error'); };
    img.src = url;
  };
};
export const ProductEditPage: React.FC<{ id: string; navigate: NavigateAdmin }> = ({ id, navigate }) => {
  const { products, upsertProduct, deleteProduct, lang } = useStore();
  const tr = useTr();
  const isNew = id === 'nouveau';
  const p0 = products.find((p) => p.id === id);
  const base: Product = p0 || { id: '', name: '', nameEn: '', category: 'Accessoires', categoryEn: 'Accessories', universe: 'cadeaux', description: '', descriptionEn: '', basePrice: 0, leadTimeHours: 48, weightGrams: 20, printHours: 1, maxTextLength: 0, dimensionsCm: '', material: 'PLA+', model3d: 'stl-custom', customizable: false, visible: true, popularity: 60 };
  const [p, setP] = useState(base);
  const [n, setN] = useState({ price: isNew ? '' : String(base.basePrice), lead: String(base.leadTimeHours), max: String(base.maxTextLength) });
  const [err, setErr] = useState<Record<string, string>>({});
  const [del, setDel] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const readPhoto = usePhoto();
  if (!p0 && !isNew) return <StateCard icon={SearchX} title={tr('Produit introuvable', 'Product not found')} text={tr('Il a peut-être été supprimé.', 'It may have been deleted.')}><Btn full size="lg" onClick={() => navigate('catalog')}>{tr('Retour au catalogue', 'Back to catalog')}</Btn></StateCard>;
  const save = () => {
    const x: Record<string, string> = {};
    if (p.name.trim().length < 2) x.name = tr('Donnez un nom au produit.', 'Give the product a name.');
    if (!toInt(n.price)) x.price = tr('Indiquez un prix.', 'Enter a price.');
    if (!toInt(n.lead)) x.lead = tr('Indiquez un délai.', 'Enter a lead time.');
    if (isNew && !p.imageUrl) x.photo = tr('Ajoutez une photo.', 'Add a photo.');
    setErr(x);
    if (Object.keys(x).length) return;
    upsertProduct({ ...p, id: p.id || `prod-${Date.now()}`, name: p.name.trim(), nameEn: (p.nameEn || p.name).trim(), description: p.description || p.name, descriptionEn: p.descriptionEn || p.description || p.name, dimensionsCm: p.dimensionsCm || '—', basePrice: toInt(n.price), leadTimeHours: toInt(n.lead), maxTextLength: Math.min(24, toInt(n.max)) });
    navigate('catalog');
  };
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('catalog')} />
      <div className="grid lg:grid-cols-[1.13fr_1fr] gap-5 mt-3 items-start">
        <Card className="p-5 sm:p-6 space-y-4">
          <h1 className="font-display text-[1.5rem] font-extrabold">{isNew ? tr('Ajouter un produit', 'Add a product') : pname(base, lang)}</h1>
          <Field label={tr('Nom', 'Name')} error={err.name}><Input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
          <Field label={tr('Nom en anglais (optionnel)', 'English name (optional)')}><Input value={p.nameEn} onChange={(e) => setP({ ...p, nameEn: e.target.value })} /></Field>
          <Field label={tr('Catégorie', 'Category')}><Select value={p.category} onChange={(e) => { const c = CATEGORIES.find((x) => x[0] === e.target.value); if (c) setP({ ...p, category: c[0], categoryEn: c[1], universe: c[2] }); }}>{!CATEGORIES.some((c) => c[0] === p.category) && <option value={p.category}>{p.category}</option>}{CATEGORIES.map(([a, b]) => <option key={a} value={a}>{lang === 'en' ? b : a}</option>)}</Select></Field>
          <Field label={tr('Description', 'Description')}><Textarea rows={3} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} /></Field>
          <Field label={tr('Prix de base (FCFA)', 'Base price (FCFA)')} error={err.price}><Input inputMode="numeric" value={n.price} onChange={(e) => setN({ ...n, price: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label={tr('Délai (heures)', 'Lead time (hours)')} error={err.lead}><Input inputMode="numeric" value={n.lead} onChange={(e) => setN({ ...n, lead: e.target.value })} /></Field><Field label={tr('Texte maximum (caractères)', 'Maximum text (characters)')}><Input inputMode="numeric" value={n.max} onChange={(e) => setN({ ...n, max: e.target.value })} /></Field></div>
        </Card>
        <Card className="p-5 space-y-4">
          <div className="rounded-xl overflow-hidden"><ProductThumb name={p.name} imageUrl={p.imageUrl} model3d={p.model3d} aspectClass="aspect-[2/1]" /></div>
          <Btn full tone="outline" icon={Upload} onClick={() => file.current?.click()}>{p.imageUrl ? tr('Changer la photo', 'Change the photo') : tr('Ajouter une photo', 'Add a photo')}</Btn>
          <input ref={file} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label={tr('Photo du produit', 'Product photo')} onChange={(e) => { readPhoto(e.target.files?.[0], (url) => setP((x) => ({ ...x, imageUrl: url }))); e.target.value = ''; }} />
          {err.photo && <p role="alert" className="text-xs font-semibold accent">{err.photo}</p>}
          <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-bold">{tr('Visible sur le site', 'Visible on the site')}</p><p className="text-xs ink-3">{tr('Les clients peuvent le commander', 'Customers can order it')}</p></div><Toggle on={p.visible} onChange={(visible) => setP({ ...p, visible })} label={tr('Visible sur le site', 'Visible on the site')} /></div>
          <Btn full size="lg" className="!text-sm" onClick={save}>{tr('Enregistrer', 'Save')}</Btn>
          {!isNew && <Btn full size="lg" tone="danger" className="!text-sm" onClick={() => setDel(true)}>{tr('Supprimer le produit', 'Delete the product')}</Btn>}
        </Card>
      </div>
      <DeleteDialog open={del} onClose={() => setDel(false)} onDelete={() => { deleteProduct(id); navigate('catalog'); }} />
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A12 */
const finishName = (c: FilamentColor, tr: <T,>(a: T, b: T) => T) => ({ matte: tr('Mat', 'Matte'), satin: tr('Satiné', 'Satin'), glossy: tr('Brillant', 'Glossy') })[c.finish];
const FilamentStock: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { colors, updateColor, addColor, lang } = useStore();
  const tr = useTr();
  const [f, setF] = useState({ name: '', hex: '#C65D3B', stock: '1000' });
  const [err, setErr] = useState('');
  const low = colors.filter((c) => !c.available || c.stockGrams < LOW);
  const ok = colors.filter((c) => c.available && c.stockGrams >= LOW);
  const nm = (c: FilamentColor) => (lang === 'en' ? c.nameEn : c.name);
  return (
    <div className="space-y-5">
      {low.length > 0 && <section><h2 className="font-display text-[1.125rem] font-extrabold mb-3">{tr('À racheter d’abord', 'Restock first')}</h2><div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{low.map((c) => (
        <Card key={c.id} className={cx('p-4', c.available ? '!border-jeemko-yellow' : '!border-jeemko-red/50')}>
          <button type="button" onClick={() => navigate('filament-detail', c.id)} className="w-full flex items-start gap-3 text-left"><span className="w-10 h-10 rounded-xl border border-black/10" style={{ backgroundColor: c.hex }} /><span className="flex-1"><span className="block text-sm font-bold">{nm(c)}</span><span className="block text-xs ink-3">{finishName(c, tr)}</span></span><Badge dot={false} tone={c.available ? 'warn' : 'late'}>{c.available ? tr('Stock bas', 'Low stock') : tr('Rupture', 'Out of stock')}</Badge></button>
          <div className="flex justify-between text-xs mt-3 mb-1.5"><span className="ink-2">{tr('Restant', 'Remaining')}</span><strong className="tabular-nums">{c.stockGrams} g</strong></div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"><div className="h-full bg-jeemko-yellow" style={{ width: `${Math.min(100, (c.stockGrams / 1000) * 100)}%` }} /></div>
          <div className="flex flex-wrap gap-2 mt-3.5">{[250, 500, 1000].map((g) => <Btn key={g} size="sm" tone="outline" onClick={() => updateColor(c.id, { stockGrams: c.stockGrams + g, available: true })}>+{g} g</Btn>)}<Btn size="sm" tone="outline" className="ml-auto" disabled={!c.available && c.stockGrams === 0} title={!c.available && c.stockGrams === 0 ? tr('Ajoutez du stock d’abord', 'Add stock first') : undefined} onClick={() => updateColor(c.id, { available: !c.available })}>{c.available ? tr('Marquer rupture', 'Mark out of stock') : tr('Réactiver', 'Reactivate')}</Btn></div>
        </Card>
      ))}</div></section>}
      <section><h2 className="font-display text-[1.125rem] font-extrabold mb-3">{tr('En stock', 'In stock')}</h2><Card className="overflow-hidden">{ok.map((c) => <button key={c.id} type="button" onClick={() => navigate('filament-detail', c.id)} className="w-full flex items-center gap-3.5 px-4 sm:px-6 min-h-15 border-b line last:border-b-0 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40"><span className="w-8 h-8 rounded-lg border border-black/10" style={{ backgroundColor: c.hex }} /><span className="flex-1 text-sm font-bold">{nm(c)}</span><strong className="text-sm tabular-nums">{c.stockGrams} g</strong><span aria-hidden="true" className="ink-3">›</span></button>)}</Card></section>
      <Card className="p-5"><form noValidate className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (f.name.trim().length < 2) return setErr(tr('Donnez un nom à la couleur.', 'Give the color a name.')); const stock = toInt(f.stock); addColor({ id: `c-${Date.now()}`, name: f.name.trim(), nameEn: f.name.trim(), hex: f.hex, available: stock > 0, stockGrams: stock, guidedVisible: true, finish: 'satin' }); setF({ name: '', hex: '#C65D3B', stock: '1000' }); setErr(''); }}>
        <Field className="flex-1 min-w-48" label={tr('Nouvelle couleur PLA+', 'New PLA+ color')} error={err}><Input value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setErr(''); }} placeholder={tr('Ex. Terracotta', 'E.g. Terracotta')} /></Field>
        <Field label={tr('Teinte', 'Shade')} className="w-20"><Input type="color" value={f.hex} onChange={(e) => setF({ ...f, hex: e.target.value })} className="!p-1.5 cursor-pointer" /></Field>
        <Field label="Stock (g)" className="w-28"><Input inputMode="numeric" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></Field>
        <Btn type="submit" icon={Plus}>{tr('Ajouter', 'Add')}</Btn>
      </form></Card>
    </div>
  );
};
export const FilamentsPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { colors } = useStore();
  const tr = useTr();
  return <Wrap><Title title={tr('Stock de filaments', 'Filament stock')} text={tr(`${colors.length} bobines référencées · alerte sous ${LOW} g`, `${colors.length} spools listed · alert under ${LOW} g`)} /><FilamentStock navigate={navigate} /></Wrap>;
};

/* ---------------------------------------------------------------- A25 */
export const FilamentPage: React.FC<{ id: string; navigate: NavigateAdmin }> = ({ id, navigate }) => {
  const { colors, updateColor, lang } = useStore();
  const tr = useTr();
  const c = colors.find((x) => x.id === id);
  const [add, setAdd] = useState(0);
  if (!c) return <StateCard icon={SearchX} title={tr('Bobine introuvable', 'Spool not found')} text={tr('Elle n’est plus dans la liste.', 'It is no longer listed.')}><Btn full size="lg" onClick={() => navigate('filaments')}>{tr('Retour au stock', 'Back to stock')}</Btn></StateCard>;
  const low = c.stockGrams < LOW;
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('filaments')} />
      <div className="grid lg:grid-cols-[1.38fr_1fr] gap-5 mt-3 items-start">
        <div className="space-y-5">
          <Card className="p-5"><div className="flex items-center gap-4 mb-3.5"><span className="w-[4.5rem] h-[4.5rem] rounded-2xl border border-black/10" style={{ backgroundColor: c.hex }} /><div><h1 className="font-display text-[1.625rem] font-extrabold leading-tight">{lang === 'en' ? c.nameEn : c.name}</h1><p className="text-sm ink-2">{finishName(c, tr)}</p></div></div><Badge dot={false} tone={!c.available ? 'late' : low ? 'warn' : 'ok'}>{!c.available ? tr('Rupture', 'Out of stock') : low ? tr('Stock bas', 'Low stock') : tr('Stock suffisant', 'Enough stock')}</Badge></Card>
          <Section title="Stock" icon={Package}><div className="grid grid-cols-2 gap-2.5"><Info label={tr('Restant', 'Remaining')}>{c.stockGrams} g{add > 0 && ` + ${add} g`}</Info><Info label={tr('Alerte sous', 'Alert under')}>{LOW} g</Info><Info label={tr('Matière', 'Material')}>PLA+</Info><Info label={tr('Imprimante', 'Printer')}>Mingda Magician</Info></div><div className="flex flex-wrap gap-2.5 mt-3.5">{[250, 500, 1000].map((g) => <Btn key={g} tone="outline" icon={Plus} onClick={() => setAdd((x) => x + g)}>{g} g</Btn>)}{add > 0 && <Btn tone="ghost" icon={RotateCcw} onClick={() => setAdd(0)}>{tr('Annuler', 'Undo')}</Btn>}</div></Section>
        </div>
        <div className="space-y-5">
          <Section title="Actions" icon={Settings}><div className="space-y-2.5"><Btn full icon={Check} disabled={!add} onClick={() => { updateColor(c.id, { stockGrams: c.stockGrams + add, available: true }); setAdd(0); }}>{tr('Enregistrer', 'Save')}</Btn>{c.available ? <Btn full tone="danger" icon={CircleAlert} onClick={() => updateColor(c.id, { available: false })}>{tr('Marquer en rupture', 'Mark as out of stock')}</Btn> : <Btn full tone="outline" icon={CircleCheck} disabled={!c.stockGrams} onClick={() => updateColor(c.id, { available: true })}>{tr('Réactiver', 'Reactivate')}</Btn>}</div></Section>
          <Section title={tr('À savoir', 'Good to know')} icon={InfoIcon}><Checks items={tr(['Une couleur en rupture n’est plus proposée dans le studio.', `Sous ${LOW} g, une alerte apparaît pour penser à recommander.`], ['A color out of stock is no longer offered in the studio.', `Under ${LOW} g, an alert reminds you to restock.`])} /></Section>
        </div>
      </div>
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A13, A26 */
interface FileRow { code: string; kind: 'order' | 'quote'; name: string; dims?: string; stlId?: string; colorId?: string; who: string; at: string }
const useFiles = (): FileRow[] => {
  const { orders, quotes } = useStore();
  return [
    ...quotes.filter((q) => q.type === 'stl' || q.stlId).filter((q) => !q.orderCode).map((q): FileRow => ({ code: q.code, kind: 'quote', name: q.fileName || 'fichier.stl', dims: q.stlDimensionsMm, stlId: q.stlId, colorId: q.colorId, who: q.customerName, at: q.createdAt })),
    ...orders.flatMap((o) => o.items.filter((i) => i.config.stlFileName).slice(0, 1).map((i): FileRow => ({ code: o.code, kind: 'order', name: i.config.stlFileName!, dims: i.config.stlDimensionsMm, stlId: i.config.stlId, colorId: i.config.colorId, who: o.customerName, at: o.createdAt }))),
  ];
};
const useDownload = () => {
  const { getStlBuffer, pushToast } = useStore();
  const tr = useTr();
  return (f: FileRow) => {
    const buf = f.stlId ? getStlBuffer(f.stlId) : undefined;
    if (!buf) return pushToast(tr('Ce fichier n’est plus en mémoire sur cet appareil. Demandez-le au client.', 'This file is no longer in memory on this device. Ask the customer for it.'), 'info');
    const url = URL.createObjectURL(new Blob([buf], { type: 'model/stl' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    pushToast('Fichier téléchargé');
  };
};
export const FilesPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const files = useFiles();
  const { lang } = useStore();
  const tr = useTr();
  const dl = useDownload();
  return (
    <Wrap>
      <Title title={tr('Fichiers 3D', '3D files')} text={tr(`${files.length} fichier${files.length > 1 ? 's' : ''} lié${files.length > 1 ? 's' : ''} aux commandes et aux devis`, `${files.length} file${files.length > 1 ? 's' : ''} linked to orders and quotes`)} />
      <div className="grid md:grid-cols-2 gap-4">{files.map((f) => <Card key={f.code} className="p-4"><div className="flex gap-3.5"><span className="w-11 h-11 rounded-xl bg-[#FFF0C2] dark:bg-slate-800 text-jeemko-gold-brown dark:text-jeemko-yellow flex items-center justify-center shrink-0"><FileBox className="w-5 h-5" /></span><div className="min-w-0"><p className="text-sm font-bold break-all">{f.name}</p><p className="text-xs ink-3">{[f.who, f.dims].filter(Boolean).join(' · ')}</p><p className="text-xs font-semibold mt-0.5">{f.code} · {trData(f.at, lang)}</p></div></div><div className="flex gap-2.5 border-t line mt-3.5 pt-3.5"><Btn tone="outline" className="flex-1" icon={Box} onClick={() => navigate('file-detail', f.code)}>{tr('Aperçu 3D', '3D preview')}</Btn><Btn tone="ghost" icon={Download} aria-label={`${tr('Télécharger', 'Download')} ${f.name}`} onClick={() => dl(f)}>.STL</Btn></div></Card>)}</div>
      {!files.length && <Card className="p-10 text-center text-sm ink-2">{tr('Aucun fichier 3D pour le moment.', 'No 3D files yet.')}</Card>}
    </Wrap>
  );
};
export const FilePage: React.FC<{ id: string; navigate: NavigateAdmin }> = ({ id, navigate }) => {
  const f = useFiles().find((x) => x.code === id);
  const { colors, getStlBuffer, darkMode, lang } = useStore();
  const tr = useTr();
  const dl = useDownload();
  if (!f) return <StateCard icon={SearchX} title={tr('Fichier introuvable', 'File not found')} text={tr('Il n’est plus lié à une commande.', 'It is no longer linked to an order.')}><Btn full size="lg" onClick={() => navigate('files')}>{tr('Retour aux fichiers', 'Back to files')}</Btn></StateCard>;
  const buf = f.stlId ? getStlBuffer(f.stlId) : undefined;
  const c = colors.find((x) => x.id === f.colorId) || colors[0];
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('files')} />
      <div className="grid lg:grid-cols-[1.38fr_1fr] gap-5 mt-3 items-start">
        <Card className="overflow-hidden"><Suspense fallback={<div className="aspect-[4/3]" />}><Viewer3D modelKind="stl-custom" stlBuffer={buf} colorHex={c.hex} finish={c.finish} darkBg={darkMode} showControls={false} heightClass="aspect-[4/3]" /></Suspense>{!buf && <p className="p-4 text-xs ink-3 border-t line">{tr('Aperçu générique : le fichier d’origine n’est pas en mémoire sur cet appareil.', 'Generic preview: the original file is not in memory on this device.')}</p>}</Card>
        <div className="space-y-5">
          <Card className="p-5"><h1 className="font-display text-[1.375rem] font-extrabold break-all">{f.name}</h1><p className="text-sm ink-2 mb-3.5">{f.who}</p><div className="grid grid-cols-2 gap-2.5"><Info label="Dimensions">{f.dims || tr('À vérifier', 'To check')}</Info><Info label={f.kind === 'order' ? tr('Commande', 'Order') : tr('Demande', 'Request')}>{f.code}</Info><Info label={tr('Reçu le', 'Received')} className="col-span-2">{trData(f.at, lang)}</Info></div><div className="space-y-2.5 mt-4"><Btn full icon={Download} onClick={() => dl(f)}>{tr('Télécharger le fichier', 'Download the file')}</Btn><Btn full tone="outline" onClick={() => navigate(f.kind === 'order' ? 'order-detail' : 'quote-detail', f.code)}>{f.kind === 'order' ? tr('Ouvrir la commande', 'Open the order') : tr('Ouvrir la demande', 'Open the request')}</Btn></div></Card>
          <Section title={tr('Avant d’imprimer', 'Before printing')} icon={Layers}><Checks items={tr(['Vérifier l’épaisseur des parois.', 'Choisir le sens d’impression.', 'Confirmer le prix avec le client.'], ['Check the wall thickness.', 'Choose the print direction.', 'Confirm the price with the customer.'])} /></Section>
        </div>
      </div>
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A14, A27 */
export const PacksPage: React.FC<{ navigate: NavigateAdmin }> = ({ navigate }) => {
  const { products, lang } = useStore();
  const tr = useTr();
  return (
    <Wrap>
      <Title title={tr('Packs personnalisables', 'Custom packs')} text={tr('Définissez les articles inclus et les ajouts compatibles.', 'Set the included items and compatible add-ons.')}><Btn icon={Plus} onClick={() => navigate('pack-edit', 'nouveau')}>{tr('Nouveau pack', 'New pack')}</Btn></Title>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{products.filter((p) => p.isPack).map((p) => { const n = p.packProductIds?.length || 0; return <Card key={p.id} className="overflow-hidden flex flex-col"><ProductThumb name={p.name} imageUrl={p.imageUrl} model3d={p.model3d} aspectClass="aspect-[2/1]" /><div className="p-5 flex-1 flex flex-col"><div className="flex justify-between gap-2"><h2 className="font-display text-[1.0625rem] font-extrabold">{pname(p, lang)}</h2>{!p.visible && <Badge>{tr('Masqué', 'Hidden')}</Badge>}</div><p className="text-xs ink-3 mt-0.5">{n} {tr(n > 1 ? 'articles inclus' : 'article inclus', n > 1 ? 'items included' : 'item included')}</p><div className="flex items-center justify-between gap-3 mt-auto pt-4"><strong className="font-display tabular-nums">{formatFcfa(p.basePrice)}</strong><Btn tone="outline" onClick={() => navigate('pack-edit', p.id)}>{tr('Modifier', 'Edit')}</Btn></div></div></Card>; })}</div>
    </Wrap>
  );
};
export const PackEditPage: React.FC<{ id: string; navigate: NavigateAdmin; openPublic: (id: string) => void }> = ({ id, navigate, openPublic }) => {
  const { products, allProducts, findProduct, upsertProduct, deleteProduct, lang } = useStore();
  const tr = useTr();
  const isNew = id === 'nouveau';
  const p0 = products.find((x) => x.id === id && x.isPack);
  const base: Product = p0 || { id: '', name: '', nameEn: '', category: 'Packs', categoryEn: 'Packs', universe: 'cadeaux', description: '', descriptionEn: '', basePrice: 0, leadTimeHours: 72, weightGrams: 60, printHours: 4, maxTextLength: 0, dimensionsCm: '—', material: 'PLA+', model3d: 'desk-organizer', customizable: true, visible: true, isPack: true, packProductIds: [], compatibleProductIds: [], packGroup: 'bureau', popularity: 60 };
  const [p, setP] = useState(base);
  const [price, setPrice] = useState(isNew ? '' : String(base.basePrice));
  const [err, setErr] = useState('');
  const [del, setDel] = useState(false);
  const [pick, setPick] = useState('');
  if (!p0 && !isNew) return <StateCard icon={SearchX} title={tr('Pack introuvable', 'Pack not found')} text={tr('Il a peut-être été supprimé.', 'It may have been deleted.')}><Btn full size="lg" onClick={() => navigate('packs')}>{tr('Retour aux packs', 'Back to packs')}</Btn></StateCard>;
  const inc = p.packProductIds || [];
  const comp = p.compatibleProductIds || [];
  const left = allProducts.filter((x) => !x.isPack && !inc.includes(x.id) && !comp.includes(x.id));
  const save = () => {
    if (p.name.trim().length < 2) return setErr(tr('Donnez un nom au pack.', 'Give the pack a name.'));
    if (!inc.length) return setErr(tr('Ajoutez au moins un objet.', 'Add at least one object.'));
    if (!toInt(price)) return setErr(tr('Indiquez le prix du pack.', 'Enter the pack price.'));
    const items = inc.map(findProduct).filter((x): x is Product => !!x);
    upsertProduct({ ...p, id: p.id || `pack-${Date.now()}`, name: p.name.trim(), nameEn: p.nameEn || p.name.trim(), basePrice: toInt(price), packItems: items.map((x) => x.name), imageUrl: p.imageUrl || items[0]?.imageUrl, description: p.description || items.map((x) => x.name).join(', '), descriptionEn: p.descriptionEn || items.map((x) => x.nameEn).join(', ') });
    navigate('packs');
  };
  const list = (ids: string[], key: 'packProductIds' | 'compatibleProductIds') => <ul className="space-y-2.5">{ids.map((x) => { const it = findProduct(x); return it && <li key={x} className="soft border line rounded-xl p-2 flex items-center gap-3"><span className="w-12 h-12 rounded-lg overflow-hidden shrink-0"><ProductThumb name={it.name} imageUrl={it.imageUrl} model3d={it.model3d} aspectClass="aspect-square" /></span><span className="flex-1 text-sm font-bold">1 × {pname(it, lang)}<span className="block text-xs ink-3 font-medium">{formatFcfa(it.basePrice)}</span></span><IconBtn icon={Trash2} label={`${tr('Retirer', 'Remove')} ${it.name}`} onClick={() => setP({ ...p, [key]: ids.filter((y) => y !== x) })} /></li>; })}</ul>;
  return (
    <Wrap>
      <BackBtn onClick={() => navigate('packs')} />
      <div className="grid lg:grid-cols-[1.38fr_1fr] gap-5 mt-3 items-start">
        <div className="space-y-5">
          <Card className="p-5">{p.imageUrl && <div className="rounded-xl overflow-hidden mb-4"><ProductThumb name={p.name} imageUrl={p.imageUrl} model3d={p.model3d} aspectClass="aspect-[2/1]" /></div>}<Badge tone={p.visible ? 'ok' : 'neutral'} dot={false}>{p.visible ? tr('Publié', 'Published') : tr('Masqué', 'Hidden')}</Badge><h1 className="font-display text-[1.625rem] font-extrabold leading-tight mt-2.5">{p.name || tr('Nouveau pack', 'New pack')}</h1><p className="text-sm ink-2 mb-4">{inc.length} {tr(inc.length > 1 ? 'objets compris' : 'objet compris', inc.length > 1 ? 'objects included' : 'object included')}</p><Field label={tr('Nom du pack', 'Pack name')}><Input value={p.name} onChange={(e) => { setP({ ...p, name: e.target.value }); setErr(''); }} /></Field></Card>
          <Section title={tr('Objets du pack', 'Objects in the pack')} icon={Package}>{list(inc, 'packProductIds')}{comp.length > 0 && <><h3 className="text-sm font-bold mt-5 mb-2.5">{tr('Ajouts compatibles', 'Compatible add-ons')}</h3>{list(comp, 'compatibleProductIds')}</>}
            <div className="border-t line mt-4 pt-4"><Field label={tr('Ajouter un objet', 'Add an object')}><Select value={pick} onChange={(e) => setPick(e.target.value)}><option value="">{tr('Choisir…', 'Choose…')}</option>{left.map((x) => <option key={x.id} value={x.id}>{pname(x, lang)}</option>)}</Select></Field><div className="flex flex-wrap gap-2.5 mt-2.5"><Btn size="sm" tone="navy" className="!min-h-10" disabled={!pick} onClick={() => { setP({ ...p, packProductIds: [...inc, pick] }); setPick(''); setErr(''); }}>{tr('Inclure dans le pack', 'Include in the pack')}</Btn><Btn size="sm" tone="outline" className="!min-h-10" disabled={!pick} onClick={() => { setP({ ...p, compatibleProductIds: [...comp, pick] }); setPick(''); }}>{tr('Proposer en ajout', 'Offer as an add-on')}</Btn></div></div>
          </Section>
        </div>
        <div className="space-y-5">
          <Section title={tr('Prix', 'Price')} icon={Tag}><Field label={tr('Prix du pack (FCFA)', 'Pack price (FCFA)')}><Input inputMode="numeric" value={price} onChange={(e) => { setPrice(e.target.value); setErr(''); }} /></Field><p className="text-xs ink-3 mt-2">{tr('Total des objets séparés', 'Total of separate objects')} : {formatFcfa(inc.reduce((s, x) => s + (findProduct(x)?.basePrice || 0), 0))}</p></Section>
          <Section title="Actions" icon={Settings}><div className="space-y-2.5"><div className="flex items-center justify-between pb-1"><span className="text-sm font-bold">{tr('Visible sur le site', 'Visible on the site')}</span><Toggle on={p.visible} onChange={(visible) => setP({ ...p, visible })} label={tr('Visible sur le site', 'Visible on the site')} /></div>{err && <p role="alert" className="text-xs font-semibold accent">{err}</p>}<Btn full icon={Check} onClick={save}>{tr('Enregistrer', 'Save')}</Btn>{!isNew && <><Btn full tone="outline" icon={Eye} onClick={() => openPublic(id)}>{tr('Voir côté client', 'See as a customer')}</Btn><Btn full tone="danger" icon={Trash2} onClick={() => setDel(true)}>{tr('Supprimer', 'Delete')}</Btn></>}</div></Section>
        </div>
      </div>
      <DeleteDialog open={del} onClose={() => setDel(false)} onDelete={() => { deleteProduct(id); navigate('packs'); }} />
    </Wrap>
  );
};

/* ---------------------------------------------------------------- A15 */
export const CreationsPage: React.FC = () => {
  const { savedCreations, findProduct, lang } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  return (
    <Wrap>
      <Title title={tr('Créations clients', 'Customer creations')} />
      {savedCreations.length ? <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{savedCreations.map((c) => { const p = findProduct(c.productId); return <Card key={c.id} className="overflow-hidden"><ProductThumb name={c.productName} imageUrl={p?.imageUrl} model3d={p?.model3d || 'stl-custom'} aspectClass="aspect-[2/1]" /><div className="p-4"><p className="text-sm font-bold">{nameOf(c)}</p><p className="text-xs ink-3">{detailOf(c)}</p><p className="flex justify-between text-sm mt-2.5"><strong className="tabular-nums">{formatFcfa(c.estimatedPrice)}</strong><span className="text-xs ink-3">{trData(c.createdAt, lang)}</span></p></div></Card>; })}</div>
        : <Card className="py-14 px-5 text-center"><Palette className="w-9 h-9 mx-auto warn" /><p className="font-display text-xl font-extrabold mt-3">{tr('Aucune création enregistrée', 'No saved creations')}</p><p className="text-sm ink-2 mt-1">{tr('Les configurations enregistrées dans le Studio 3D apparaîtront ici.', 'Designs saved in the 3D Studio will appear here.')}</p></Card>}
    </Wrap>
  );
};
