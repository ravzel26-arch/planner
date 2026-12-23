import { useState } from 'react';

type BrandMarkProps = {
  size?: 'sm' | 'md';
  hideTextOnMobile?: boolean;
};

/**
 * Renders the official PLANNORA logo inside a perfectly circular (round) frame
 * paired cleanly with the PLANNORA wordmark.
 */
export function BrandMark({ size = 'md', hideTextOnMobile = false }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const circleClass = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const textClass = size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <div className="inline-flex items-center gap-2.5 select-none shrink-0">
      <div
        className={`${circleClass} shrink-0 rounded-full aspect-square overflow-hidden bg-[#FFF9EE] ring-1 ring-[var(--border-strong)] shadow-xs flex items-center justify-center`}
      >
        {!imgFailed ? (
          <img
            src="/plannora-logo.webp"
            alt="PLANNORA"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover scale-[1.18]"
          />
        ) : (
          <span className="font-display font-semibold text-[var(--accent)] text-sm">P</span>
        )}
      </div>
      <span
        className={`font-semibold tracking-[0.14em] text-[var(--text)] whitespace-nowrap ${textClass} ${
          hideTextOnMobile ? 'hidden sm:inline' : ''
        }`}
      >
        PLANNORA
      </span>
    </div>
  );
}
