import React, { useState } from 'react';
import type { Model3DKind } from '../../types/jeemko';

interface ProductThumbProps {
  name: string;
  imageUrl?: string;
  model3d: Model3DKind;
  colorHex?: string;
  className?: string;
  aspectClass?: string;
}

function ProceduralThumbSvg({ model3d, colorHex = '#F6C343' }: { model3d: Model3DKind; colorHex?: string }) {
  const accent = colorHex;
  return (
    <svg
      viewBox="0 0 320 240"
      className="w-full h-full"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bg-${model3d}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3F5F8" />
          <stop offset="100%" stopColor="#E4E9F0" />
        </linearGradient>
        <linearGradient id={`shade-${model3d}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="1" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill={`url(#bg-${model3d})`} />
      {/* Subtle studio shadow */}
      <ellipse cx="160" cy="188" rx="82" ry="15" fill="#0D1520" fillOpacity="0.1" />

      {model3d === 'keychain-heart' && (
        <g transform="translate(160, 122)">
          <circle cx="0" cy="-64" r="14" stroke="#94A3B8" strokeWidth="4" fill="none" />
          <path
            d="M0 48C-38 22-62-2-62-28C-62-48-46-62-28-62C-16-62-6-55 0-46C6-55 16-62 28-62C46-62 62-48 62-28C62-2 38 22 0 48Z"
            fill="#CE0033"
          />
          <path
            d="M0 40C-32 18-53-3-53-26C-53-42-40-53-26-53C-15-53-6-47 0-39C6-47 15-53 26-53C40-53 53-42 53-26C53-3 32 18 0 40Z"
            fill="#E11D74"
          />
          <text x="0" y="-4" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            MERCI
          </text>
        </g>
      )}

      {model3d === 'laptop-stand' && (
        <g>
          <path d="M68 176L110 92L126 98L88 176H68Z" fill="#0D1520" />
          <path d="M232 176L190 92L174 98L212 176H232Z" fill="#0D1520" />
          <path d="M84 156H236L242 170H78L84 156Z" fill={accent} />
          <path d="M108 100H212L216 114H104L108 100Z" fill="#1E293B" />
        </g>
      )}

      {model3d === 'pen-pot' && (
        <g>
          <path d="M116 68C116 60 204 60 204 68V176C204 185 116 185 116 176V68Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          {[88, 106, 124, 142, 160].map((y) => (
            <path
              key={y}
              d={`M116 ${y} Q138 ${y - 6}, 160 ${y} T204 ${y}`}
              stroke="#CBD5E1"
              strokeWidth="2.5"
              fill="none"
            />
          ))}
          <ellipse cx="160" cy="68" rx="44" ry="10" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="142" y="34" width="10" height="36" rx="4" transform="rotate(-12 142 34)" fill="#CE0033" />
          <rect x="166" y="30" width="9" height="40" rx="4" transform="rotate(14 166 30)" fill={accent} />
        </g>
      )}

      {model3d === 'magnet-name' && (
        <g>
          <rect x="92" y="76" width="136" height="90" rx="22" fill="#0D1520" />
          <rect x="98" y="70" width="124" height="84" rx="18" fill={accent} />
          <text x="160" y="121" textAnchor="middle" fill="#0D1520" fontSize="24" fontWeight="800" fontFamily="Bricolage Grotesque, sans-serif">
            DAKAR
          </text>
          <circle cx="116" cy="90" r="5" fill="#0D1520" fillOpacity="0.18" />
        </g>
      )}

      {model3d === 'bookmark-name' && (
        <g transform="rotate(-14 160 120)">
          <rect x="132" y="36" width="56" height="168" rx="16" fill="#0D1520" />
          <rect x="138" y="42" width="44" height="156" rx="12" fill={accent} />
          <circle cx="160" cy="58" r="6" fill="#E4E9F0" />
          <text
            x="160"
            y="128"
            textAnchor="middle"
            fill="#0D1520"
            fontSize="16"
            fontWeight="800"
            fontFamily="Bricolage Grotesque, sans-serif"
            transform="rotate(-90 160 128)"
          >
            AMINATA
          </text>
        </g>
      )}

      {model3d === 'cable-holder' && (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${78 + i * 44}, 126)`}>
              <rect x="0" y="0" width="32" height="36" rx="9" fill={i % 2 === 0 ? '#0D1520' : '#2855A5'} />
              <circle cx="16" cy="14" r="7" fill="#E4E9F0" />
              <rect x="13" y="0" width="6" height="10" fill="#E4E9F0" />
            </g>
          ))}
        </g>
      )}

      {model3d === 'luggage-tag' && (
        <g transform="rotate(8 160 120)">
          <path d="M88 76H226L248 120L226 164H88C78 164 70 156 70 146V94C70 84 78 76 88 76Z" fill="#0D1520" />
          <path d="M94 84H220L238 120L220 156H94C86 156 80 150 80 142V98C80 90 86 84 94 84Z" fill="#2855A5" />
          <circle cx="102" cy="120" r="8" fill="#E4E9F0" />
          <rect x="122" y="106" width="84" height="8" rx="4" fill="#FFFFFF" />
          <rect x="122" y="122" width="58" height="6" rx="3" fill="#F6C343" />
        </g>
      )}

      {model3d === 'letter-decor' && (
        <g>
          <text
            x="166"
            y="174"
            textAnchor="middle"
            fill="#0D1520"
            fillOpacity="0.2"
            fontSize="138"
            fontWeight="800"
            fontFamily="Bricolage Grotesque, sans-serif"
          >
            A
          </text>
          <text
            x="156"
            y="168"
            textAnchor="middle"
            fill="#CE0033"
            fontSize="138"
            fontWeight="800"
            fontFamily="Bricolage Grotesque, sans-serif"
          >
            A
          </text>
        </g>
      )}

      {model3d === 'arch-decor' && (
        <g>
          <path d="M100 180V116C100 82 127 56 160 56C193 56 220 82 220 116V180H188V118C188 102 175 88 160 88C145 88 132 102 132 118V180H100Z" fill="#0D1520" />
          <path d="M110 180V116C110 88 132 66 160 66C188 66 210 88 210 116V180H194V118C194 98 179 82 160 82C141 82 126 98 126 118V180H110Z" fill="#D4A024" />
        </g>
      )}

      {(model3d === 'desk-organizer' || model3d === 'stl-custom' || model3d === 'keychain-name' || model3d === 'phone-stand' || model3d === 'spiral-vase' || model3d === 'math-kit') && (
        <g>
          <rect x="82" y="102" width="156" height="72" rx="14" fill="#0D1520" />
          <rect x="88" y="88" width="144" height="78" rx="12" fill={accent} />
          <rect x="102" y="104" width="54" height="46" rx="8" fill="#FFFFFF" fillOpacity="0.88" />
          <rect x="166" y="104" width="52" height="22" rx="6" fill="#0D1520" fillOpacity="0.18" />
          <rect x="166" y="132" width="52" height="18" rx="6" fill="#CE0033" fillOpacity="0.85" />
          <text x="129" y="131" textAnchor="middle" fill="#0D1520" fontSize="11" fontWeight="800" fontFamily="Bricolage Grotesque, sans-serif">
            PACK
          </text>
        </g>
      )}
    </svg>
  );
}

export const ProductThumb: React.FC<ProductThumbProps> = ({
  name,
  imageUrl,
  model3d,
  colorHex,
  className = '',
  aspectClass = 'aspect-[4/3]',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${aspectClass} ${className}`}
    >
      {imageUrl && !imgFailed ? (
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
        />
      ) : (
        <ProceduralThumbSvg model3d={model3d} colorHex={colorHex} />
      )}
    </div>
  );
};
