import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Ban, Box, Check, Heart, Image as ImageIcon, Mic, Palette, ShieldCheck, Sparkles, Star, Tag, Type, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { dimsFor, hasSizes, priceFor, STUDIO_IDS } from '../../data/collection';
import type { CustomizationConfig, LogoPreset, Navigate, Product, ProductSize, TextFontStyle } from '../../types/jeemko';
import { computeDeposit, formatFcfa, sizeDimensions } from '../../utils/format';
import { listen } from '../../utils/speech';
import { CartIcon } from '../shared/CartIcon';
import { ProductThumb } from '../shared/ProductThumb';
import { Viewer3D } from '../studio/Viewer3D';
import { BackBtn, Btn, Card, cx, Input, Row, useTr } from '../shared/ui';
import { Qty } from './swatches';
import { COLOR_ONLY, useCustomizable, pname, shortColor, toCartItem, useItemDetail, useItemName } from './parts';

const tile = (on: boolean) => cx('relative rounded-xl border-2 transition-colors', on ? 'border-jeemko-yellow' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500');
const Tick = () => <span className="absolute -top-2 -right-2 z-10 w-5 h-5 rounded-full bg-jeemko-yellow text-jeemko-navy flex items-center justify-center"><Check className="w-3 h-3" strokeWidth={3} /></span>;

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

  const ids = STUDIO_IDS.includes(startId) || !findProduct(startId)?.customizable ? STUDIO_IDS : [startId, ...STUDIO_IDS];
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
  const [engraveOnly, setEngraveOnly] = useState(false);
  const modelsRef = useRef<HTMLDivElement>(null);
  const [listening, setListening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const product = models.find((m) => m.id === pid) || models[0];
  const color = colors.find((c) => c.id === colorId) || colors[0];
  const isColorOnly = (p: Product) => COLOR_ONLY.includes(p.id) || p.maxTextLength === 0;
  const colorOnly = isColorOnly(product);
  const max = Math.max(product.maxTextLength, 3);
  const sized = hasSizes(product.id);
  const unit = priceFor(product, sized ? size : 'S');
  const total = unit * qty;
  const inkHex: Record<string, string> = { black: '#14181F', white: '#F4F3EF', yellow: '#F6C343' };
  const shownText = colorOnly ? '' : text;
  const shownLogo: LogoPreset = colorOnly ? 'none' : logo;

  // Le texte reste lisible : on évite une encre identique à la couleur de l’objet.
  useEffect(() => {
    if (ink === colorId) setInk(colorId === 'black' ? 'white' : 'black');
  }, [colorId, ink]);
  useEffect(() => {
    if (text.length > max) setText((t) => t.slice(0, max));
  }, [max, text.length]);

  const config = (): CustomizationConfig => ({
    colorId: color.id, textColorId: ink, text: shownText.trim(), fontStyle: font, reliefStyle: 'relief', finish: color.finish,
    size: sized ? size : 'S', logoPreset: shownLogo,
    customLogoDataUrl: shownLogo === 'custom' ? logoFile?.url : undefined,
    customLogoName: shownLogo === 'custom' ? logoFile?.name : undefined,
  });
  const order = () => { setPendingCreation(toCartItem(product, config(), qty, unit)); navigate('review-creation'); };
  const add = () => addToCart(toCartItem(product, config(), qty, unit));
  const save = () => saveCreation({ productId: product.id, productName: product.name, config: config(), estimatedPrice: unit });

  const dictate = () => {
    const ok = listen(lang, (t) => setText(t.slice(0, max)), () => setListening(false));
    if (!ok) return pushToast(tr('La dictée n’est pas disponible sur ce navigateur.', 'Dictation is not available in this browser.'), 'info');
    setListening(true);
  };
  const pickLogo = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|svg\+xml|webp)$/.test(file.type)) return pushToast(tr('Choisissez un logo PNG, JPG ou SVG.', 'Choose a PNG, JPG or SVG logo.'), 'error');
    if (file.size > settings.limits.maxLogoMb * 1048576) return pushToast(tr(`Le logo dépasse ${settings.limits.maxLogoMb} Mo.`, `The logo is over ${settings.limits.maxLogoMb} MB.`), 'error');
    const r = new FileReader();
    r.onload = () => {
      // Réduit l’image pour qu’elle tienne dans la mémoire de l’appareil.
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 512 / Math.max(img.width || 512, img.height || 512));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round((img.width || 512) * k));
        c.height = Math.max(1, Math.round((img.height || 512) * k));
        c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
        setLogoFile({ url: c.toDataURL('image/png'), name: file.name });
        setLogo('custom');
        pushToast('Fichier ajouté');
      };
      img.onerror = () => pushToast(tr('Ce logo ne s’ouvre pas. Essayez un autre fichier.', 'This logo cannot be opened. Try another file.'), 'error');
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  };

  /* --- blocs partagés entre Guidé et Avancé --- */
  const modelGrid = (cols: string) => (<>
    {engraveOnly && <div className="flex flex-wrap items-center justify-between gap-2 mb-3" role="status"><span className="text-sm font-bold">{tr('Objets à graver', 'Objects to engrave')}</span><Btn size="sm" tone="outline" onClick={() => setEngraveOnly(false)}>{tr('Voir tous les objets', 'See all objects')}</Btn></div>}
    <div className={cx('grid gap-3', cols)}>
      {models.filter((m) => !engraveOnly || !isColorOnly(m)).map((m) => (
        <button key={m.id} type="button" aria-pressed={m.id === product.id} onClick={() => { setPid(m.id); setPhoto(false); }} className={cx(tile(m.id === product.id), 'text-left overflow-visible flex flex-col')}>
          {m.id === product.id && <Tick />}
          <span className="block w-full rounded-t-[0.625rem] overflow-hidden"><ProductThumb name={pname(m, lang)} imageUrl={m.imageUrl} model3d={m.model3d} aspectClass="aspect-[8/5]" /></span>
          <span className="px-2.5 py-2 block"><span className="block text-sm font-bold leading-tight">{pname(m, lang)}</span><span className="block text-xs ink-3 mt-0.5 tabular-nums">{formatFcfa(m.basePrice)}</span><span className="block text-xs font-semibold warn mt-1 leading-tight">{canChange(m)}</span></span>
        </button>
      ))}
    </div>
  </>);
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
  const showEngravable = () => {
    setEngraveOnly(true);
    if (mode === 'guided') goStep(0);
    else window.setTimeout(() => modelsRef.current?.scrollIntoView({ block: 'start' }), 30);
  };
  const onlyColorNote = (
    <div className="rounded-xl border border-jeemko-yellow/60 bg-jeemko-amber-light dark:bg-slate-800 p-4">
      <p className="text-sm font-medium flex gap-2.5"><Palette className="w-5 h-5 warn shrink-0" /><span>{tr('Désolé, cet objet se personnalise seulement par la couleur. Envie d’un prénom ou d’un logo ?', 'Sorry, only the color of this object can be changed. Would you like a name or a logo?')}</span></p>
      <Btn full className="mt-3" iconRight={ArrowRight} onClick={showEngravable}>{tr('Voir les objets à graver', 'See objects to engrave')}</Btn>
    </div>
  );
  const textBlock = colorOnly ? onlyColorNote : (
    <div className="space-y-4">
      <div>
        <div className="flex gap-2">
          <Input value={text} maxLength={max} onChange={(e) => setText(e.target.value)} aria-label={tr('Prénom ou texte', 'Name or text')} placeholder={tr('Ex. AWA', 'E.g. AWA')} className="!font-bold !text-[1rem]" />
          <button type="button" onClick={dictate} aria-pressed={listening} aria-label={tr('Dicter le texte', 'Dictate the text')} className={cx('w-12 rounded-xl border line-strong inline-flex items-center justify-center shrink-0', listening && 'bg-jeemko-yellow text-jeemko-navy animate-pulse')}><Mic className="w-5 h-5" /></button>
        </div>
        <p className="text-xs ink-3 mt-1.5 flex justify-between gap-2"><span>{listening ? tr('Je vous écoute…', 'Listening…') : tr('Touchez un exemple pour le voir sur l’objet', 'Tap an example to see it on the object')}</span><span className="tabular-nums">{text.length} / {max}</span></p>
        <div className="flex flex-wrap gap-2 mt-2.5">
          {['AWA', 'MOUSSA', 'FATOU', tr('MERCI', 'THANKS'), ''].map((w) => <button key={w || 'none'} type="button" aria-pressed={text === w} onClick={() => setText(w)} className={cx(tile(text === w), 'min-h-9 px-3 text-xs font-bold')}>{w || tr('Sans texte', 'No text')}</button>)}
        </div>
      </div>
      <div>
        <p className="text-sm font-bold mb-2">{tr('Style d’écriture', 'Lettering style')}</p>
        <div className="grid grid-cols-2 gap-2.5">
          {([['Bricolage', tr('Classique', 'Classic'), 'font-display font-extrabold'], ['Manrope', tr('Manuscrit', 'Script'), 'font-[Pacifico]']] as [TextFontStyle, string, string][]).map(([id, l, f]) => <button key={id} type="button" aria-pressed={font === id} onClick={() => setFont(id)} className={cx(tile(font === id), 'min-h-12 text-[1.0625rem]', f)}>{font === id && <Tick />}{l}</button>)}
        </div>
      </div>
      <div>
        <p className="text-sm font-bold mb-2">{tr('Couleur du texte et du logo', 'Text and logo color')}</p>
        <div className="grid grid-cols-3 gap-2.5">
          {([['black', tr('Noir', 'Black')], ['white', tr('Blanc', 'White')], ['yellow', tr('Jaune', 'Yellow')]]).map(([id, l]) => <button key={id} type="button" disabled={id === colorId} aria-pressed={ink === id} onClick={() => setInk(id)} className={cx(tile(ink === id), 'min-h-11 flex items-center justify-center gap-2 text-xs font-bold disabled:opacity-40')}><span className="w-5 h-5 rounded-full border border-black/10 dark:border-white/20" style={{ backgroundColor: inkHex[id] }} />{l}</button>)}
        </div>
      </div>
    </div>
  );
  const logoBlock = colorOnly ? onlyColorNote : (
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
  const orderBlock = (
    <div className="space-y-4">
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
      <Btn full size="lg" icon={Sparkles} onClick={order}>{tr('Commander maintenant', 'Order now')}</Btn>
      <div className="flex gap-2.5"><Btn full size="lg" tone="navy" onClick={add} className="flex-1 !text-sm"><CartIcon className="w-5 h-5" variant="add" />{tr('Ajouter au panier', 'Add to cart')}</Btn><Btn size="lg" tone="outline" onClick={save} className="!text-sm">{tr('Sauvegarder', 'Save')}</Btn></div>
      <p className="text-xs ink-3">{tr('L’atelier vérifie votre création, puis confirme le prix et le délai.', 'The workshop checks your design, then confirms the price and lead time.')}</p>
    </div>
  );

  const stepNames = tr(['Modèle', 'Couleur', 'Texte', 'Logo', 'Validation'], ['Model', 'Color', 'Text', 'Logo', 'Review']);
  const stepTitles = tr(['Choisir le modèle', 'Choisir la couleur', 'Ajouter un prénom', 'Ajouter un logo', 'Vérifier et commander'], ['Choose the model', 'Choose the color', 'Add a name', 'Add a logo', 'Check and order']);
  const nextNames = tr(['couleur', 'texte', 'logo', 'validation'], ['color', 'text', 'logo', 'review']);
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
              <Viewer3D modelKind={product.model3d} colorHex={color.hex} text={shownText} textColorHex={inkHex[ink] || '#14181F'} fontStyle={font} finish={color.finish} size={sized ? size : 'S'} logoPreset={shownLogo} customLogoDataUrl={logoFile?.url} darkBg={darkMode} showControls={false} heightClass="aspect-[4/3]" view={view} />
              {product.imageUrl && <div aria-hidden={!photo} className={cx('absolute inset-0 transition-opacity duration-200', photo ? 'opacity-100' : 'opacity-0 pointer-events-none')}><ProductThumb name={pname(product, lang)} imageUrl={product.imageUrl} model3d={product.model3d} aspectClass="h-full" /></div>}
            </div>
            <div className="p-3 sm:p-4 flex flex-wrap gap-2">
              {([['spin', '360°'], ['front', tr('Face', 'Front')], ['back', tr('Dos', 'Back')], ['side', tr('Profil', 'Side')]] as ['spin' | 'front' | 'back' | 'side', string][]).map(([k, l]) => <Btn key={k} tone="outline" size="sm" icon={k === 'spin' ? Box : undefined} aria-pressed={!photo && view.kind === k} className={cx('!min-h-10', !photo && view.kind === k && '!border-jeemko-yellow !border-2')} onClick={() => { setPhoto(false); setView((v) => ({ kind: k, n: v.n + 1 })); }}>{l}</Btn>)}
              {product.imageUrl && <Btn tone="outline" size="sm" icon={ImageIcon} aria-pressed={photo} className={cx('!min-h-10', photo && '!border-jeemko-yellow !border-2')} onClick={() => setPhoto(true)}>{tr('Photo réelle', 'Real photo')}</Btn>}
            </div>
          </Card>
          {mode === 'advanced' && <Card ref={modelsRef} className="p-5 sm:p-6 scroll-mt-20"><h2 className="text-sm font-bold mb-4">{tr('Choisissez votre objet', 'Choose your object')}</h2>{modelGrid('grid-cols-2 min-[26rem]:grid-cols-3 sm:grid-cols-4')}</Card>}
        </div>

        <div ref={panelRef} className="scroll-mt-20">
          {mode === 'guided' ? (
            <Card className="p-5 sm:p-6">
              <ol className="grid grid-cols-5 gap-1.5">
                {stepNames.map((s, i) => <li key={s}><button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => goStep(i)} className="w-full text-left"><span className={cx('block h-1.5 rounded-full', i <= step ? 'bg-jeemko-yellow' : 'bg-slate-200 dark:bg-slate-700')} /><span className={cx('block text-[0.6875rem] min-[26rem]:text-[0.8125rem] mt-1.5 tracking-tight', i === step ? 'font-extrabold' : 'font-semibold ink-2')}>{s}</span></button></li>)}
              </ol>
              <p className="text-xs font-bold ink-3 mt-6">{tr('Étape', 'Step')} {step + 1} {tr('sur', 'of')} 5</p>
              <h2 className="font-display text-[1.375rem] font-extrabold leading-tight">{stepTitles[step]}</h2>
              {step === 0 && <p className="text-xs ink-2 mt-1">{tr('Sous chaque objet : ce que vous pouvez changer.', 'Under each object: what you can change.')}</p>}
              <div className="mt-4">
                {step === 0 && modelGrid('grid-cols-2 min-[26rem]:grid-cols-3')}
                {step === 1 && colorGrid}
                {step === 2 && textBlock}
                {step === 3 && logoBlock}
                {step === 4 && (
                  <>
                    <dl className="soft border line rounded-xl px-4 py-3 mb-4 space-y-1.5">
                      <Row label={tr('Modèle', 'Model')}>{pname(product, lang)}</Row>
                      <Row label={tr('Couleur', 'Color')}>{shortColor(color, lang)}</Row>
                      <Row label={tr('Texte', 'Text')}>{shownText.trim() || tr('Sans texte', 'No text')}</Row>
                      <Row label="Logo">{shownLogo === 'none' ? tr('Sans logo', 'No logo') : shownLogo === 'custom' ? tr('Votre logo', 'Your logo') : shownLogo === 'jeemko' ? 'Jeemko' : shownLogo === 'heart' ? tr('Cœur', 'Heart') : tr('Étoile', 'Star')}</Row>
                    </dl>
                    {orderBlock}
                  </>
                )}
              </div>
              {step < 4 && <div className="soft border line rounded-xl px-3.5 py-2.5 mt-5 flex items-center justify-between gap-3 text-sm"><span className="min-w-0"><span className="block font-bold truncate">{pname(product, lang)}</span><span className="block text-xs ink-3 truncate">{[shortColor(color, lang), shownText.trim() && `« ${shownText.trim()} »`].filter(Boolean).join(' · ')}</span></span><strong className="tabular-nums whitespace-nowrap">{formatFcfa(unit)}</strong></div>}
              {step < 4 && <div className="flex gap-2.5 mt-3">{step > 0 && <Btn size="lg" tone="outline" icon={ArrowLeft} aria-label={tr('Étape précédente', 'Previous step')} onClick={() => goStep(step - 1)} />}<Btn full size="lg" tone="navy" iconRight={ArrowRight} onClick={() => goStep(step + 1)} className="!text-sm">{tr('Suivant', 'Next')} : {nextNames[step]}</Btn></div>}
            </Card>
          ) : (
            <div className="space-y-5">
              <Card className="p-5 sm:p-6"><div className="flex justify-between text-sm font-bold mb-3"><h2>{tr('Couleur de l’objet', 'Object color')}</h2><span className="text-jeemko-gold-brown dark:text-jeemko-yellow">{shortColor(color, lang)}</span></div>{colorGrid}</Card>
              <Card className="p-5 sm:p-6"><h2 className="text-sm font-bold mb-3">{tr('Prénom ou texte', 'Name or text')}</h2>{textBlock}</Card>
              {!colorOnly && <Card className="p-5 sm:p-6"><h2 className="text-sm font-bold mb-3">{tr('Logo ou motif', 'Logo or motif')}</h2>{logoBlock}</Card>}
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
          <Viewer3D modelKind={c.model3d} colorHex={color.hex} text={c.config.text} textColorHex={inkC?.hex} fontStyle={c.config.fontStyle} finish={c.config.finish} size={c.config.size} logoPreset={c.config.logoPreset} customLogoDataUrl={c.config.customLogoDataUrl} darkBg={darkMode} showControls={false} heightClass="aspect-[4/3]" />
          <div className="p-4"><p className="font-display font-extrabold text-[1.125rem]">{nameOf(c)}</p><p className="text-sm ink-2">{detailOf(c)}{product ? ` · ${dimsFor(sizeDimensions(product.dimensionsCm, c.config.size), lang === 'en')}` : ''}</p></div>
        </Card>
        <div className="space-y-4">
          <Card className="px-5 py-1.5">
            {checks.map(([I, a, b], i) => <div key={a} className={cx('flex gap-3.5 py-3.5', i > 0 && 'border-t line')}><span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-slate-800 ok flex items-center justify-center shrink-0"><I className="w-5 h-5" /></span><div><p className="text-sm font-bold">{a}</p><p className="text-xs ink-3">{b}</p></div></div>)}
          </Card>
          <Card className="p-5 space-y-3">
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
