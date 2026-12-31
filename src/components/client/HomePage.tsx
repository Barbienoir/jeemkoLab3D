import React from 'react';
import { ArrowRight, Box, Briefcase, Building2, Camera, ChevronRight, Gift, GraduationCap, Home as HomeIcon, Images, MessageCircle, MessagesSquare, Package, Palette, Sparkles, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { HERO_WORKSHOP_IMAGE } from '../../data/seedData';
import { HOME_GALLERY } from '../../data/collection';
import { trData } from '../../i18n/dynamic';
import type { ClientView, Navigate, UniverseId } from '../../types/jeemko';
import { buildWhatsappUrl } from '../../utils/format';
import { BrandMotif } from '../shared/BrandMotif';
import { Reveal } from '../shared/Reveal';
import { Btn, Card, cx, Stars, useTr } from '../shared/ui';
import { Eyebrow, openGallery, PhotoCard, ProductCard } from './parts';

const wrap = 'max-w-[79rem] mx-auto px-4 sm:px-6';
const h2 = 'font-display text-2xl sm:text-[1.875rem] font-bold tracking-tight mt-0.5';

export const HomePage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { products, reviews, settings, lang } = useStore();
  const tr = useTr();
  const featured = products.filter((p) => p.visible && !p.isPack).sort((a, b) => b.popularity - a.popularity).slice(0, 6);
  const shown = reviews.filter((r) => r.status === 'approved').slice(0, 3);

  const universes: [UniverseId, string, string, React.ElementType, string][] = [
    ['bureau', tr('Bureau', 'Desk'), tr('Supports, organiseurs et câbles', 'Stands, organizers and cables'), Briefcase, 'prod-desk-organizer'],
    ['enfants', tr('Enfants', 'Kids'), tr('Kits tactiles et objets ludiques', 'Tactile kits and playful objects'), Sparkles, 'prod-educational-kit'],
    ['cadeaux', tr('Cadeaux', 'Gifts'), tr('Porte-clés, cœurs et aimants', 'Keychains, hearts and magnets'), Gift, 'prod-keychain-name'],
    ['maison', tr('Maison et déco', 'Home & decor'), tr('Vases spirales, arches et lettres', 'Spiral vases, arches and letters'), HomeIcon, 'prod-spiral-vase'],
  ];
  const steps = [
    [tr('Vous créez', 'You create'), tr('Un modèle à personnaliser, un fichier 3D ou une photo.', 'A model to customize, a 3D file or a photo.')],
    [tr('Acompte de 50 %', '50% deposit'), tr('L’atelier vérifie la pièce puis le délai démarre.', 'The workshop checks the piece, then the clock starts.')],
    [tr('Nous imprimons', 'We print'), tr('En plastique solide, couche par couche, avec contrôle qualité.', 'In solid plastic, layer by layer, with a quality check.')],
    [tr('Vous recevez', 'You receive'), tr('Retrait à Yeumbeul ou livraison et règlement du solde.', 'Pickup in Yeumbeul or delivery, then pay the balance.')],
  ];
  const discover: [ClientView, Record<string, string> | undefined, string, string, React.ElementType][] = [
    ['gallery', undefined, tr('Nos réalisations', 'Our work'), tr('Plus de 80 pièces en photo', 'Over 80 pieces in photos'), Images],
    ['packs', undefined, tr('Packs personnalisables', 'Custom packs'), tr('Bureau, éducatif, Noël', 'Desk, learning, Christmas'), Package],
    ['business', undefined, tr('Entreprises et écoles', 'Companies and schools'), tr('À partir de 10 pièces', 'From 10 pieces'), Building2],
    ['assistant', undefined, tr('Demander à l’assistant', 'Ask the assistant'), tr('Parlez ou écrivez', 'Speak or type'), MessagesSquare],
    ['creations', undefined, tr('Mes créations', 'My creations'), tr('Vos objets gardés ici', 'Your saved objects'), Palette],
    ['pack', { id: 'pack-educatif' }, tr('Kit éducatif', 'Learning kit'), tr('Apprendre en manipulant', 'Learn by handling'), GraduationCap],
  ];

  return (
    <div className="space-y-14 sm:space-y-[4.5rem]">
      <section className="relative overflow-hidden surface border-b line">
        <div className="absolute -inset-6 pointer-events-none">
          <BrandMotif pattern="outline" tone="light" className="dark:hidden" opacity={0.9} />
          <BrandMotif pattern="outline" tone="dark" className="hidden dark:block" opacity={0.85} />
        </div>
        <div className={cx(wrap, 'relative py-9 sm:py-14 grid lg:grid-cols-2 gap-9 lg:gap-12 items-center')}>
          <div className="space-y-5">
            <h1 className="font-display text-[2.375rem] sm:text-[3.375rem] font-extrabold tracking-tight leading-[1.08]">
              {tr('Votre idée prend forme', 'Your idea takes shape')} <span className="text-jeemko-gold-brown dark:text-jeemko-yellow">{tr('en 3D.', 'in 3D.')}</span>
            </h1>
            <p className="text-[1.0625rem] sm:text-[1.125rem] ink-2 leading-relaxed max-w-xl">{tr('Choisissez un modèle, importez un fichier 3D ou partez d’une photo. Personnalisé et fabriqué à Dakar.', 'Pick a model, upload a 3D file or start from a photo. Personalized and made in Dakar.')}</p>
            <div className="space-y-2.5 pt-1">
              <button type="button" onClick={() => navigate('studio')} className="jeemko-shine-btn w-full flex items-center gap-4 p-4 rounded-2xl bg-jeemko-yellow hover:bg-jeemko-yellow-hover text-jeemko-navy text-left group">
                <span className="w-11 h-11 rounded-xl bg-jeemko-navy text-jeemko-yellow flex items-center justify-center shrink-0"><Box className="w-5 h-5" /></span>
                <span className="flex-1 min-w-0"><span className="block font-display font-bold text-[1rem]">{tr('Personnaliser un objet', 'Customize an object')}</span><span className="block text-sm">{tr('Couleur, texte, taille, logo en 3D', 'Color, text, size, logo in 3D')}</span></span>
                <ArrowRight className="w-5 h-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </button>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {([
                  ['stl', Upload, tr('Importer mon fichier 3D', 'Upload my 3D file'), tr('Fichier 3D analysé avant impression', '3D file checked before printing')],
                  ['photo', Camera, tr('Partir d’une photo ou d’une idée', 'Start from a photo or an idea'), tr('L’atelier modélise et vous propose un prix', 'The workshop models it and sends a price')],
                ] as [string, React.ElementType, string, string][]).map(([tab, I, a, b]) => (
                  <button key={tab} type="button" onClick={() => navigate('custom', { tab })} className="flex items-center gap-3 p-3.5 rounded-2xl soft border line-strong hover:border-slate-400 text-left">
                    <span className="w-10 h-10 rounded-xl surface border line-strong flex items-center justify-center shrink-0 accent"><I className="w-5 h-5" /></span>
                    <span className="min-w-0"><span className="block font-semibold text-sm leading-snug">{a}</span><span className="block text-xs ink-3 mt-0.5">{b}</span></span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="group relative rounded-3xl overflow-hidden border line aspect-[4/3] lg:aspect-[16/11] bg-jeemko-navy">
            <img src={HERO_WORKSHOP_IMAGE} alt={tr('L’atelier Jeemko Lab et ses imprimantes 3D', 'The Jeemko Lab workshop and its 3D printers')} className="w-full h-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-jeemko-navy/90 to-transparent" />
            <div className="absolute bottom-5 inset-x-5 flex items-end justify-between gap-4 text-white">
              <div>
                <p className="text-[0.8125rem] font-medium text-jeemko-yellow uppercase tracking-wide">{tr('Fabriqué à Dakar', 'Made in Dakar')}</p>
                <p className="font-display font-bold text-[1.0625rem] sm:text-[1.125rem] leading-tight mt-0.5">{tr('Plastique solide · Contrôle qualité atelier', 'Solid plastic · Checked by the workshop')}</p>
              </div>
              <button type="button" onClick={() => navigate('catalog')} className="hidden sm:inline-flex items-center gap-1.5 px-3.5 min-h-10 rounded-xl bg-white text-jeemko-navy text-xs font-bold hover:bg-jeemko-yellow whitespace-nowrap">{tr('Tout le catalogue', 'Full catalog')}<ArrowRight className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        </div>
      </section>

      <section className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div><Eyebrow>{tr('Sélection atelier', 'Workshop picks')}</Eyebrow><h2 className={h2}>{tr('Les objets qui plaisent le plus', 'Most loved objects')}</h2></div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => navigate('catalog', { price: 'low' })} className="inline-flex items-center gap-1.5 px-3.5 min-h-10 rounded-xl bg-jeemko-amber-light dark:bg-slate-800 border border-jeemko-yellow/70 dark:border-slate-700 text-xs font-extrabold text-jeemko-gold-brown dark:text-jeemko-yellow">{tr('Gamme ≤ 2 500 FCFA', 'Under 2 500 FCFA')}<ArrowRight className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => navigate('catalog')} className="inline-flex items-center gap-1.5 min-h-10 text-sm font-bold accent hover:underline">{tr('Tout le catalogue', 'Full catalog')}<ArrowRight className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {featured.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 60} className="h-full"><ProductCard product={p} navigate={navigate} big /></Reveal>)}
        </div>
      </section>

      <section className={wrap}>
        <Eyebrow>{tr('Parcourir par usage', 'Browse by use')}</Eyebrow>
        <h2 className={cx(h2, 'mb-7')}>{tr('Découvrez nos univers', 'Explore our worlds')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {universes.map(([id, title, desc, I, photo]) => (
            <button key={id} type="button" onClick={() => navigate('catalog', { universe: id })} className="jeemko-card group relative rounded-2xl overflow-hidden text-left h-48 sm:h-56 bg-jeemko-navy">
              <img src={`photos/${photo}.webp`} alt="" loading="lazy" className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500" />
              <span className="absolute inset-0 bg-gradient-to-t from-jeemko-navy/95 via-jeemko-navy/45 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-5 text-white block">
                <span className="w-9 h-9 rounded-lg bg-jeemko-yellow text-jeemko-navy flex items-center justify-center mb-2.5"><I className="w-[1.125rem] h-[1.125rem]" /></span>
                <span className="block font-display font-bold text-xl leading-tight">{title}</span>
                <span className="block text-xs mt-1">{desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden surface border-y line py-12 sm:py-16">
        <div className="absolute top-0 inset-x-0 h-2 overflow-hidden"><BrandMotif pattern="strata" tone="light" opacity={0.85} /></div>
        <div className={wrap}>
          <Eyebrow className="accent">{tr('Comment ça marche', 'How it works')}</Eyebrow>
          <h2 className={cx(h2, 'mb-9')}>{tr('De votre idée à l’objet, à Dakar', 'From your idea to the object, in Dakar')}</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map(([t, d], i) => (
              <li key={t}>
                <span className="font-display text-xs font-bold accent">0{i + 1}</span>
                <div className="h-px bg-slate-200 dark:bg-slate-700 my-3.5" />
                <h3 className="font-display font-bold text-[1.125rem]">{t}</h3>
                <p className="text-sm ink-2 mt-1.5 leading-relaxed">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={wrap}>
        <div className="relative overflow-hidden rounded-3xl bg-jeemko-navy text-white p-7 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-7 dark:border dark:border-slate-800">
          <div className="absolute -inset-y-6 right-0 w-1/2 pointer-events-none opacity-25 hidden sm:block"><BrandMotif pattern="tags" tone="dark" /></div>
          <div className="relative max-w-xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-jeemko-yellow">{tr('Lots & projets sur mesure', 'Batches & custom projects')}</p>
            <h2 className="font-display text-[1.625rem] sm:text-4xl font-bold tracking-tight leading-tight">{tr('Des objets à votre image', 'Objects that look like you')}</h2>
            <p className="text-[#DBE5F0] text-[1rem] leading-relaxed">{tr('Créations personnalisées pour entreprises, écoles, événements et crèches à Dakar.', 'Custom creations for companies, schools, events and nurseries in Dakar.')}</p>
          </div>
          <div className="relative flex flex-col sm:flex-row gap-3 shrink-0">
            <Btn size="lg" iconRight={ArrowRight} onClick={() => navigate('custom', { tab: 'idea', b2b: '1' })}>{tr('Demander un devis', 'Request a quote')}</Btn>
            <a href={buildWhatsappUrl(settings.whatsappPhone, tr('Bonjour Jeemko Lab, je voudrais parler de mon idée.', 'Hello Jeemko Lab, I would like to talk about my idea.'))} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 px-6 min-h-12 rounded-xl bg-jeemko-navy-soft hover:bg-white/20 text-white border border-white/25 font-semibold text-sm"><MessageCircle className="w-[1.125rem] h-[1.125rem]" />{tr('Parler de mon idée', 'Talk about my idea')}</a>
          </div>
        </div>
      </section>

      {shown.length > 0 && (
        <section className={wrap}>
          <Eyebrow>{tr('Avis vérifiés', 'Verified reviews')}</Eyebrow>
          <h2 className={cx(h2, 'mb-7')}>{tr('Ils ont commandé chez Jeemko Lab', 'They ordered from Jeemko Lab')}</h2>
          <div className="grid md:grid-cols-3 gap-5 sm:gap-6">
            {shown.map((r) => (
              <Card key={r.id} className="p-6 flex flex-col gap-4">
                <Stars n={r.rating} />
                <p className="text-sm ink-2 leading-relaxed flex-1">« {trData(r.comment, lang)} »</p>
                <div className="pt-3.5 border-t line flex items-center justify-between gap-2">
                  <div><p className="font-display font-bold text-sm">{r.author}</p><p className="text-xs ink-3">{trData(r.role, lang)}</p></div>
                  <span className="text-xs ink-3 whitespace-nowrap">{trData(r.createdAt, lang)}</span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
          <div><Eyebrow>{tr('Déjà fabriqué', 'Already made')}</Eyebrow><h2 className={h2}>{tr('De vrais objets, de vraies photos', 'Real objects, real photos')}</h2></div>
          <button type="button" onClick={() => navigate('gallery')} className="inline-flex items-center gap-1.5 min-h-10 text-sm font-bold accent hover:underline">{tr('Voir toutes les réalisations', 'See all our work')}<ArrowRight className="w-4 h-4" /></button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {HOME_GALLERY.map((x) => <PhotoCard key={x.title} photo={x.photo} title={lang === 'en' ? x.titleEn : x.title} onClick={() => openGallery(x, navigate)} />)}
        </div>
      </section>

      <section className={cx(wrap, 'pb-4')}>
        <h2 className={cx(h2, 'mb-6')}>{tr('À découvrir', 'Discover')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {discover.map(([v, p, a, b, I]) => (
            <button key={a} type="button" onClick={() => navigate(v, p)} className="jeemko-card surface border line rounded-2xl p-4 flex items-center gap-3.5 text-left">
              <span className="w-11 h-11 rounded-xl bg-jeemko-amber-light dark:bg-slate-800 text-jeemko-gold-brown dark:text-jeemko-yellow flex items-center justify-center shrink-0"><I className="w-5 h-5" /></span>
              <span className="flex-1 min-w-0"><span className="block text-sm font-bold">{a}</span><span className="block text-xs ink-3">{b}</span></span>
              <ChevronRight className="w-5 h-5 ink-3" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
