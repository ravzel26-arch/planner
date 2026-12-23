import { useMemo } from 'react';
import type { PlannerTheme } from '@backend/index';

type ConfettiShowerProps = {
  triggerKey: number;
  intensity?: 'mini' | 'full';
  scope?: 'container' | 'viewport';
  theme?: PlannerTheme;
};

const CONFETTI_PALETTES: Record<PlannerTheme, readonly string[]> = {
  universal: ['#7C2AE8', '#8B3DFF', '#5B18C9', '#F59E0B', '#EC4899', '#C4B5FD'],
  bold: ['#F97316', '#FB923C', '#FACC15', '#38BDF8', '#F43F5E', '#E2E8F0'],
  bloom: ['#C85A7C', '#EC4899', '#F472B6', '#F59E0B', '#A855F7', '#FBCFE8'],
};

/**
 * Smooth top-down falling confetti shower using pure CSS animations (no external libs).
 */
export function ConfettiShower({
  triggerKey,
  intensity = 'full',
  scope = 'container',
  theme = 'universal',
}: ConfettiShowerProps) {
  const count = intensity === 'mini' ? 16 : 42;
  const palette = CONFETTI_PALETTES[theme];

  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const seed = (i * 37 + triggerKey * 13) % 100;
        const left = (seed * 0.96 + 2) % 96;
        const delay = (i % 8) * (intensity === 'mini' ? 40 : 65);
        const duration = intensity === 'mini' ? 1.05 + (i % 4) * 0.14 : 1.7 + (i % 5) * 0.2;
        const drift = ((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 12));
        const width = i % 3 === 0 ? 8 : 6;
        const height = i % 3 === 0 ? 12 : 9;
        return {
          id: `${triggerKey}-${i}`,
          left,
          delay,
          duration,
          drift,
          width,
          height,
          color: palette[i % palette.length] ?? '#7C2AE8',
        };
      }),
    [count, intensity, palette, triggerKey]
  );

  if (triggerKey === 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden z-50 ${
        scope === 'viewport' ? 'fixed inset-0' : 'absolute inset-0'
      }`}
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-shower-piece"
          style={{
            left: `${p.left}%`,
            width: `${p.width}px`,
            height: `${p.height}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}ms`,
            animationDuration: `${p.duration}s`,
            ['--confetti-drift' as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
