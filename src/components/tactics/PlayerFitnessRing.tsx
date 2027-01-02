import React from 'react';

interface PlayerFitnessRingProps {
  fitness: number | null;
}

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function getFitnessTone(fitness: number): 'high' | 'medium' | 'low' {
  if (fitness > 75) return 'high';
  if (fitness > 50) return 'medium';
  return 'low';
}

export const PlayerFitnessRing: React.FC<PlayerFitnessRingProps> = ({ fitness }) => {
  if (fitness == null || !Number.isFinite(fitness)) return null;

  const clamped = Math.max(0, Math.min(100, Math.round(fitness)));
  const offset = CIRCUMFERENCE * (1 - clamped / 100);
  const tone = getFitnessTone(clamped);

  return (
    <svg
      className={`token-fitness-ring fitness-${tone}`}
      viewBox="0 0 44 44"
      aria-hidden="true"
    >
      <circle
        className="token-fitness-track"
        cx="22"
        cy="22"
        r={RADIUS}
        fill="none"
        strokeWidth="3.2"
      />
      {clamped > 0 && (
        <circle
          className="token-fitness-arc"
          cx="22"
          cy="22"
          r={RADIUS}
          fill="none"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform="rotate(-90 22 22)"
        />
      )}
    </svg>
  );
};
