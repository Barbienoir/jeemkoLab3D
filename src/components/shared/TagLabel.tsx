import React from 'react';
import { Heart, Star, Tag } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { CustomizationConfig, Model3DKind } from '../../types/jeemko';
import { ProductThumb } from './ProductThumb';
import { useTr } from './ui';

/** Étiquette imprimée, attachée à l’objet par un cordon. Sa taille suit la photo. */
export const TagLabel: React.FC<{ config: CustomizationConfig }> = ({ config }) => {
  const { colors } = useStore();
  const hex = (id: string | undefined, fallback: string) => colors.find((c) => c.id === id)?.hex || fallback;
  const ink = hex(config.textColorId, '#14181F');
  const script = config.fontStyle === 'Manrope';
  const text = script ? config.text : config.text.toUpperCase();
  const longest = Math.max(...text.split(/\s+/).map((w) => w.length), text.length / 2, 3);
  const size = Math.min(8, (config.logoPreset === 'none' ? 50 : 38) / longest);
  const Icon = config.logoPreset === 'heart' ? Heart : config.logoPreset === 'star' ? Star : Tag;
  return (
    <span className="absolute inset-0 pointer-events-none [container-type:inline-size]" aria-hidden="true">
      <svg viewBox="0 0 100 40" className="absolute left-0 bottom-[calc(8cqw+19cqw)] w-full" fill="none"><path d="M50 40C46 30 38 26 33 14M50 40C54 30 62 26 67 14" stroke="#F4F3EF" strokeWidth="1.3" strokeLinecap="round" /><path d="M50 40C46 30 38 26 33 14M50 40C54 30 62 26 67 14" stroke="#14181F" strokeWidth=".6" strokeLinecap="round" /></svg>
      <span className="absolute left-1/2 -translate-x-1/2 bottom-[8cqw] w-[48cqw] h-[21cqw] rounded-[2.5cqw] shadow-lg border border-black/15 flex items-center justify-center gap-[2cqw] px-[3cqw] pt-[2.5cqw] text-center" style={{ backgroundColor: hex(config.tagColorId, '#F4F3EF'), color: ink }}>
        <span className="absolute top-[1.4cqw] left-1/2 -translate-x-1/2 w-[2.4cqw] h-[2.4cqw] rounded-full bg-black/60" />
        {config.logoPreset === 'custom' ? config.customLogoDataUrl && <img src={config.customLogoDataUrl} alt="" className="w-[10cqw] h-[10cqw] object-contain shrink-0" /> : config.logoPreset !== 'none' && <Icon className="w-[9cqw] h-[9cqw] shrink-0" fill={config.logoPreset === 'jeemko' ? 'none' : 'currentColor'} />}
        {text && <span className={script ? 'font-[Pacifico] leading-tight' : 'font-display font-extrabold leading-none'} style={{ fontSize: `${size}cqw` }}>{text}</span>}
      </span>
    </span>
  );
};

/** Photo d’un objet sans modèle 3D, avec l’étiquette et la couleur choisies. */
export const TaggedPhoto: React.FC<{ name: string; imageUrl?: string; model3d: Model3DKind; config: CustomizationConfig; aspectClass?: string }> = ({ name, imageUrl, model3d, config, aspectClass }) => {
  const { colors, lang } = useStore();
  const tr = useTr();
  const c = colors.find((x) => x.id === config.colorId);
  return (
    <span className="relative block overflow-hidden">
      <ProductThumb name={name} imageUrl={imageUrl} model3d={model3d} colorHex={c?.hex} aspectClass={aspectClass} />
      {config.tag && <TagLabel config={config} />}
      {c && <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 text-jeemko-navy px-2.5 py-1 text-xs font-bold"><span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: c.hex }} />{tr('Couleur choisie', 'Chosen color')} : {lang === 'en' ? c.nameEn : c.name.split(' ')[0]}</span>}
    </span>
  );
};
