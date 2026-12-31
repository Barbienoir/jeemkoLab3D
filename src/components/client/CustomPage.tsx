import React, { useRef, useState } from 'react';
import { ArrowRight, Box, Camera, CircleCheck, FileWarning, FileX, Lightbulb, LoaderCircle, RefreshCw, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Navigate, QuoteType, UniverseId } from '../../types/jeemko';
import { buildWhatsappUrl, formatFcfa, normalizePhone } from '../../utils/format';
import type { StlAnalysisResult } from '../studio/stlParser';
import { Btn, Card, cx, Field, Input, Select, StateCard, Textarea, useTr } from '../shared/ui';
import { Eyebrow, shortColor } from './parts';

const Viewer3D = React.lazy(() => import('../studio/Viewer3D').then((m) => ({ default: m.Viewer3D })));
type Tab = 'idea' | 'photo' | 'stl';

export const CustomPage: React.FC<{ params: Record<string, string>; navigate: Navigate }> = ({ params, navigate }) => {
  const { colors, settings, createQuote, storeStlBuffer, darkMode, pushToast, lang, accounts, currentAccountId } = useStore();
  const tr = useTr();
  const account = accounts.find((a) => a.id === currentAccountId);
  const [tab, setTab] = useState<Tab>(params.tab === 'photo' || params.tab === 'stl' ? params.tab : 'idea');
  const [b2b, setB2b] = useState(params.b2b === '1');
  const [title, setTitle] = useState(params.refProduct || '');
  const [details, setDetails] = useState('');
  const [universe, setUniverse] = useState<UniverseId>('bureau');
  const [qty, setQty] = useState(params.b2b === '1' ? '20' : '1');
  const [colorId, setColorId] = useState(colors.find((c) => c.available)?.id || 'yellow');
  const [name, setName] = useState(account?.name || '');
  const [org, setOrg] = useState('');
  const [phone, setPhone] = useState(account?.phone || '');
  const [wish, setWish] = useState('');
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  const [stl, setStl] = useState<{ id: string; name: string; buffer: ArrayBuffer; r: StlAnalysisResult } | null>(null);
  const [stlState, setStlState] = useState<'idle' | 'reading' | 'analysing' | 'refused'>('idle');
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const stlRef = useRef<HTMLInputElement>(null);
  const color = colors.find((c) => c.id === colorId) || colors[0];
  const quantity = Math.min(9999, Math.max(1, parseInt(qty, 10) || 1));

  const pickPhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return pushToast(tr('Choisissez une image PNG, JPG ou WEBP.', 'Choose a PNG, JPG or WEBP image.'), 'error');
    if (file.size > settings.limits.maxLogoMb * 1048576) return pushToast(tr(`La photo dépasse ${settings.limits.maxLogoMb} Mo.`, `The photo is over ${settings.limits.maxLogoMb} MB.`), 'error');
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 900 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
        setPhoto({ url: c.toDataURL('image/jpeg', 0.8), name: file.name });
        setErr((e) => ({ ...e, file: '' }));
        pushToast('Fichier ajouté');
      };
      img.onerror = () => pushToast(tr('Cette image ne s’ouvre pas. Essayez-en une autre.', 'This image cannot be opened. Try another one.'), 'error');
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  };

  const pickStl = async (file?: File) => {
    if (!file) return;
    setStl(null);
    setErr((e) => ({ ...e, file: '' }));
    if (!/\.stl$/i.test(file.name) || file.size > settings.limits.maxStlMb * 1048576) return setStlState('refused');
    setStlState('reading');
    setProgress(0);
    try {
      const parser = import('../studio/stlParser');
      const buffer = await new Promise<ArrayBuffer>((ok, ko) => {
        const fr = new FileReader();
        fr.onprogress = (e) => { if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100)); };
        fr.onload = () => ok(fr.result as ArrayBuffer);
        fr.onerror = () => ko(fr.error);
        fr.readAsArrayBuffer(file);
      });
      setStlState('analysing');
      const { analyzeStlBuffer } = await parser;
      await new Promise((r) => window.setTimeout(r, 350));
      const r = analyzeStlBuffer(buffer, settings.pricing);
      if (!r.triangles) throw new Error('empty');
      const id = `stl-${Date.now()}`;
      storeStlBuffer(id, buffer);
      setStl({ id, name: file.name, buffer, r });
      setStlState('idle');
      if (!title) setTitle(file.name.replace(/\.stl$/i, ''));
    } catch {
      setStlState('refused');
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (tab === 'idea' && !title.trim() && !details.trim()) x.title = tr('Décrivez votre idée en quelques mots.', 'Describe your idea in a few words.');
    if (tab === 'photo' && !photo) x.file = tr('Ajoutez une photo ou un croquis.', 'Add a photo or a sketch.');
    if (tab === 'stl' && !stl) x.file = tr('Choisissez un fichier 3D.', 'Choose a 3D file.');
    if (name.trim().length < 2) x.name = tr('Indiquez votre nom.', 'Enter your name.');
    if (normalizePhone(phone).length !== 9) x.phone = tr('Le numéro doit avoir 9 chiffres.', 'The number must have 9 digits.');
    setErr(x);
    if (Object.keys(x).length) {
      window.setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"], [data-file-error]')?.focus(), 30);
      return;
    }
    const type: QuoteType = b2b ? 'b2b' : tab;
    const q = createQuote({
      type, universe, quantity, colorId, customerName: name, customerPhone: phone,
      title: title.trim() || (tab === 'photo' ? 'Création depuis une photo' : 'Projet sur mesure'),
      details: details.trim() || (tab === 'stl' ? 'Impression selon le fichier 3D joint.' : tab === 'photo' ? 'Voir la photo jointe.' : title.trim()),
      customerOrg: b2b ? org : undefined,
      desiredDeadlineOrBudget: wish.trim() || undefined,
      fileName: tab === 'stl' ? stl?.name : tab === 'photo' ? photo?.name : undefined,
      filePreviewDataUrl: tab === 'photo' ? photo?.url : undefined,
      ...(tab === 'stl' && stl ? {
        stlDimensionsMm: stl.r.dimensionsLabel, stlVolumeCm3: stl.r.volumeCm3, stlId: stl.id,
        estimatedGrams: stl.r.estimatedGrams * quantity,
        estimatedHours: Math.round(stl.r.estimatedHours * quantity * 10) / 10,
        calculatedPrice: stl.r.estimatedPrice * quantity,
      } : {}),
    });
    setSent(q.code);
    window.scrollTo(0, 0);
  };

  if (sent) {
    return (
      <StateCard icon={CircleCheck} tone="ok" title={tr('Votre demande est prête', 'Your request is ready')} text={tr('Envoyez-la à l’atelier sur WhatsApp. Il confirme le prix final sous 24 h.', 'Send it to the workshop on WhatsApp. The final price is confirmed within 24 h.')}>
        <p className="text-sm font-bold accent">{sent}</p>
        {(photo || stl) && tab !== 'idea' && <p className="text-sm font-semibold">{tr('Pensez à joindre votre fichier dans la conversation.', 'Remember to attach your file in the chat.')}</p>}
        <Btn full size="lg" tone="whatsapp" href={buildWhatsappUrl(settings.whatsappPhone, [
          `Bonjour Jeemko Lab, voici ma demande ${sent}.`, title.trim(), details.trim(), `Quantité : ${quantity}`, `Couleur : ${color.name}`,
          b2b && org.trim() ? `Organisation : ${org.trim()}` : '', wish.trim() ? `Délai ou budget : ${wish.trim()}` : '',
          tab === 'stl' && stl ? `Fichier 3D : ${stl.name} (${stl.r.dimensionsLabel})` : tab === 'photo' && photo ? `Photo : ${photo.name}` : '', `${name.trim()} · ${phone.trim()}`,
        ].filter(Boolean).join('\n'))}>{tr('Envoyer sur WhatsApp', 'Send on WhatsApp')}</Btn>
        <Btn full size="lg" tone="outline" onClick={() => navigate('quote-detail', { code: sent })}>{tr('Voir ma demande', 'See my request')}</Btn>
        <Btn full size="lg" tone="outline" onClick={() => navigate('home')}>{tr('Retour à l’accueil', 'Back to home')}</Btn>
      </StateCard>
    );
  }

  const tabs: [Tab, string, React.ElementType][] = [
    ['idea', tr('J’ai une idée', 'I have an idea'), Lightbulb],
    ['photo', tr('J’ai une photo / croquis', 'I have a photo / sketch'), Camera],
    ['stl', tr('J’ai un fichier 3D', 'I have a 3D file'), Box],
  ];
  const drop = 'w-full rounded-2xl border-2 border-dashed line-strong soft p-6 text-center hover:border-jeemko-yellow';

  return (
    <div className="max-w-[60rem] mx-auto px-4 sm:px-6 pt-7 pb-8">
      <Eyebrow className="accent">{tr('Sur mesure', 'Custom')}</Eyebrow>
      <h1 className="font-display text-[1.875rem] sm:text-[2.25rem] leading-tight font-extrabold tracking-tight">{tr('Donnez vie à une pièce unique', 'Bring a unique piece to life')}</h1>
      <p className="ink-2 mt-2 max-w-2xl">{tr('Partez d’une idée, d’une photo ou d’un fichier 3D. Nous analysons votre pièce et confirmons le prix avant impression.', 'Start from an idea, a photo or a 3D file. We review your piece and confirm the price before printing.')}</p>

      <div className="grid sm:grid-cols-3 gap-2.5 mt-6" role="group" aria-label={tr('Point de départ', 'Starting point')}>
        {tabs.map(([id, l, I]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); setErr({}); }} className={cx('min-h-13 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2.5', tab === id ? 'bg-jeemko-navy border-jeemko-navy text-white dark:bg-jeemko-yellow dark:border-jeemko-yellow dark:text-jeemko-navy' : 'surface line-strong ink-2')}><I className="w-[1.125rem] h-[1.125rem]" />{l}</button>)}
      </div>

      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <Card className="p-5 sm:p-7 space-y-5">
          <label className="flex items-center gap-3 text-sm font-semibold cursor-pointer min-h-10">
            <input type="checkbox" checked={b2b} onChange={(e) => { setB2b(e.target.checked); if (e.target.checked && quantity < 10) setQty('10'); }} className="w-5 h-5 accent-[#0D1520] dark:accent-[#F6C343]" />
            {tr('Commande en lot (entreprise, école, crèche, événement)', 'Batch order (company, school, nursery, event)')}
          </label>

          {tab === 'photo' && (
            <div>
              <button type="button" data-file-error={err.file ? '' : undefined} onClick={() => photoRef.current?.click()} className={cx(drop, err.file && '!border-jeemko-red')}>
                {photo ? <><img src={photo.url} alt={photo.name} className="max-h-56 mx-auto rounded-xl" /><span className="block text-sm font-bold mt-3">{photo.name}</span><span className="text-xs ink-3">{tr('Toucher pour changer la photo', 'Tap to change the photo')}</span></> : <><Camera className="w-8 h-8 mx-auto accent" /><span className="block text-sm font-bold mt-2.5">{tr('Ajouter une photo ou un croquis', 'Add a photo or a sketch')}</span><span className="text-xs ink-3">PNG, JPG, WEBP · Max {settings.limits.maxLogoMb} {tr('Mo', 'MB')}</span></>}
              </button>
              <input ref={photoRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label={tr('Ajouter une photo', 'Add a photo')} onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
          )}

          {tab === 'stl' && (
            <div>
              <input ref={stlRef} type="file" accept=".stl" className="sr-only" tabIndex={-1} aria-label={tr('Choisir un fichier 3D', 'Choose a 3D file')} onChange={(e) => { void pickStl(e.target.files?.[0]); e.target.value = ''; }} />
              {stlState === 'reading' || stlState === 'analysing' ? (
                <div className={drop} role="status"><LoaderCircle className="w-8 h-8 mx-auto animate-spin warn" /><p className="text-sm font-bold mt-2.5">{stlState === 'reading' ? `${tr('Lecture du fichier', 'Reading the file')} · ${progress} %` : tr('Analyse de la pièce…', 'Checking the piece…')}</p>{stlState === 'reading' && <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 mt-3 max-w-xs mx-auto overflow-hidden"><div className="h-full bg-jeemko-yellow transition-all" style={{ width: `${progress}%` }} /></div>}</div>
              ) : stlState === 'refused' ? (
                <div className={cx(drop, '!border-jeemko-red')} role="alert"><FileX className="w-8 h-8 mx-auto accent" /><p className="text-sm font-bold mt-2.5">{tr('Format non reconnu', 'File not recognized')}</p><p className="text-xs ink-3 mb-3">{tr(`Nous acceptons les fichiers 3D .STL jusqu’à ${settings.limits.maxStlMb} Mo.`, `We accept .STL 3D files up to ${settings.limits.maxStlMb} MB.`)}</p><Btn onClick={() => stlRef.current?.click()}>{tr('Choisissez un fichier 3D', 'Choose a 3D file')}</Btn></div>
              ) : stl ? (
                <div className="rounded-2xl border line overflow-hidden">
                  <React.Suspense fallback={<div className="h-64 animate-jeemko-shimmer bg-slate-200 dark:bg-slate-800" />}><Viewer3D modelKind="stl-custom" stlBuffer={stl.buffer} colorHex={color.hex} finish={color.finish} darkBg={darkMode} showControls={false} heightClass="h-64 sm:h-80" /></React.Suspense>
                  <div className="p-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                    {stl.r.fitsBuildPlate ? <CircleCheck className="w-6 h-6 ok" /> : <FileWarning className="w-6 h-6 warn" />}
                    <div className="flex-1 min-w-48"><p className="text-sm font-bold">{stl.r.fitsBuildPlate ? tr('Fichier prêt à imprimer', 'File ready to print') : tr('Pièce plus grande que le plateau : l’atelier vous proposera une découpe.', 'Piece larger than the plate: the workshop will suggest splitting it.')}</p><p className="text-xs ink-3">{stl.name} · {stl.r.dimensionsLabel}</p></div>
                    <div className="text-sm"><span className="ink-3">{tr('Estimation', 'Estimate')} </span><strong className="tabular-nums">{formatFcfa(stl.r.estimatedPrice * quantity)}</strong></div>
                    <Btn tone="outline" size="sm" icon={RefreshCw} onClick={() => stlRef.current?.click()}>{tr('Changer', 'Change')}</Btn>
                  </div>
                </div>
              ) : (
                <button type="button" data-file-error={err.file ? '' : undefined} onClick={() => stlRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pickStl(e.dataTransfer.files?.[0]); }} className={cx(drop, err.file && '!border-jeemko-red')}><Upload className="w-8 h-8 mx-auto accent" /><span className="block text-sm font-bold mt-2.5">{tr('Choisir un fichier 3D', 'Choose a 3D file')} (.STL)</span><span className="text-xs ink-3">Max {settings.limits.maxStlMb} {tr('Mo', 'MB')} · {tr('Plateau', 'Plate')} {settings.limits.buildPlate}</span></button>
              )}
            </div>
          )}
          {err.file && <p className="text-xs font-semibold accent !mt-2" role="alert">{err.file}</p>}

          <Field label={tr('Titre du projet', 'Project title')} error={err.title}><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tr('Ex. 30 porte-clés logo pour séminaire', 'E.g. 30 logo keychains for a seminar')} /></Field>
          <Field label={tr('Détails, dimensions, usage', 'Details, size, use')}><Textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={tr('Précisez les mesures approximatives, le texte souhaité ou toute contrainte…', 'Give rough measurements, the text you want or any constraint…')} /></Field>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label={tr('Quantité', 'Quantity')}><Input type="number" inputMode="numeric" min={1} max={9999} value={qty} onChange={(e) => setQty(e.target.value)} onBlur={() => setQty(String(quantity))} /></Field>
            <Field label={tr('Couleur', 'Color')}><Select value={colorId} onChange={(e) => setColorId(e.target.value)}>{colors.filter((c) => c.available).map((c) => <option key={c.id} value={c.id}>{shortColor(c, lang)}</option>)}</Select></Field>
            <Field label={tr('Univers', 'World')}><Select value={universe} onChange={(e) => setUniverse(e.target.value as UniverseId)}><option value="bureau">{tr('Bureau', 'Desk')}</option><option value="enfants">{tr('Enfants', 'Kids')}</option><option value="cadeaux">{tr('Cadeaux', 'Gifts')}</option><option value="maison">{tr('Maison et déco', 'Home & decor')}</option></Select></Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-7">
          <h2 className="font-display text-[1.1875rem] font-extrabold mb-4">{tr('Vos coordonnées', 'Your details')}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={tr('Nom complet *', 'Full name *')} error={err.name}><Input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Ex. Fatou Sarr', 'E.g. Fatou Sarr')} /></Field>
            <Field label={tr('Téléphone / WhatsApp (+221) *', 'Phone / WhatsApp (+221) *')} error={err.phone}><Input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="77 000 00 00" /></Field>
            {b2b && <Field label={tr('Entreprise, école ou association', 'Company, school or association')}><Input autoComplete="organization" value={org} onChange={(e) => setOrg(e.target.value)} /></Field>}
            <Field label={tr('Délai ou budget souhaité', 'Deadline or budget')} className={b2b ? undefined : 'sm:col-span-2'}><Input value={wish} onChange={(e) => setWish(e.target.value)} placeholder={tr('Ex. 1 semaine', 'E.g. 1 week')} /></Field>
          </div>
          <Btn type="submit" full size="lg" iconRight={ArrowRight} className="mt-6">{tr('Envoyer ma demande à l’atelier', 'Send my request to the workshop')}</Btn>
          <p className="text-xs ink-3 text-center mt-3">{tr('Aucun paiement requis à cette étape. L’atelier confirme le prix final sous 24 h.', 'No payment at this stage. The workshop confirms the final price within 24 h.')}</p>
        </Card>
      </form>
    </div>
  );
};
