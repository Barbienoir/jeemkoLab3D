import React, { useId } from 'react';

interface CartIconProps {
  className?: string;
  /**
   * 'default' — warm rounded artisan tote / panier
   * 'add' — warm panier with a crisp cutout '+' badge for quick-add buttons
   * 'added' — warm panier with a friendly check mark confirmation
   */
  variant?: 'default' | 'add' | 'added';
}

/**
 * Custom human-feeling basket / atelier tote icon ("panier d'atelier").
 * Uses soft rounded geometry, an arched handle, stitched rim dots, and a warm
 * subtle smile curve instead of a cold industrial shopping trolley or boxy bag.
 */
export const CartIcon: React.FC<CartIconProps> = ({
  className = 'w-5 h-5',
  variant = 'default',
}) => {
  const maskId = `cart-plus-cut-${useId().replace(/:/g, '')}`;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {variant === 'add' && (
        <defs>
          <mask id={maskId}>
            <rect width="24" height="24" fill="white" />
            <path
              d="M18.8 3.9V7.5M17 5.7H20.6"
              stroke="black"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </mask>
        </defs>
      )}

      {/* Arched soft carry handle */}
      <path
        d="M8.5 9.2V7.6C8.5 5.34 10.07 3.7 12 3.7C13.93 3.7 15.5 5.34 15.5 7.6V9.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Rounded welcoming woven basket / atelier tote body */}
      <path
        d="M4.8 10.6C4.7 9.72 5.38 9 6.26 9H17.74C18.62 9 19.3 9.72 19.2 10.6L18.28 17.5C18.02 19.48 16.33 20.95 14.34 20.95H9.66C7.67 20.95 5.98 19.48 5.72 17.5L4.8 10.6Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle stitched attachment dots on the rim */}
      <circle cx="8.5" cy="11.2" r="0.85" fill="currentColor" />
      <circle cx="15.5" cy="11.2" r="0.85" fill="currentColor" />

      {/* Warm friendly curve (or check mark when added) */}
      {variant === 'added' ? (
        <path
          d="M9.2 15.1L11.15 17L15 13.1"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M9.5 14.4C10.15 15.4 11 15.9 12 15.9C13 15.9 13.85 15.4 14.5 14.4"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
      )}

      {/* Quick-add badge with true cutout '+' so it adapts to any background color */}
      {variant === 'add' && (
        <circle cx="18.8" cy="5.7" r="4.1" fill="currentColor" mask={`url(#${maskId})`} />
      )}
    </svg>
  );
};
