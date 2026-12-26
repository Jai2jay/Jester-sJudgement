import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { SmokePulse } from '../types/game';

interface SmokeBackgroundProps {
  pulse: SmokePulse;
}

export const SmokeBackground: React.FC<SmokeBackgroundProps> = ({ pulse }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#07040d] select-none z-0"
    >
      {/* Layered drifting toxic smoke clouds (GPU transform/opacity only) */}
      <div
        className="animate-smoke-1 absolute -top-[18%] -left-[15%] h-[65vmax] w-[65vmax] rounded-full opacity-45 blur-[100px] mix-blend-screen will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(57,255,20,0.48) 0%, rgba(124,252,0,0.18) 42%, transparent 72%)',
        }}
      />
      <div
        className="animate-smoke-2 absolute -top-[10%] -right-[16%] h-[60vmax] w-[60vmax] rounded-full opacity-50 blur-[110px] mix-blend-screen will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(91,42,134,0.75) 0%, rgba(138,43,226,0.28) 48%, transparent 74%)',
        }}
      />
      <div
        className="animate-smoke-3 absolute -bottom-[22%] left-[8%] h-[62vmax] w-[62vmax] rounded-full opacity-40 blur-[115px] mix-blend-screen will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(30,144,255,0.48) 0%, rgba(0,191,255,0.2) 45%, transparent 72%)',
        }}
      />
      <div
        className="animate-smoke-4 absolute -bottom-[18%] -right-[10%] h-[58vmax] w-[58vmax] rounded-full opacity-40 blur-[105px] mix-blend-screen will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(220,20,60,0.5) 0%, rgba(178,16,49,0.2) 44%, transparent 72%)',
        }}
      />

      {/* Subtle SVG wispy smoke turbulence layer */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.07] mix-blend-screen"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="joker-smoke-wisp">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.018"
            numOctaves="3"
            seed="7"
          />
          <feColorMatrix
            type="matrix"
            values="0.4 0 0 0 0.2   0 0.9 0 0 0.1   0.6 0 0.9 0 0.3   0 0 0 0.55 0"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#joker-smoke-wisp)" />
      </svg>

      {/* Distorted grinning Joker smile silhouette in deep background */}
      <svg
        viewBox="0 0 600 260"
        className="animate-ghost-float absolute left-1/2 top-1/2 w-[min(86vw,780px)] -translate-x-1/2 -translate-y-1/2 opacity-[0.045] will-change-transform"
        fill="none"
      >
        <path
          d="M40 95 C115 215, 485 215, 560 95 C525 145, 445 190, 300 190 C155 190, 75 145, 40 95 Z"
          fill="#39ff14"
        />
        <path
          d="M65 110 C150 225, 450 225, 535 110"
          stroke="#dc143c"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M120 132 L138 164 M175 148 L187 180 M235 158 L242 190 M300 162 L300 194 M365 158 L358 190 M425 148 L413 180 M480 132 L462 164"
          stroke="#07040d"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>

      {/* Faint floating ghost silhouettes of playing-card suits */}
      <div className="animate-ghost-float absolute left-[7%] top-[16%] text-[7rem] text-[#39ff14]/[0.045] font-serif">
        ♠
      </div>
      <div
        className="animate-ghost-float absolute right-[9%] top-[20%] text-[6.5rem] text-[#dc143c]/[0.05] font-serif"
        style={{ animationDelay: '-4s' }}
      >
        ♥
      </div>
      <div
        className="animate-ghost-float absolute left-[12%] bottom-[14%] text-[6rem] text-[#00bfff]/[0.045] font-serif"
        style={{ animationDelay: '-8s' }}
      >
        ♦
      </div>
      <div
        className="animate-ghost-float absolute right-[12%] bottom-[16%] text-[6.5rem] text-[#a855f7]/[0.05] font-serif"
        style={{ animationDelay: '-11s' }}
      >
        ♣
      </div>

      {/* Ben-Day comic halftone dots & film grain */}
      <div className="comic-halftone absolute inset-0 opacity-70" />
      <div className="film-grain absolute inset-0 opacity-60" />

      {/* Reactive smoke intensity pulses on error or win */}
      <AnimatePresence>
        {pulse === 'error' && (
          <motion.div
            key="error-pulse"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.45, 0.18, 0.35, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            className="absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(circle at center, rgba(220,20,60,0.65) 0%, rgba(220,20,60,0.3) 45%, transparent 80%)',
            }}
          />
        )}
        {(pulse === 'win' || pulse === 'admin') && (
          <motion.div
            key={pulse}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.55, 0.25] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(circle at 35% 40%, rgba(57,255,20,0.45) 0%, transparent 55%), radial-gradient(circle at 65% 60%, rgba(168,85,247,0.5) 0%, transparent 55%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Dark edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 42%, rgba(4,2,8,0.86) 100%)',
        }}
      />
    </div>
  );
};
