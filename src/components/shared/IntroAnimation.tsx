import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { JeemkoTagSymbol } from './BrandMark';
import { BrandMotif } from './BrandMotif';
import { createInstrumentalPlayer, type InstrumentalPlayer } from '../../utils/introAudio';
import type { Lang } from '../../i18n/lang';

/**
 * Visuels réels existants dans `public/assets/aistudio/`.
 * Pour remplacer un visuel, modifiez simplement son chemin ci-dessous.
 */
export const INTRO_MEDIA = {
  keychain: 'photos/marque-porte-cles.webp',
  phoneStand: 'photos/marque-support-tel.webp',
  decor: 'photos/marque-pot.webp',
} as const;

const GALLERY_ROW_A = [
  'photos/marque-support-tel.webp',
  'photos/support-rond.webp',
  'photos/chiffre-lettres-deco.webp',
  'photos/organiseur.webp',
  'photos/pc-dino.webp',
  'photos/marque-pot.webp',
  'photos/pc-coeur-merci.webp',
  'photos/polygones.webp',
  'photos/support-vague.webp',
  'photos/noel-village.webp',
];

const GALLERY_ROW_B = [
  'photos/marque-porte-cles.webp',
  'photos/dragons.webp',
  'photos/pc-prenoms-3d.webp',
  'photos/marque-volumes.webp',
  'photos/lettres.webp',
  'photos/chiffres.webp',
  'photos/pc-frederic.webp',
  'photos/noel-boules-prenoms.webp',
  'photos/flexi-squelette-serpent.webp',
];

const TOTAL_DURATION_MS = 14000;
const SCENE_BOUNDS_MS = [0, 3000, 7000, 11000, 14000] as const;

const PLA_SHOWCASE = [
  { name: 'AMINATA', label: 'Ambre PLA', hex: '#F8BE3D', textHex: '#0E1621' },
  { name: 'MOUSSA', label: 'Rouge Corail', hex: '#B3261E', textHex: '#FFFFFF' },
  { name: 'DAKAR', label: 'Vert Émeraude', hex: '#1F7A4D', textHex: '#FFFFFF' },
  { name: 'NDIEME', label: 'Bleu Nuit', hex: '#182332', textHex: '#F8BE3D' },
] as const;

interface IntroAnimationProps {
  lang?: Lang;
  onFinish: () => void;
  autoStartSound?: boolean;
}

type SceneNumber = 1 | 2 | 3 | 4;

