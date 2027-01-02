import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Ban, Box, Check, Heart, Image as ImageIcon, LayoutGrid, Lightbulb, Mic, Palette, ShieldCheck, Sparkles, Star, Tag, Trash2, Type, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { dimsFor, hasSizes, photoFor, priceFor, STUDIO_IDS } from '../../data/collection';
import type { CustomizationConfig, LogoPreset, Navigate, Product, ProductSize, TextFontStyle } from '../../types/jeemko';
import { computeDeposit, formatFcfa, sizeDimensions } from '../../utils/format';
import { listen } from '../../utils/speech';
import { ProductThumb } from '../shared/ProductThumb';
import { TaggedPhoto } from '../shared/TagLabel';
import { Viewer3D } from '../studio/Viewer3D';
import { BackBtn, Btn, Card, cx, Input, Row, Textarea, useTr } from '../shared/ui';
import { Qty } from './swatches';
import { CartAddBtn, hasIdea, isTagged, TAG_TEXT_MAX, useCustomizable, pname, shortColor, toCartItem, useItemDetail, useItemName } from './parts';

const tile = (on: boolean) => cx('relative rounded-xl border-2 transition-colors', on ? 'border-jeemko-yellow' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500');
const Tick = () => <span className="absolute -top-2 -right-2 z-10 w-5 h-5 rounded-full bg-jeemko-yellow text-jeemko-navy flex items-center justify-center"><Check className="w-3 h-3" strokeWidth={3} /></span>;

const Free = () => {
  const tr = useTr();
  return <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 text-xs font-bold font-sans">{tr('Offerte', 'Free')}</span>;
};

/* ---------------------------------------------------------------- C05, C06 */
export const StudioPage: React.FC<{ params: Record<string, string>; navigate: Navigate }> = ({ params, navigate }) => {
  const { findProduct, colors, addToCart, saveCreation, savedCreations, pendingCreation, setPendingCreation, settings, darkMode, pushToast, lang } = useStore();
  const tr = useTr();
  const detail = useItemDetail();
  const canChange = useCustomizable();
  const saved = savedCreations.find((c) => c.id === params.creation);
  const resumed = params.resume === '1' ? pendingCreation : null;
  const init: Partial<CustomizationConfig> = saved?.config || resumed?.config || {};
  const startId = saved?.productId || resumed?.productId || params.productId || STUDIO_IDS[0];

  const first = findProduct(startId);
  const ids = STUDIO_IDS.includes(startId) || !first || first.isPack ? STUDIO_IDS : [startId, ...STUDIO_IDS];
  const models = ids.map(findProduct).filter((p): p is Product => !!p && p.visible);
  const colorList = colors.filter((c) => c.available);

  const [mode, setMode] = useState<'guided' | 'advanced'>(saved || resumed ? 'advanced' : 'guided');
  const [step, setStep] = useState(params.productId ? 1 : 0);
  const [pid, setPid] = useState(models.some((m) => m.id === startId) ? startId : models[0].id);
  const [colorId, setColorId] = useState(colorList.find((c) => c.id === (init.colorId || params.colorId))?.id || colorList[0]?.id || colors[0].id);
  const [text, setText] = useState(init.text ?? 'AWA');
  const [font, setFont] = useState<TextFontStyle>(init.fontStyle || 'Bricolage');
  const [ink, setInk] = useState(init.textColorId || 'black');
  const [logo, setLogo] = useState<LogoPreset>(init.logoPreset || 'none');
  const [logoFile, setLogoFile] = useState<{ url: string; name: string } | null>(init.customLogoDataUrl ? { url: init.customLogoDataUrl, name: init.customLogoName || 'Logo' } : null);
  const [size, setSize] = useState<ProductSize>(init.size || 'S');
  const [qty, setQty] = useState(resumed?.quantity || 1);
  const [view, setView] = useState<{ kind: 'spin' | 'front' | 'back' | 'side'; n: number }>({ kind: 'front', n: 0 });
  const [photo, setPhoto] = useState(false);
  const [tagColorId, setTagColorId] = useState(init.tagColorId || 'white');
  const [idea, setIdea] = useState(init.idea || '');
  const [ideaPhoto, setIdeaPhoto] = useState<{ url: string; name: string } | null>(init.ideaPhotoUrl ? { url: init.ideaPhotoUrl, name: init.ideaPhotoName || 'Photo' } : null);
  const [ideaOpen, setIdeaOpen] = useState(hasIdea(init as CustomizationConfig));
  const ideaRef = useRef<HTMLInputElement>(null);
  const [more, setMore] = useState(false);
  const [listening, setListening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const product = models.find((m) => m.id === pid) || models[0];
  const color = colors.find((c) => c.id === colorId) || colors[0];
  // Objet difficile à graver : le texte et le logo vont sur une étiquette offerte.
  const tagged = isTagged(product);
  const photoOnly = product.model3d === 'stl-custom';
  const max = tagged ? TAG_TEXT_MAX : Math.max(product.maxTextLength, 3);
  const tagColors = ['white', 'yellow', 'black', 'red'].map((id) => colors.find((c) => c.id === id && (c.available || c.id === 'white'))).filter((c): c is NonNullable<typeof c> => !!c);
  const tagColor = tagColors.find((c) => c.id === tagColorId) || tagColors[0];
  const under = tagged ? tagColor.id : colorId;
  /** Le jaune sur blanc, ou l’inverse, ne se lit pas sur une étiquette. */
  const badInk = (id: string) => id === under || (tagged && ['white', 'yellow'].includes(id) && ['white', 'yellow'].includes(under));
  const sized = hasSizes(product.id);
  const unit = priceFor(product, sized ? size : 'S');
  const total = unit * qty;
  const inkHex: Record<string, string> = { black: '#14181F', white: '#F4F3EF', yellow: '#F6C343' };
  const hasTag = tagged && (!!text.trim() || logo !== 'none');

  // Le texte reste lisible : on évite une encre trop proche de la couleur du fond.
  const unreadable = badInk(ink);
  useEffect(() => {
    if (unreadable) setInk(under === 'black' ? 'white' : 'black');
  }, [unreadable, under]);
  useEffect(() => {
    if (text.length > max) setText((t) => t.slice(0, max));
  }, [max, text.length]);

  const config = (): CustomizationConfig => ({
    colorId: color.id, textColorId: ink, text: text.trim(), fontStyle: font, reliefStyle: 'relief', finish: color.finish,
    size: sized ? size : 'S', logoPreset: logo,
    customLogoDataUrl: logo === 'custom' ? logoFile?.url : undefined,
    customLogoName: logo === 'custom' ? logoFile?.name : undefined,
    ...(hasTag ? { tag: true, tagColorId: tagColor.id } : {}),
    ...(idea.trim() ? { idea: idea.trim() } : {}),
    ...(ideaPhoto ? { ideaPhotoUrl: ideaPhoto.url, ideaPhotoName: ideaPhoto.name } : {}),
  });
  const order = () => { setPendingCreation(toCartItem(product, config(), qty, unit)); navigate('review-creation'); };
  const add = () => addToCart(toCartItem(product, config(), qty, unit));
  const save = () => saveCreation({ productId: product.id, productName: product.name, config: config(), estimatedPrice: unit });

  const dictate = () => {
    const ok = listen(lang, (t) => setText(t.slice(0, max)), () => setListening(false));
    if (!ok) return pushToast(tr('La dictée n’est pas disponible sur ce navigateur.', 'Dictation is not available in this browser.'), 'info');
    setListening(true);
  };
  /** Réduit l’image pour qu’elle tienne dans la mémoire de l’appareil. */
  const readImage = (file: File, side: number, type: 'image/png' | 'image/jpeg', done: (url: string) => void) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, side / Math.max(img.width || side, img.height || side));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round((img.width || side) * k));
        c.height = Math.max(1, Math.round((img.height || side) * k));
        const ctx = c.getContext('2d');
        if (ctx && type === 'image/jpeg') { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx?.drawImage(img, 0, 0, c.width, c.height);
        done(c.toDataURL(type, 0.75));
        pushToast('Fichier ajouté');
      };
      img.onerror = () => pushToast(tr('Cette image ne s’ouvre pas. Essayez un autre fichier.', 'This image cannot be opened. Try another file.'), 'error');
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  };
  const pickLogo = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|svg\+xml|webp)$/.test(file.type)) return pushToast(tr('Choisissez un logo PNG, JPG ou SVG.', 'Choose a PNG, JPG or SVG logo.'), 'error');
    if (file.size > settings.limits.maxLogoMb * 1048576) return pushToast(tr(`Le logo dépasse ${settings.limits.maxLogoMb} Mo.`, `The logo is over ${settings.limits.maxLogoMb} MB.`), 'error');
    readImage(file, 512, 'image/png', (url) => { setLogoFile({ url, name: file.name }); setLogo('custom'); });
  };
  const pickIdeaPhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return pushToast(tr('Choisissez une photo.', 'Choose a photo.'), 'error');
    readImage(file, 800, 'image/jpeg', (url) => setIdeaPhoto({ url, name: file.name }));
  };

  /* --- blocs partagés entre Guidé et Avancé --- */
  const modelGrid = (cols: string) => (
    <div className={cx('grid gap-3', cols)}>
      {models.map((m) => (
        <button key={m.id} type="button" aria-pressed={m.id === product.id} onClick={() => { setPid(m.id); setPhoto(false); setMore(false); setView((v) => ({ kind: 'front', n: v.n + 1 })); }} className={cx(tile(m.id === product.id), 'text-left overflow-visible flex flex-col')}>
          {m.id === product.id && <Tick />}
          <span className="block w-full rounded-t-[0.625rem] overflow-hidden"><ProductThumb name={pname(m, lang)} imageUrl={photoFor(m, colorId)} model3d={m.model3d} aspectClass="aspect-[8/5]" /></span>
          <span className="px-2.5 py-2 block"><span className="block text-sm font-bold leading-tight">{pname(m, lang)}</span><span className="block text-xs ink-3 mt-0.5 tabular-nums">{formatFcfa(m.basePrice)}</span><span className="block text-xs font-semibold warn mt-1 leading-tight">{canChange(m)}</span></span>
        </button>
      ))}
    </div>
  );
  // Un seul objet à l’écran : la liste ne s’ouvre que si la personne veut changer de modèle.
  const side = 'flex-1 min-h-16 rounded-xl soft border line-strong hover:border-slate-400 px-3 py-2 flex flex-col items-center justify-center gap-1.5 text-sm font-bold text-center leading-tight';
  const modelBlock = (cols: string) => more ? (
    <>
      {modelGrid(cols)}
      <Btn full tone="outline" className="mt-3" icon={ArrowLeft} onClick={() => setMore(false)}>{tr('Garder mon objet', 'Keep my object')}</Btn>
    </>
  ) : (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-xl border-2 border-jeemko-yellow overflow-hidden">
        <ProductThumb name={pname(product, lang)} imageUrl={photoFor(product, colorId)} model3d={product.model3d} aspectClass="aspect-[8/5]" />
        <div className="px-2.5 py-2"><p className="text-sm font-bold leading-tight">{pname(product, lang)}</p><p className="text-xs ink-3 mt-0.5 tabular-nums">{formatFcfa(product.basePrice)}</p><p className="text-xs font-semibold warn mt-1 leading-tight">{canChange(product)}</p></div>
      </div>
      <div className="flex flex-col gap-2.5">
        <button type="button" onClick={() => setMore(true)} className={side}><Box className="w-5 h-5" />{tr('Personnaliser un autre modèle', 'Customize another model')}</button>
        <button type="button" onClick={() => navigate('catalog')} className={side}><LayoutGrid className="w-5 h-5" />{tr('Voir le catalogue', 'See the catalog')}</button>
      </div>
    </div>
  );
  const colorGrid = (
    <div className="grid grid-cols-5 gap-2">
      {(mode === 'guided' ? colorList.filter((c) => c.id !== 'gold') : colorList).map((c) => (
        <button key={c.id} type="button" aria-pressed={c.id === colorId} onClick={() => { setColorId(c.id); setPhoto(false); }} className={cx(tile(c.id === colorId), 'soft py-2.5 px-0.5 flex flex-col items-center gap-1.5')}>
          {c.id === colorId && <Tick />}
          <span className="w-9 h-9 rounded-full border border-black/10 dark:border-white/20" style={{ backgroundColor: c.hex }} />
          <span className="text-[0.6875rem] min-[26rem]:text-[0.8125rem] font-bold leading-none">{shortColor(c, lang)}</span>
        </button>
      ))}
    </div>
  );
  const free = <Free />;
  const tagIntro = <p className="text-sm ink-2">{tr('Ajoutez votre touche : une étiquette avec un prénom, un message ou un logo.', 'Add your touch: a label with a name, a message or a logo.')}</p>;
  const textBlock = (
    <div className="space-y-4">
      {tagged && tagIntro}
      <div>
        <div className="flex gap-2">
          <Input value={text} maxLength={max} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} aria-label={tagged ? tr('Texte de l’étiquette', 'Label text') : tr('Prénom ou texte', 'Name or text')} placeholder={tr('Ex. AWA', 'E.g. AWA')} className="!font-bold !text-[1rem]" />
          <button type="button" onClick={dictate} aria-pressed={listening} aria-label={tr('Dicter le texte', 'Dictate the text')} className={cx('w-12 rounded-xl border line-strong inline-flex items-center justify-center shrink-0', listening && 'bg-jeemko-yellow text-jeemko-navy animate-pulse')}><Mic className="w-5 h-5" /></button>
        </div>
        <p className="text-xs ink-3 mt-1.5 flex justify-between gap-2"><span>{listening ? tr('Je vous écoute…', 'Listening…') : tr('Écrivez, dictez ou touchez un exemple', 'Type, dictate or tap an example')}</span><span className="tabular-nums whitespace-nowrap">{text.length} / {max}</span></p>
        <div className="flex flex-wrap gap-2 mt-2.5">
          {(tagged ? ['AWA', 'NDIEME', tr('MERCI', 'THANKS'), tr('BONNE FÊTE', 'HAPPY DAY'), ''] : ['AWA', 'NDIEME', 'MOUSSA', tr('MERCI', 'THANKS'), '']).map((w) => <button key={w || 'none'} type="button" aria-pressed={text === w && (!tagged || !!w || logo === 'none')} onClick={() => { setText(w); if (tagged && !w) setLogo('none'); }} className={cx(tile(text === w && (!tagged || !!w || logo === 'none')), 'min-h-9 px-3 text-xs font-bold')}>{w || (tagged ? tr('Sans étiquette', 'No label') : tr('Sans texte', 'No text'))}</button>)}
        </div>
      </div>
      <div>
        <p className="text-sm font-bold mb-2">{tr('Style d’écriture', 'Lettering style')}</p>
        <div className="grid grid-cols-2 gap-2.5">
          {([['Bricolage', tr('Classique', 'Classic'), 'font-display font-extrabold'], ['Manrope', tr('Manuscrit', 'Script'), 'font-[Pacifico]']] as [TextFontStyle, string, string][]).map(([id, l, f]) => <button key={id} type="button" aria-pressed={font === id} onClick={() => setFont(id)} className={cx(tile(font === id), 'min-h-12 text-[1.0625rem]', f)}>{font === id && <Tick />}{l}</button>)}
        </div>
      </div>
      {tagged && (
        <div>
          <p className="text-sm font-bold mb-2">{tr('Couleur de l’étiquette', 'Label color')}</p>
          <div className="grid grid-cols-4 gap-2">
            {tagColors.map((c) => <button key={c.id} type="button" aria-pressed={c.id === tagColor.id} onClick={() => setTagColorId(c.id)} className={cx(tile(c.id === tagColor.id), 'min-h-16 flex flex-col items-center justify-center gap-1.5 text-xs font-bold')}>{c.id === tagColor.id && <Tick />}<span className="w-6 h-6 rounded-full border border-black/10 dark:border-white/20" style={{ backgroundColor: c.hex }} />{shortColor(c, lang)}</button>)}
          </div>
        </div>
      )}
      <div>
        <p className="text-sm font-bold mb-2">{tr('Couleur du texte et du logo', 'Text and logo color')}</p>
        <div className="grid grid-cols-3 gap-2.5">
          {([['black', tr('Noir', 'Black')], ['white', tr('Blanc', 'White')], ['yellow', tr('Jaune', 'Yellow')]]).map(([id, l]) => <button key={id} type="button" disabled={badInk(id)} aria-pressed={ink === id} onClick={() => setInk(id)} className={cx(tile(ink === id), 'min-h-11 flex items-center justify-center gap-2 text-xs font-bold disabled:opacity-40')}><span className="w-5 h-5 rounded-full border border-black/10 dark:border-white/20" style={{ backgroundColor: inkHex[id] }} />{l}</button>)}
        </div>
      </div>
    </div>
  );
  const logoBlock = (
    <div>
      <div className="grid grid-cols-2 gap-2.5">
        {([['none', tr('Sans logo', 'No logo'), Ban], ['jeemko', tr('Logo Jeemko', 'Jeemko logo'), Tag], ['heart', tr('Cœur', 'Heart'), Heart], ['star', tr('Étoile', 'Star'), Star]] as [LogoPreset, string, React.ElementType][]).map(([id, l, I]) => (
          <button key={id} type="button" aria-pressed={logo === id} onClick={() => setLogo(id)} className={cx(tile(logo === id), 'h-[5.25rem] flex flex-col items-center justify-center gap-2 text-sm font-bold')}>
            {logo === id && <Tick />}
            <I className={cx('w-6 h-6', id === 'heart' && 'text-[#E11D48] fill-current', id === 'star' && 'fill-current')} />{l}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => fileRef.current?.click()} className={cx(tile(logo === 'custom'), 'mt-3 w-full p-3.5 flex items-center gap-3.5 text-left')}>
        {logo === 'custom' && logoFile ? <img src={logoFile.url} alt="" className="w-10 h-10 object-contain rounded-lg bg-white border line" /> : <Upload className="w-5 h-5 accent shrink-0" />}
        <span className="flex-1 min-w-0"><span className="block text-sm font-bold truncate">{logo === 'custom' && logoFile ? logoFile.name : tr('Importer un logo', 'Upload a logo')}</span><span className="block text-xs ink-3">{tr(`PNG, JPG ou SVG, ${settings.limits.maxLogoMb} Mo maximum`, `PNG, JPG or SVG, ${settings.limits.maxLogoMb} MB maximum`)}</span></span>
        <ArrowRight className="w-4 h-4 ink-3" />
      </button>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" className="sr-only" tabIndex={-1} aria-label={tr('Importer un logo', 'Upload a logo')} onChange={(e) => { pickLogo(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
  const ideaBlock = (
    <div className="soft border line rounded-xl">
      <button type="button" aria-expanded={ideaOpen} onClick={() => setIdeaOpen((v) => !v)} className="w-full p-3.5 flex items-center gap-3 text-left">
        <Lightbulb className="w-5 h-5 warn shrink-0" />
        <span className="flex-1 min-w-0"><span className="block text-sm font-bold">{tr('Une autre idée ?', 'Another idea?')}</span><span className="block text-xs ink-3">{tr('Une forme, un dessin, un détail : dites-le à l’atelier.', 'A shape, a drawing, a detail: tell the workshop.')}</span></span>
        <ArrowRight className={cx('w-4 h-4 ink-3 transition-transform', ideaOpen && 'rotate-90')} />
      </button>
      {ideaOpen && (
        <div className="px-3.5 pb-3.5 space-y-2.5">
          <Textarea rows={3} maxLength={300} value={idea} onChange={(e) => setIdea(e.target.value)} aria-label={tr('Décrivez votre idée', 'Describe your idea')} placeholder={tr('Décrivez votre idée', 'Describe your idea')} />
          {ideaPhoto
            ? <div className="flex items-center gap-3"><img src={ideaPhoto.url} alt="" className="w-14 h-14 rounded-lg object-cover" /><span className="flex-1 min-w-0 text-sm font-bold truncate">{ideaPhoto.name}</span><button type="button" onClick={() => setIdeaPhoto(null)} aria-label={tr('Retirer la photo', 'Remove the photo')} className="w-11 h-11 rounded-xl border line-strong inline-flex items-center justify-center"><Trash2 className="w-4 h-4" /></button></div>
            : <Btn full tone="outline" icon={ImageIcon} onClick={() => ideaRef.current?.click()}>{tr('Ajouter une photo', 'Add a photo')}</Btn>}
          <input ref={ideaRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label={tr('Ajouter une photo', 'Add a photo')} onChange={(e) => { pickIdeaPhoto(e.target.files?.[0]); e.target.value = ''; }} />
          <p className="text-xs ink-2">{tr('L’atelier vous confirme si c’est possible, et le prix, avant de fabriquer.', 'The workshop confirms if it is possible, and the price, before making it.')}</p>
        </div>
      )}
    </div>
  );
  const orderBlock = (
    <div className="space-y-4">
      {ideaBlock}
      {sized && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold">{tr('Taille', 'Size')}</span>
          <span className="flex gap-2">{(['S', 'M', 'L'] as ProductSize[]).map((s) => <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={cx(tile(size === s), 'w-12 h-11 text-sm font-bold')}>{s}</button>)}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-3"><span className="text-sm font-bold">{tr('Quantité', 'Quantity')}</span><Qty n={qty} onChange={setQty} /></div>
      <div className="rounded-xl bg-[#FFF0C2] dark:bg-slate-800 p-4">
        <p className="text-xs font-bold text-jeemko-gold-brown dark:text-jeemko-yellow">{tr('Prix estimé', 'Estimated price')}</p>
        <p className="font-display text-[1.875rem] leading-tight font-extrabold tabular-nums">{formatFcfa(total)}</p>
        <Row label={`${tr('Acompte', 'Deposit')} ${settings.depositPercent} %`} className="!text-xs">{formatFcfa(computeDeposit(total, settings.depositPercent))}</Row>
      </div>
      <div className="flex gap-2.5"><Btn full size="lg" icon={Sparkles} onClick={order}>{tr('Commander', 'Order now')}</Btn><CartAddBtn onAdd={add} /></div>
      <Btn full tone="outline" icon={Heart} onClick={save}>{tr('Sauvegarder ma création', 'Save my creation')}</Btn>
      <p className="text-xs ink-3">{tr('L’atelier vérifie votre création, puis confirme le prix et le délai.', 'The workshop checks your design, then confirms the price and lead time.')}</p>
    </div>
  );

  const stepNames = tagged ? tr(['Modèle', 'Couleur', 'Étiquette', 'Logo', 'Validation'], ['Model', 'Color', 'Label', 'Logo', 'Review']) : tr(['Modèle', 'Couleur', 'Texte', 'Logo', 'Validation'], ['Model', 'Color', 'Text', 'Logo', 'Review']);
  const stepTitles = tagged ? tr(['Choisir le modèle', 'Choisir la couleur', 'Ajouter une étiquette', 'Un logo sur l’étiquette', 'Vérifier et commander'], ['Choose the model', 'Choose the color', 'Add a label', 'A logo on the label', 'Check and order']) : tr(['Choisir le modèle', 'Choisir la couleur', 'Ajouter un prénom', 'Ajouter un logo', 'Vérifier et commander'], ['Choose the model', 'Choose the color', 'Add a name', 'Add a logo', 'Check and order']);
  const nextNames = tagged ? tr(['couleur', 'étiquette', 'logo', 'validation'], ['color', 'label', 'logo', 'review']) : tr(['couleur', 'texte', 'logo', 'validation'], ['color', 'text', 'logo', 'review']);
  const goStep = (n: number) => {
    setStep(n);
    if (window.innerWidth < 1024) window.setTimeout(() => panelRef.current?.scrollIntoView({ block: 'nearest' }), 30);
  };

  return (
    <div className="max-w-[79rem] mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={() => window.history.back()} aria-label={tr('Retour', 'Back')} className="w-10 h-10 rounded-xl surface border line-strong inline-flex items-center justify-center shrink-0"><ArrowLeft className="w-4 h-4" /></button>
          <div className="min-w-0">
            <h1 className="font-display text-[1.5rem] sm:text-[1.875rem] leading-tight font-extrabold tracking-tight">{pname(product, lang)}</h1>
            <p className="text-sm ink-2">{tr('À partir de', 'From')} <strong className="ink tabular-nums">{formatFcfa(product.basePrice)}</strong></p>
          </div>
        </div>
        <div className="flex p-1 rounded-2xl bg-slate-200 dark:bg-slate-800 max-sm:w-full" role="group" aria-label={tr('Mode du studio', 'Studio mode')}>
          {(['guided', 'advanced'] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cx('min-h-10 px-5 rounded-xl text-sm font-bold flex-1', mode === m ? 'bg-white dark:bg-jeemko-yellow text-jeemko-navy shadow-sm' : 'ink-2')}>{m === 'guided' ? tr('Guidé', 'Guided') : tr('Avancé', 'Advanced')}</button>)}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.42fr_1fr] gap-5 lg:gap-6 items-start">
        <div className={cx('space-y-6', mode === 'guided' && 'lg:sticky lg:top-20')}>
          <Card className="overflow-hidden">
            <div className="relative">
              {photoOnly
                ? <TaggedPhoto name={pname(product, lang)} imageUrl={product.imageUrl} model3d={product.model3d} config={config()} />
                : <Viewer3D modelKind={product.model3d} colorHex={color.hex} text={text} textColorHex={inkHex[ink] || '#14181F'} fontStyle={font} finish={color.finish} size={sized ? size : 'S'} logoPreset={logo} customLogoDataUrl={logoFile?.url} tagHex={hasTag ? tagColor.hex : undefined} darkBg={darkMode} showControls={false} heightClass="aspect-[4/3]" view={view} />}
              {!photoOnly && product.imageUrl && <div aria-hidden={!photo} className={cx('absolute inset-0 transition-opacity duration-200', photo ? 'opacity-100' : 'opacity-0 pointer-events-none')}><ProductThumb name={pname(product, lang)} imageUrl={photoFor(product, colorId)} model3d={product.model3d} aspectClass="h-full" /></div>}
            </div>
            {!photoOnly && <div className="p-3 sm:p-4 flex flex-wrap gap-2">
              {([['spin', '360°'], ['front', tr('Face', 'Front')], ['back', tr('Dos', 'Back')], ['side', tr('Profil', 'Side')]] as ['spin' | 'front' | 'back' | 'side', string][]).map(([k, l]) => <Btn key={k} tone="outline" size="sm" icon={k === 'spin' ? Box : undefined} aria-pressed={!photo && view.kind === k} className={cx('!min-h-10', !photo && view.kind === k && '!border-jeemko-yellow !border-2')} onClick={() => { setPhoto(false); setView((v) => ({ kind: k, n: v.n + 1 })); }}>{l}</Btn>)}
              {product.imageUrl && <Btn tone="outline" size="sm" icon={ImageIcon} aria-pressed={photo} className={cx('!min-h-10', photo && '!border-jeemko-yellow !border-2')} onClick={() => setPhoto(true)}>{'Photo'}</Btn>}
            </div>}
          </Card>
          {mode === 'advanced' && <Card className="p-5 sm:p-6"><h2 className="text-sm font-bold mb-4">{more ? tr('Choisissez votre objet', 'Choose your object') : tr('Votre objet', 'Your object')}</h2>{modelBlock('grid-cols-2 min-[26rem]:grid-cols-3 sm:grid-cols-4')}</Card>}
        </div>

        <div ref={panelRef} className="scroll-mt-20">
          {mode === 'guided' ? (
            <Card className="p-5 sm:p-6">
              <ol className="grid grid-cols-5 gap-1.5">
                {stepNames.map((s, i) => <li key={s}><button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => goStep(i)} className="w-full text-left"><span className={cx('block h-1.5 rounded-full', i <= step ? 'bg-jeemko-yellow' : 'bg-slate-200 dark:bg-slate-700')} /><span className={cx('block text-[0.6875rem] min-[26rem]:text-[0.8125rem] mt-1.5 tracking-tight', i === step ? 'font-extrabold' : 'font-semibold ink-2')}>{s}</span></button></li>)}
              </ol>
              <p className="text-xs font-bold ink-3 mt-6">{tr('Étape', 'Step')} {step + 1} {tr('sur', 'of')} 5</p>
              <h2 className="font-display text-[1.375rem] font-extrabold leading-tight flex flex-wrap items-center gap-x-3 gap-y-1">{step === 0 && !more ? tr('Votre objet', 'Your object') : stepTitles[step]}{tagged && step === 2 && free}</h2>
              {step === 0 && more && <p className="text-xs ink-2 mt-1">{tr('Sous chaque objet : ce que vous pouvez changer.', 'Under each object: what you can change.')}</p>}
              <div className="mt-4">
                {step === 0 && modelBlock('grid-cols-2 min-[26rem]:grid-cols-3')}
                {step === 1 && colorGrid}
                {step === 2 && textBlock}
                {step === 3 && logoBlock}
                {step === 4 && (
                  <>
                    <dl className="soft border line rounded-xl px-4 py-3 mb-4 space-y-1.5">
                      <Row label={tr('Modèle', 'Model')}>{pname(product, lang)}</Row>
                      <Row label={tr('Couleur', 'Color')}>{shortColor(color, lang)}</Row>
                      <Row label={tagged ? tr('Étiquette', 'Label') : tr('Texte', 'Text')}>{hasTag ? (text.trim() ? `« ${text.trim()} »` : tr('Avec un logo', 'With a logo')) : tagged ? tr('Sans étiquette', 'No label') : text.trim() || tr('Sans texte', 'No text')}</Row>
                      {hasTag && <Row label={tr('Couleur de l’étiquette', 'Label color')}>{shortColor(tagColor, lang)}</Row>}
                      {hasTag && <Row label={tr('Prix de l’étiquette', 'Label price')}>{free}</Row>}
                      <Row label="Logo">{logo === 'none' ? tr('Sans logo', 'No logo') : logo === 'custom' ? tr('Votre logo', 'Your logo') : logo === 'jeemko' ? 'Jeemko' : logo === 'heart' ? tr('Cœur', 'Heart') : tr('Étoile', 'Star')}</Row>
                    </dl>
                    {orderBlock}
                  </>
                )}
              </div>
              {step < 4 && <div className="soft border line rounded-xl px-3.5 py-2.5 mt-5 flex items-center justify-between gap-3 text-sm"><span className="min-w-0"><span className="block font-bold truncate">{pname(product, lang)}</span><span className="block text-xs ink-3 truncate">{[shortColor(color, lang), text.trim() && `« ${text.trim()} »`].filter(Boolean).join(' · ')}</span></span><strong className="tabular-nums whitespace-nowrap">{formatFcfa(unit)}</strong></div>}
              {step < 4 && <div className="flex gap-2.5 mt-3">{step > 0 && <Btn size="lg" tone="outline" icon={ArrowLeft} aria-label={tr('Étape précédente', 'Previous step')} onClick={() => goStep(step - 1)} />}<Btn full size="lg" tone="navy" iconRight={ArrowRight} onClick={() => goStep(step + 1)} className="!text-sm">{tr('Suivant', 'Next')} : {nextNames[step]}</Btn></div>}
            </Card>
          ) : (
            <div className="space-y-5">
              <Card className="p-5 sm:p-6"><div className="flex justify-between text-sm font-bold mb-3"><h2>{tr('Couleur de l’objet', 'Object color')}</h2><span className="text-jeemko-gold-brown dark:text-jeemko-yellow">{shortColor(color, lang)}</span></div>{colorGrid}</Card>
              <Card className="p-5 sm:p-6"><h2 className="text-sm font-bold mb-3 flex items-center gap-2.5">{tagged ? <>{tr('Ajouter une étiquette', 'Add a label')}{free}</> : tr('Prénom ou texte', 'Name or text')}</h2>{textBlock}</Card>
              <Card className="p-5 sm:p-6"><h2 className="text-sm font-bold mb-3">{tagged ? tr('Un logo sur l’étiquette', 'A logo on the label') : tr('Logo ou motif', 'Logo or motif')}</h2>{logoBlock}</Card>
              <Card className="p-5 sm:p-6">{orderBlock}</Card>
            </div>
          )}
        </div>
      </div>

      <h2 className="font-display text-xl font-extrabold mt-9 mb-3.5">{tr('Vous avez déjà une idée ?', 'Already have an idea?')}</h2>
      <div className="grid md:grid-cols-3 gap-3.5">
        {([
          ['atelier-imprimante-vase', tr('Mon fichier 3D', 'My 3D file'), tr('Importer un modèle 3D', 'Upload a 3D model'), () => navigate('custom', { tab: 'stl' })],
          ['deco-libellule', tr('Partir d’une photo', 'Start from a photo'), tr('L’atelier modélise pour vous', 'The workshop models it for you'), () => navigate('custom', { tab: 'photo' })],
          ['noel-cadeaux', tr('Composer un pack', 'Build a pack'), tr('Bureau, Noël ou éducatif', 'Desk, Christmas or learning'), () => navigate('packs')],
        ] as [string, string, string, () => void][]).map(([img, a, b, go]) => (
          <button key={img} type="button" onClick={go} className="jeemko-card surface border line rounded-2xl p-3 flex items-center gap-3.5 text-left">
            <img src={`photos/${img}.webp`} alt="" loading="lazy" className="w-[4.5rem] h-[4.5rem] rounded-xl object-cover" />
            <span className="flex-1"><span className="block text-sm font-bold">{a}</span><span className="block text-xs ink-3">{b}</span></span>
            <ArrowRight className="w-4 h-4 mr-1.5" />
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{detail({ productId: product.id, config: config() })}</p>
    </div>
  );
};

/* ---------------------------------------------------------------- V01 */
export const ReviewCreationPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { pendingCreation: c, setPendingCreation, addToCart, colors, darkMode, lang, findProduct } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  const done = useRef(false);
  useEffect(() => {
    if (!c && !done.current) navigate('studio');
  }, [c, navigate]);
  if (!c) return null;
  const color = colors.find((x) => x.id === c.config.colorId) || colors[0];
  const inkC = colors.find((x) => x.id === c.config.textColorId);
  const product = findProduct(c.productId);
  const checks: [React.ElementType, string, string][] = [
    [Type, tr('Texte lisible', 'Readable text'), tr('L’atelier relit le texte et le logo avant d’imprimer', 'The workshop proofreads the text and logo before printing')],
    [ShieldCheck, tr('Pièce solide', 'Solid piece'), tr('Épaisseur de 3 mm partout', '3 mm thick throughout')],
    [Palette, tr('Couleur', 'Color'), tr('La teinte peut varier un peu selon la bobine', 'The shade may vary slightly between spools')],
  ];
  return (
    <div className="max-w-[64rem] mx-auto px-4 sm:px-6 pt-4 pb-8">
      <BackBtn />
      <h1 className="font-display text-[1.875rem] sm:text-[2.125rem] font-extrabold tracking-tight mt-1">{tr('Vérifiez votre création', 'Check your creation')}</h1>
      <p className="ink-2 font-medium mt-1 mb-5">{tr('Voici ce que l’atelier va imprimer.', 'This is what the workshop will print.')}</p>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <Card className="overflow-hidden">
          {c.model3d === 'stl-custom' && !c.config.stlFileName
            ? <TaggedPhoto name={nameOf(c)} imageUrl={c.imageUrl} model3d={c.model3d} config={c.config} />
            : <Viewer3D modelKind={c.model3d} colorHex={color.hex} text={c.config.text} textColorHex={inkC?.hex} fontStyle={c.config.fontStyle} finish={c.config.finish} size={c.config.size} logoPreset={c.config.logoPreset} customLogoDataUrl={c.config.customLogoDataUrl} tagHex={c.config.tag ? colors.find((x) => x.id === c.config.tagColorId)?.hex : undefined} darkBg={darkMode} showControls={false} heightClass="aspect-[4/3]" />}
          <div className="p-4"><p className="font-display font-extrabold text-[1.125rem]">{nameOf(c)}</p><p className="text-sm ink-2">{detailOf(c)}{product ? ` · ${dimsFor(sizeDimensions(product.dimensionsCm, c.config.size), lang === 'en')}` : ''}</p></div>
        </Card>
        <div className="space-y-4">
          <Card className="px-5 py-1.5">
            {checks.map(([I, a, b], i) => <div key={a} className={cx('flex gap-3.5 py-3.5', i > 0 && 'border-t line')}><span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-slate-800 ok flex items-center justify-center shrink-0"><I className="w-5 h-5" /></span><div><p className="text-sm font-bold">{a}</p><p className="text-xs ink-3">{b}</p></div></div>)}
          </Card>
          <Card className="p-5 space-y-3">
            {c.config.tag && <Row label={tr('Étiquette', 'Label')}><Free /></Row>}
            {hasIdea(c.config) && <div className="soft border line rounded-xl p-3.5 text-sm"><p className="font-bold flex items-center gap-2"><Lightbulb className="w-4 h-4 warn" />{tr('Idée à confirmer', 'Idea to be confirmed')}</p>{c.config.idea && <p className="ink-2 mt-1 break-words">{c.config.idea}</p>}<p className="text-xs ink-3 mt-1">{tr('L’atelier vous confirme si c’est possible, et le prix, avant de fabriquer.', 'The workshop confirms if it is possible, and the price, before making it.')}</p></div>}
            {c.quantity > 1 && <Row label={`${c.quantity} × ${nameOf(c)}`}>{formatFcfa(c.unitPrice)}</Row>}
            <Row label="Total" strong className="!text-[1.125rem]">{formatFcfa(c.unitPrice * c.quantity)}</Row>
            <Btn full size="lg" icon={Check} onClick={() => { done.current = true; addToCart(c); setPendingCreation(null); navigate('cart'); }}>{tr('Valider et ajouter au panier', 'Approve and add to cart')}</Btn>
            <Btn full size="lg" tone="outline" onClick={() => navigate('studio', { resume: '1' })}>{tr('Modifier', 'Edit')}</Btn>
          </Card>
        </div>
      </div>
    </div>
  );
};
