import React from 'react';

export type BrandMarkVariant = 'auto' | 'color' | 'inverted' | 'mono-dark' | 'gold' | 'app-icon';

interface BrandMarkProps {
  inverted?: boolean;
  compact?: boolean;
  subtitle?: string;
  variant?: BrandMarkVariant;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Official Jeemko Lab tilted hanging tag symbol with curved string and bold rounded J.
 * Matches Slide 8 ("Déclinaisons") of the brand chart.
 */
export const JeemkoTagSymbol: React.FC<{
  mode: 'light' | 'dark' | 'mono-dark' | 'gold' | 'app-icon';
  px: number;
  className?: string;
}> = ({ mode, px, className = '' }) => {
  if (mode === 'app-icon') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="15" fill="#0E1621" />
        <g transform="rotate(-11 32 35)">
          <path
            d="M21 18.5L32 10L43 18.5C44.9 20 46 22.3 46 24.7V46C46 49.3 43.3 52 40 52H24C20.7 52 18 49.3 18 46V24.7C18 22.3 19.1 20 21 18.5Z"
            fill="#F8BE3D"
          />
          <circle cx="32" cy="21" r="2.7" fill="#0E1621" />
          <path
            d="M35.8 27.5V39.2C35.8 43 33.2 45.4 29.6 45.4C27.1 45.4 25.3 44.3 24.3 42.6"
            stroke="#0E1621"
            strokeWidth="5.4"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M29.4 17C28.8 11.4 32.3 7.6 36.8 8.6"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const tagFill =
    mode === 'mono-dark' ? '#0E1621' : mode === 'gold' ? '#FFFFFF' : '#F8BE3D';
  const jStroke =
    mode === 'dark' || mode === 'mono-dark'
      ? '#FFFFFF'
      : mode === 'gold'
        ? '#8A5A00'
        : '#0E1621';
  const stringStroke =
    mode === 'dark' || mode === 'gold' ? '#FFFFFF' : '#0E1621';
  const holeFill =
    mode === 'dark'
      ? '#0E1621'
      : mode === 'gold'
        ? '#8A5A00'
        : mode === 'mono-dark'
          ? '#FFFFFF'
          : '#FFFFFF';

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 48 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <g transform="rotate(-10 24 29)">
        <path
          d="M12.5 16L24 7.5L35.5 16C37.2 17.3 38.2 19.4 38.2 21.6V41.5C38.2 44.8 35.5 47.5 32.2 47.5H15.8C12.5 47.5 9.8 44.8 9.8 41.5V21.6C9.8 19.4 10.8 17.3 12.5 16Z"
          fill={tagFill}
        />
        <circle cx="24" cy="18.2" r="2.6" fill={holeFill} />
        <path
          d="M27.6 24.5V35.2C27.6 38.8 25.1 41.1 21.7 41.1C19.3 41.1 17.6 40 16.6 38.4"
          stroke={jStroke}
          strokeWidth="5.1"
          strokeLinecap="round"
        />
      </g>
      {/* Curved hanging string emerging through the top eyelet */}
      <path
        d="M21.4 14.5C20.5 8.2 23.6 3.5 28.8 4.4"
        stroke={stringStroke}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  inverted = false,
  compact = false,
  subtitle,
  variant,
  size = 'md',
}) => {
  const resolved: BrandMarkVariant = variant || (inverted ? 'inverted' : 'auto');
  const iconPx = size === 'lg' ? 48 : size === 'sm' ? 30 : compact ? 34 : 38;
  const wordSize = size === 'lg' ? 'text-[26px]' : size === 'sm' ? 'text-[16px]' : 'text-[19px]';

  const displaySubtitle = subtitle ? subtitle.toUpperCase() : undefined;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {resolved === 'auto' ? (
        <>
          <JeemkoTagSymbol mode="light" px={iconPx} className="dark:hidden" />
          <JeemkoTagSymbol mode="dark" px={iconPx} className="hidden dark:block" />
        </>
      ) : resolved === 'inverted' ? (
        <JeemkoTagSymbol mode="dark" px={iconPx} />
      ) : resolved === 'mono-dark' ? (
        <JeemkoTagSymbol mode="mono-dark" px={iconPx} />
      ) : resolved === 'gold' ? (
        <JeemkoTagSymbol mode="gold" px={iconPx} />
      ) : resolved === 'app-icon' ? (
        <JeemkoTagSymbol mode="app-icon" px={iconPx} />
      ) : (
        <JeemkoTagSymbol mode="light" px={iconPx} />
      )}

      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display ${wordSize} font-extrabold tracking-tight whitespace-nowrap ${
              resolved === 'inverted' || resolved === 'gold'
                ? 'text-white'
                : resolved === 'mono-dark' || resolved === 'color'
                  ? 'text-jeemko-navy'
                  : 'text-jeemko-navy dark:text-white'
            }`}
          >
            Jeemko{' '}
            <span
              className={
                resolved === 'inverted'
                  ? 'text-jeemko-yellow'
                  : resolved === 'mono-dark'
                    ? 'text-jeemko-navy'
                    : resolved === 'gold'
                      ? 'text-white'
                      : resolved === 'color'
                        ? 'text-jeemko-gold-brown'
                        : 'text-jeemko-gold-brown dark:text-jeemko-yellow'
              }
            >
              Lab
            </span>
          </span>
          {displaySubtitle && (
            <span
              className={`text-[9.5px] font-semibold tracking-[0.22em] mt-1 whitespace-nowrap ${
                resolved === 'inverted' || resolved === 'gold'
                  ? 'text-slate-300'
                  : resolved === 'mono-dark' || resolved === 'color'
                    ? 'text-slate-600'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {displaySubtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
