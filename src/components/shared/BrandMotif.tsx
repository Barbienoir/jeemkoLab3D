import React, { useId } from 'react';

interface BrandMotifProps {
  /**
   * 01 · 'tags' — staggered tilted tag signature pattern
   * 02 · 'outline' — calm tone-on-tone outline tag pattern behind text
   * 03 · 'strata' — diagonal pill-ended 3D layer stripes
   */
  pattern: 'tags' | 'outline' | 'strata';
  tone?: 'light' | 'dark' | 'yellow';
  opacity?: number;
  className?: string;
}

export const BrandMotif: React.FC<BrandMotifProps> = ({
  pattern,
  tone = 'light',
  opacity = 1,
  className = '',
}) => {
  const rawId = useId().replace(/:/g, '');
  const patId = `jeemko-motif-${pattern}-${rawId}`;

  if (pattern === 'outline') {
    const stroke =
      tone === 'dark' ? '#FFFFFF' : tone === 'yellow' ? '#FFFFFF' : '#0E1621';
    const baseOpacity = tone === 'dark' ? 0.08 : tone === 'yellow' ? 0.25 : 0.06;
    return (
      <svg
        aria-hidden="true"
        className={`pointer-events-none select-none w-full h-full ${className}`}
        style={{ opacity }}
      >
        <defs>
          <pattern id={patId} width="140" height="120" patternUnits="userSpaceOnUse">
            <g transform="translate(18 14) rotate(-14 18 22)" stroke={stroke} strokeOpacity={baseOpacity} strokeWidth="1.8" fill="none">
              <path d="M8 11L18 3L28 11C29.4 12.1 30 13.7 30 15.5V33C30 35.8 27.8 38 25 38H11C8.2 38 6 35.8 6 33V15.5C6 13.7 6.6 12.1 8 11Z" />
              <circle cx="18" cy="12" r="2" />
              <path d="M21 17V27.5C21 30.2 19 32 16.4 32C14.6 32 13.4 31.1 12.6 29.9" strokeLinecap="round" strokeWidth="2.8" />
              <path d="M16.5 9C15.8 4 18.2 0.8 22.5 1.5" strokeLinecap="round" />
            </g>
            <g transform="translate(88 70) rotate(-14 18 22)" stroke={stroke} strokeOpacity={baseOpacity} strokeWidth="1.8" fill="none">
              <path d="M8 11L18 3L28 11C29.4 12.1 30 13.7 30 15.5V33C30 35.8 27.8 38 25 38H11C8.2 38 6 35.8 6 33V15.5C6 13.7 6.6 12.1 8 11Z" />
              <circle cx="18" cy="12" r="2" />
              <path d="M21 17V27.5C21 30.2 19 32 16.4 32C14.6 32 13.4 31.1 12.6 29.9" strokeLinecap="round" strokeWidth="2.8" />
              <path d="M16.5 9C15.8 4 18.2 0.8 22.5 1.5" strokeLinecap="round" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patId})`} />
      </svg>
    );
  }

  if (pattern === 'tags') {
    const tagFill = tone === 'yellow' ? '#FFFFFF' : '#F8BE3D';
    const jColor = '#0E1621';
    const strColor = tone === 'dark' ? '#FFFFFF' : '#0E1621';
    const holeColor = tone === 'dark' ? '#0E1621' : tone === 'yellow' ? '#F8BE3D' : '#FFFFFF';
    return (
      <svg
        aria-hidden="true"
        className={`pointer-events-none select-none w-full h-full ${className}`}
        style={{ opacity }}
      >
        <defs>
          <pattern id={patId} width="128" height="104" patternUnits="userSpaceOnUse">
            <g transform="translate(14 8) rotate(-14 16 20)">
              <path d="M6 10L16 2L26 10C27.2 11 28 12.5 28 14.2V30C28 32.8 25.8 35 23 35H9C6.2 35 4 32.8 4 30V14.2C4 12.5 4.8 11 6 10Z" fill={tagFill} />
              <circle cx="16" cy="11" r="1.9" fill={holeColor} />
              <path d="M19 16V25C19 27.6 17.1 29.4 14.6 29.4C13 29.4 11.7 28.6 11 27.4" stroke={jColor} strokeWidth="3.6" strokeLinecap="round" fill="none" />
              <path d="M14.5 8.5C13.8 4 16 0.8 20 1.4" stroke={strColor} strokeWidth="1.6" strokeLinecap="round" fill="none" />
            </g>
            <g transform="translate(76 58) rotate(-14 16 20)">
              <path d="M6 10L16 2L26 10C27.2 11 28 12.5 28 14.2V30C28 32.8 25.8 35 23 35H9C6.2 35 4 32.8 4 30V14.2C4 12.5 4.8 11 6 10Z" fill={tagFill} />
              <circle cx="16" cy="11" r="1.9" fill={holeColor} />
              <path d="M19 16V25C19 27.6 17.1 29.4 14.6 29.4C13 29.4 11.7 28.6 11 27.4" stroke={jColor} strokeWidth="3.6" strokeLinecap="round" fill="none" />
              <path d="M14.5 8.5C13.8 4 16 0.8 20 1.4" stroke={strColor} strokeWidth="1.6" strokeLinecap="round" fill="none" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patId})`} />
      </svg>
    );
  }

  // pattern === 'strata' (diagonal layer-by-layer pills)
  const pillPrimary = tone === 'yellow' ? '#0E1621' : '#F8BE3D';
  const pillSecondary =
    tone === 'dark' ? '#53606C' : tone === 'yellow' ? '#FFFFFF' : '#0E1621';

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-full ${className}`}
      style={{ opacity }}
    >
      <defs>
        <pattern
          id={patId}
          width="112"
          height="64"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-35)"
        >
          <rect x="4" y="8" width="66" height="10" rx="5" fill={pillPrimary} />
          <rect x="80" y="8" width="24" height="10" rx="5" fill={pillSecondary} />
          <rect x="26" y="30" width="54" height="10" rx="5" fill={pillPrimary} />
          <rect x="-8" y="30" width="24" height="10" rx="5" fill={pillSecondary} />
          <rect x="10" y="52" width="44" height="8" rx="4" fill={pillSecondary} opacity="0.55" />
          <rect x="64" y="52" width="42" height="8" rx="4" fill={pillPrimary} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patId})`} />
    </svg>
  );
};