export const IntroAnimation: React.FC<IntroAnimationProps> = ({
  lang = 'fr',
  onFinish,
  autoStartSound = false,
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [colorStep, setColorStep] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const finishedRef = useRef(false);
  const playerRef = useRef<InstrumentalPlayer | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const isLowPower = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;
    return cores <= 2 || mem <= 2;
  }, []);

  const scene: SceneNumber = prefersReducedMotion
    ? 4
    : elapsedMs < SCENE_BOUNDS_MS[1]
      ? 1
      : elapsedMs < SCENE_BOUNDS_MS[2]
        ? 2
        : elapsedMs < SCENE_BOUNDS_MS[3]
          ? 3
          : 4;

  const stopMusic = useCallback((fadeMs = 350) => {
    if (playerRef.current) {
      playerRef.current.stop(fadeMs);
    }
    setSoundOn(false);
  }, []);

  const handleClose = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    stopMusic(400);
    setLeaving(true);
    window.setTimeout(() => {
      onFinish();
    }, prefersReducedMotion ? 160 : 620);
  }, [onFinish, prefersReducedMotion, stopMusic]);

  const toggleSound = useCallback(async () => {
    if (!playerRef.current) {
      playerRef.current = createInstrumentalPlayer();
    }
    if (soundOn) {
      stopMusic(240);
      return;
    }
    const elapsedSec = Math.min(13, elapsedMs / 1000);
    const ok = await playerRef.current.start(elapsedSec);
    if (ok) {
      setSoundOn(true);
    }
  }, [elapsedMs, soundOn, stopMusic]);

  // Preload the 3 real Scene 3 images right away so Scene 3 opens seamlessly
  useEffect(() => {
    Object.values(INTRO_MEDIA).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Optional auto-start music when explicitly replayed from user click
  useEffect(() => {
    playerRef.current = createInstrumentalPlayer();
    if (autoStartSound && !prefersReducedMotion) {
      playerRef.current.start(0).then((ok) => {
        if (ok && !finishedRef.current) setSoundOn(true);
      });
    }
    return () => {
      if (playerRef.current) {
        playerRef.current.stop(150);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Master 14-second timeline (or quick 1.8s static welcome if reduced motion is active)
  useEffect(() => {
    if (leaving) return;
    startTimeRef.current = Date.now();

    if (prefersReducedMotion) {
      const t = window.setTimeout(() => handleClose(), 1800);
      return () => window.clearTimeout(t);
    }

    const interval = window.setInterval(() => {
      const next = Date.now() - startTimeRef.current;
      if (next >= TOTAL_DURATION_MS) {
        setElapsedMs(TOTAL_DURATION_MS);
        window.clearInterval(interval);
        handleClose();
      } else {
        setElapsedMs(next);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [handleClose, leaving, prefersReducedMotion]);

  // Cycle filament color + personalized name smoothly during Scene 3 (7s–11s)
  useEffect(() => {
    if (scene !== 3 || prefersReducedMotion) return;
    const localMs = elapsedMs - SCENE_BOUNDS_MS[2];
    const nextStep = Math.min(PLA_SHOWCASE.length - 1, Math.floor(localMs / 950));
    if (nextStep !== colorStep) setColorStep(nextStep);
  }, [scene, elapsedMs, colorStep, prefersReducedMotion]);

  const activeSwatch = PLA_SHOWCASE[colorStep];
  const scene4SubPhase = elapsedMs >= 12500 ? 2 : 1;

  const sceneProgress = (idx: number) => {
    const start = SCENE_BOUNDS_MS[idx];
    const end = SCENE_BOUNDS_MS[idx + 1];
    if (elapsedMs <= start) return 0;
    if (elapsedMs >= end) return 1;
    return (elapsedMs - start) / (end - start);
  };

  const showItems = [
    {
      key: 'keychain',
      src: INTRO_MEDIA.keychain,
      label: lang === 'en' ? 'Keychains' : 'Porte-clés',
      delay: '0ms',
    },
    {
      key: 'phoneStand',
      src: INTRO_MEDIA.phoneStand,
      label: lang === 'en' ? 'Phone stands' : 'Support téléphone',
      delay: '140ms',
    },
    {
      key: 'decor',
      src: INTRO_MEDIA.decor,
      label: lang === 'en' ? 'Home decor' : 'Objet décoratif',
      delay: '280ms',
    },
  ];

  const rowA = useMemo(() => [...GALLERY_ROW_A, ...GALLERY_ROW_A], []);
  const rowB = useMemo(() => [...GALLERY_ROW_B, ...GALLERY_ROW_B], []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Introduction Jeemko Lab"
      className={`fixed inset-0 z-[100] bg-jeemko-navy text-white overflow-hidden select-none flex flex-col justify-between transition-all ease-[cubic-bezier(0.16,1,0.3,1)] ${
        prefersReducedMotion ? 'duration-150' : 'duration-[600ms]'
      } ${leaving ? 'opacity-0 scale-[1.025] pointer-events-none' : 'opacity-100 scale-100'}`}
    >
      {/* Subtle architectural background depth, brand motif & real-prints parallax filmstrip */}
      {!isLowPower && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-8 opacity-35 animate-jeemko-motif-drift"
          >
            <BrandMotif pattern="outline" tone="dark" opacity={0.9} />
          </div>

          {/* Two-row parallax gallery of the 19 real Jeemko Lab creations (from first splash screen) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 overflow-hidden flex flex-col justify-center gap-5 -rotate-3 scale-110 transition-opacity duration-700 ${
              scene === 1 ? 'opacity-[0.18]' : scene === 2 ? 'opacity-[0.10]' : scene === 3 ? 'opacity-[0.14]' : 'opacity-[0.12]'
            }`}
          >
            <div className={`flex gap-4 sm:gap-5 w-max ${prefersReducedMotion ? '' : 'animate-jeemko-marquee-left'}`}>
              {rowA.map((src, i) => (
                <img
                  key={`a-${i}`}
                  src={src}
                  alt=""
                  loading="lazy"
                  className="w-32 sm:w-44 aspect-square object-cover rounded-2xl border border-white/10"
                />
              ))}
            </div>
            <div className={`flex gap-4 sm:gap-5 w-max ${prefersReducedMotion ? '' : 'animate-jeemko-marquee-right'}`}>
              {rowB.map((src, i) => (
                <img
                  key={`b-${i}`}
                  src={src}
                  alt=""
                  loading="lazy"
                  className="w-32 sm:w-44 aspect-square object-cover rounded-2xl border border-white/10"
                />
              ))}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(248, 190, 61, 0.14) 0%, rgba(14, 22, 33, 0.68) 42%, rgba(14, 22, 33, 0.94) 78%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </>
      )}

      {/* Top Controls: Instrumental Sound Toggle + Skip */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={toggleSound}
          aria-label={
            soundOn
              ? lang === 'en'
                ? 'Mute music'
                : 'Couper la musique'
              : lang === 'en'
                ? 'Enable sound'
                : 'Activer le son'
          }
          className={`h-9 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
            soundOn
              ? 'bg-jeemko-yellow text-jeemko-navy border-jeemko-yellow'
              : 'bg-white/5 hover:bg-white/15 text-slate-200 border-white/15'
          }`}
        >
          {soundOn ? (
            <>
              <Volume2 className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Sound on' : 'Son activé'}</span>
              {!prefersReducedMotion && (
                <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                  <span className="w-[2px] h-full bg-jeemko-navy rounded-full animate-jeemko-bar" />
                  <span className="w-[2px] h-full bg-jeemko-navy rounded-full animate-jeemko-bar [animation-delay:0.2s]" />
                  <span className="w-[2px] h-full bg-jeemko-navy rounded-full animate-jeemko-bar [animation-delay:0.4s]" />
                </span>
              )}
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Enable sound' : 'Activer le son'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleClose}
          className="h-9 px-3.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <span>{lang === 'en' ? 'Skip intro' : 'Passer l’introduction'}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Center Stage: 4 Coordinated Scenes */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 flex flex-col items-center justify-center text-center">
        {/* SCÈNE 1 — APPARITION DU LOGO (0–3s) */}
        {scene === 1 && (
          <div
            key="scene-1"
            className="animate-jeemko-intro-scene flex flex-col items-center justify-center"
          >
            <div className="relative flex items-center justify-center w-40 h-40 sm:w-48 sm:h-48">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full animate-jeemko-halo"
                style={{
                  background:
                    'radial-gradient(circle, rgba(248, 190, 61, 0.34) 0%, rgba(248, 190, 61, 0.08) 52%, transparent 74%)',
                }}
              />
              <svg
                viewBox="0 0 200 200"
                className="absolute inset-0 w-full h-full animate-jeemko-slow-spin pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  fill="none"
                  stroke="rgba(248, 190, 61, 0.30)"
                  strokeWidth="1.2"
                  strokeDasharray="6 10"
                  strokeLinecap="round"
                />
                <circle cx="100" cy="12" r="3" fill="#F8BE3D" />
              </svg>
              <div className="animate-jeemko-logo-drop drop-shadow-[0_18px_40px_rgba(248,190,61,0.3)]">
                <JeemkoTagSymbol mode="dark" px={96} />
              </div>
            </div>

            <p
              className="mt-6 text-xs sm:text-sm font-semibold uppercase tracking-[0.28em] text-jeemko-yellow animate-jeemko-fade-up"
              style={{ animationDelay: '450ms', opacity: 0 }}
            >
              {lang === 'en' ? 'Welcome to' : 'Bienvenue chez'}
            </p>
            <h1
              className="mt-2 font-display text-4xl sm:text-6xl font-extrabold tracking-tight animate-jeemko-fade-up"
              style={{ animationDelay: '650ms', opacity: 0 }}
            >
              <span className="text-white">Jeemko</span>{' '}
              <span className="text-jeemko-yellow">Lab</span>
            </h1>
          </div>
        )}

        {/* SCÈNE 2 — IMPRESSION 3D (3–7s) */}
        {scene === 2 && (
          <div
            key="scene-2"
            className="animate-jeemko-intro-scene flex flex-col items-center justify-center w-full"
          >
            <div className="relative w-full max-w-[340px] sm:max-w-[400px] aspect-[4/3] rounded-3xl bg-jeemko-navy-soft/85 border border-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.5)] overflow-hidden flex items-center justify-center">
              <div className="w-full h-full flex items-center justify-center animate-jeemko-intro-cam-zoom">
                <svg
                  viewBox="0 0 320 240"
                  className="w-[88%] h-[88%]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  {/* Printer Outer Frame */}
                  <rect x="44" y="28" width="12" height="176" rx="4" fill="#2A3747" />
                  <rect x="264" y="28" width="12" height="176" rx="4" fill="#2A3747" />
                  <rect x="38" y="22" width="244" height="14" rx="5" fill="#3B4A5D" />
                  {/* Heated Print Bed */}
                  <rect x="64" y="190" width="192" height="12" rx="4" fill="#47586B" />
                  <rect x="76" y="186" width="168" height="4" rx="2" fill="#F8BE3D" fillOpacity="0.45" />
                  {/* Subtle build grid reflections */}
                  <line x1="90" y1="186" x2="230" y2="186" stroke="#F8BE3D" strokeOpacity="0.35" strokeWidth="1" />

                  {/* Progressive Layer-by-Layer 3D Object Being Printed */}
                  <g className="animate-jeemko-intro-layer-reveal">
                    {/* Geometric faceted vase / creative object */}
                    <path
                      d="M126 186L116 148L130 118L124 96H196L190 118L204 148L194 186H126Z"
                      fill="#F8BE3D"
                    />
                    <path
                      d="M126 186L160 186L160 96L124 96L130 118L116 148L126 186Z"
                      fill="#E5AA27"
                    />
                    <path
                      d="M160 186L194 186L204 148L190 118L196 96L160 96V186Z"
                      fill="#FCD36D"
                      fillOpacity="0.9"
                    />
                    {/* Fine horizontal 3D layer strata lines */}
                    {[178, 170, 162, 154, 146, 138, 130, 122, 114, 106].map((y) => (
                      <line
                        key={y}
                        x1="112"
                        y1={y}
                        x2="208"
                        y2={y}
                        stroke="#0E1621"
                        strokeOpacity="0.22"
                        strokeWidth="1.2"
                      />
                    ))}
                  </g>

                  {/* Moving X-Gantry Rail & Extruder Nozzle */}
                  <g className="animate-jeemko-intro-gantry-y">
                    <rect x="48" y="140" width="224" height="8" rx="3" fill="#CBD5E1" fillOpacity="0.9" />
                    <g className="animate-jeemko-intro-nozzle-x">
                      {/* Carriage block */}
                      <rect x="145" y="124" width="30" height="24" rx="5" fill="#0E1621" stroke="#F8BE3D" strokeWidth="1.8" />
                      {/* Yellow indicator bar */}
                      <rect x="151" y="130" width="18" height="4" rx="2" fill="#F8BE3D" />
                      {/* Brass Nozzle tip */}
                      <polygon points="154,148 166,148 162,158 158,158" fill="#F8BE3D" />
                      {/* Hot extrusion glow dot */}
                      <circle
                        cx="160"
                        cy="159"
                        r="6"
                        fill="#FFF1C2"
                        fillOpacity="0.85"
                        className="animate-jeemko-intro-spark"
                      />
                    </g>
                  </g>

                  {/* Left Filament Spool Hint */}
                  <circle cx="28" cy="54" r="14" stroke="#F8BE3D" strokeWidth="3" strokeOpacity="0.55" />
                  <path d="M40 46C70 36 125 60 156 124" stroke="#F8BE3D" strokeWidth="1.5" strokeDasharray="4 4" strokeOpacity="0.6" />
                </svg>
              </div>
              <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-[10px] font-mono tracking-wider text-slate-300/80 uppercase">
                <span>Mingda Magician · PLA+</span>
                <span className="text-jeemko-yellow">0.2 mm</span>
              </div>
            </div>

            <h2 className="mt-7 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-balance">
              {lang === 'en' ? 'From your ideas to reality.' : 'De vos idées à la réalité.'}
            </h2>
          </div>
        )}

        {/* SCÈNE 3 — PERSONNALISATION (7–11s) */}
        {scene === 3 && (
          <div
            key="scene-3"
            className="animate-jeemko-intro-scene flex flex-col items-center justify-center w-full space-y-6"
          >
            {/* 3 Real Printed Objects */}
            <div className="grid grid-cols-3 gap-3 sm:gap-5 w-full max-w-2xl">
              {showItems.map((item) => (
                <div
                  key={item.key}
                  className="animate-jeemko-fade-up rounded-2xl overflow-hidden bg-jeemko-navy-soft border border-white/10 shadow-xl"
                  style={{ animationDelay: item.delay, opacity: 0 }}
                >
                  <div className="aspect-square overflow-hidden bg-jeemko-navy-soft">
                    {!failedImages[item.key] ? (
                      <img
                        src={item.src}
                        alt={item.label}
                        className="w-full h-full object-cover animate-jeemko-kenburns"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.key]: true }))
                        }
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-jeemko-yellow">
                        <JeemkoTagSymbol mode="dark" px={48} />
                      </div>
                    )}
                  </div>
                  <p className="py-2 px-1 text-[11px] sm:text-xs font-semibold text-slate-200 truncate">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Live Color & Personalized Name Preview */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 px-4 py-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2" aria-label="Couleurs PLA">
                {PLA_SHOWCASE.map((sw, idx) => (
                  <span
                    key={sw.name}
                    className={`w-6 h-6 rounded-full border-2 transition-transform duration-300 ${
                      idx === colorStep
                        ? 'scale-125 border-white shadow-md'
                        : 'border-white/25 opacity-65'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
              <span className="hidden sm:inline text-white/25">|</span>
              <span
                key={activeSwatch.name}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-display font-extrabold text-sm sm:text-base tracking-wider shadow-md transition-colors duration-300 animate-jeemko-fade-up"
                style={{
                  backgroundColor: activeSwatch.hex,
                  color: activeSwatch.textHex,
                }}
              >
                <span className="w-2 h-2 rounded-full bg-current opacity-70" aria-hidden="true" />
                {activeSwatch.name}
              </span>
            </div>

            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-balance">
              {lang === 'en'
                ? 'Customize. Imagine. Create.'
                : 'Personnalisez. Imaginez. Créez.'}
            </h2>
          </div>
        )}

        {/* SCÈNE 4 — SIGNATURE (11–14s) */}
        {scene === 4 && (
          <div
            key="scene-4"
            className="animate-jeemko-intro-scene flex flex-col items-center justify-center"
          >
            <div className="relative flex items-center justify-center w-36 h-36 sm:w-44 sm:h-44">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full animate-jeemko-halo"
                style={{
                  background:
                    'radial-gradient(circle, rgba(248, 190, 61, 0.30) 0%, rgba(248, 190, 61, 0.06) 55%, transparent 76%)',
                }}
              />
              <div className="drop-shadow-[0_16px_34px_rgba(248,190,61,0.28)]">
                <JeemkoTagSymbol mode="dark" px={86} />
              </div>
            </div>

            <h2 className="mt-4 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              Jeemko <span className="text-jeemko-yellow">Lab</span>
            </h2>

            <div className="mt-4 min-h-[3.2rem] flex flex-col items-center justify-center">
              {prefersReducedMotion ? (
                <>
                  <p className="text-lg sm:text-xl font-semibold text-slate-100">
                    {lang === 'en' ? 'Your ideas take shape.' : 'Vos idées prennent forme.'}
                  </p>
                  <p className="mt-1.5 text-xs font-bold uppercase tracking-[0.28em] text-jeemko-yellow">
                    {lang === 'en' ? 'Making differently.' : 'Fabriquer autrement.'}
                  </p>
                </>
              ) : scene4SubPhase === 1 ? (
                <p
                  key="sig-1"
                  className="text-lg sm:text-2xl font-semibold text-slate-100 animate-jeemko-fade-up"
                >
                  {lang === 'en' ? 'Your ideas take shape.' : 'Vos idées prennent forme.'}
                </p>
              ) : (
                <p
                  key="sig-2"
                  className="text-sm sm:text-base font-extrabold uppercase tracking-[0.3em] text-jeemko-yellow animate-jeemko-fade-up"
                >
                  {lang === 'en' ? 'Making differently.' : 'Fabriquer autrement.'}
                </p>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom 4-Segment Timeline Bar */}
      <footer className="relative z-20 w-full max-w-md mx-auto px-6 pb-6 sm:pb-8">
        <div className="grid grid-cols-4 gap-2" aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-[3px] rounded-full bg-white/15 overflow-hidden"
            >
              <div
                className="h-full bg-jeemko-yellow origin-left transition-transform duration-75 ease-linear"
                style={{ transform: `scaleX(${prefersReducedMotion ? 1 : sceneProgress(idx)})` }}
              />
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
};
