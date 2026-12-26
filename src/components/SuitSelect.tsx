import React from 'react';
import { motion } from 'framer-motion';
import type { Suit } from '../types/game';
import { SUITS, SUIT_META } from '../utils/deck';

interface SuitSelectProps {
  onSelectSuit: (suit: Suit) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const SuitSelect: React.FC<SuitSelectProps> = ({
  onSelectSuit,
  soundEnabled,
  onToggleSound,
  isFullscreen,
  onToggleFullscreen,
}) => {
  return (
    <section
      aria-label="Suit selection"
      className="relative z-10 flex min-h-dvh w-full flex-col items-center justify-center px-4 py-6"
    >
      {/* Top-right audio & fullscreen controls */}
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className="joker-btn flex items-center gap-1.5 rounded-full bg-[#1e0f33] px-3 py-1.5 text-xs font-semibold tracking-wider text-[#00bfff] uppercase"
        >
          <span>{isFullscreen ? '🗗' : '⛶'}</span>
          <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={
            soundEnabled
              ? 'Mute circus music and sound effects'
              : 'Enable circus music and sound effects'
          }
          className="joker-btn flex items-center gap-1.5 rounded-full bg-[#1e0f33] px-3 py-1.5 text-xs font-semibold tracking-wider text-[#39ff14] uppercase"
        >
          <span>{soundEnabled ? '🔊' : '🔇'}</span>
          <span>{soundEnabled ? 'Music On' : 'Muted'}</span>
        </button>
      </div>

      {/* Dripping-paint / jagged title */}
      <motion.div
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="mb-6 text-center"
      >
        <div className="relative inline-block">
          <h1 className="joker-title-shadow font-comic text-5xl tracking-wider text-[#39ff14] sm:text-6xl md:text-7xl">
            JOKER&apos;S WILD MEMORY
          </h1>
          {/* Dripping paint SVG accent under title */}
          <svg
            viewBox="0 0 420 26"
            className="mx-auto -mt-1.5 h-5 w-64 sm:w-80"
            aria-hidden="true"
          >
            <path
              d="M15 2 H405 C405 2, 392 12, 385 10 C378 8, 376 23, 370 23 C364 23, 362 8, 342 8 C320 8, 316 17, 309 17 C302 17, 298 6, 250 6 C210 6, 206 24, 198 24 C190 24, 187 7, 132 7 C100 7, 97 19, 90 19 C83 19, 80 6, 40 6 C25 6, 15 2, 15 2 Z"
              fill="#39ff14"
              stroke="#07040d"
              strokeWidth="2.5"
            />
          </svg>
        </div>

        <p className="font-marker mt-2 text-base text-[#f5d76e] drop-shadow-[0_2px_2px_#07040d] sm:text-xl">
          &ldquo;Why so serious? Remember the cards.&rdquo;
        </p>
        <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-300 sm:text-base">
          Pick a suit to begin. Uncover <span className="font-semibold text-white">Ace → King</span> of your suit,
          then <span className="font-semibold text-[#39ff14]">either Joker</span> in exact order across all 54 cards.
        </p>
      </motion.div>

      {/* Suit cards container with Joker grin silhouette behind them */}
      <div className="relative w-full max-w-4xl">
        {/* Joker grin silhouette behind suit tiles */}
        <svg
          viewBox="0 0 700 260"
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[108%] max-w-[760px] -translate-x-1/2 -translate-y-1/2 opacity-25"
        >
          <path
            d="M40 70 C130 235, 570 235, 660 70 C605 135, 495 182, 350 182 C205 182, 95 135, 40 70 Z"
            fill="#dc143c"
          />
          <path
            d="M85 95 C170 205, 530 205, 615 95 C550 140, 460 162, 350 162 C240 162, 150 140, 85 95 Z"
            fill="#07040d"
          />
        </svg>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {SUITS.map((suit, idx) => {
            const meta = SUIT_META[suit];
            return (
              <motion.button
                key={suit}
                type="button"
                initial={{ opacity: 0, y: 24, rotate: idx % 2 === 0 ? -2 : 2 }}
                animate={{ opacity: 1, y: 0, rotate: idx % 2 === 0 ? -1.2 : 1.2 }}
                whileHover={{
                  y: -10,
                  scale: 1.05,
                  rotate: idx % 2 === 0 ? 1.5 : -1.5,
                }}
                whileTap={{ scale: 0.97 }}
                transition={{ delay: idx * 0.06, type: 'spring', stiffness: 320, damping: 20 }}
                onClick={() => onSelectSuit(suit)}
                aria-label={`Play with ${meta.name} (${meta.symbol})`}
                style={{
                  boxShadow: `6px 6px 0 #07040d, 0 0 22px ${meta.smokeGlow.replace(/[\d.]+\)$/, '0.18)')}`,
                }}
                className={`group relative flex aspect-[5/7] w-full flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-[#07040d] bg-[#faf5e8] p-3 text-left transition-shadow duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#39ff14] sm:p-4 ${meta.ringClass}`}
              >
                {/* Hover colored smoke aura inside tile */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background: `radial-gradient(circle at center, ${meta.smokeGlow.replace(
                      /[\d.]+\)$/,
                      '0.22)',
                    )} 0%, transparent 72%)`,
                  }}
                />

                {/* Top corner */}
                <div
                  className="relative z-10 flex items-center justify-between"
                  style={{ color: meta.isRed ? '#c8102e' : '#111118' }}
                >
                  <span className="font-comic text-2xl leading-none sm:text-3xl">
                    {meta.symbol}
                  </span>
                  <span className="rounded-full border border-black/20 bg-black/5 px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase text-zinc-800">
                    14 Cards
                  </span>
                </div>

                {/* Center large pip */}
                <div className="relative z-10 flex flex-1 flex-col items-center justify-center">
                  <span
                    className="font-serif text-6xl leading-none transition-transform duration-300 group-hover:scale-115 sm:text-7xl"
                    style={{
                      color: meta.isRed ? '#c8102e' : '#111118',
                      filter: `drop-shadow(0 4px 10px ${meta.smokeGlow})`,
                    }}
                  >
                    {meta.symbol}
                  </span>
                  <span className="font-comic mt-2 text-2xl tracking-wider text-[#07040d] sm:text-3xl">
                    {meta.name}
                  </span>
                </div>

                {/* Bottom CTA bar */}
                <div
                  className="relative z-10 flex items-center justify-center rounded-lg border-2 border-[#07040d] py-1.5 text-center font-comic text-base tracking-wider text-white transition-colors sm:text-lg"
                  style={{
                    backgroundColor: '#5b2a86',
                  }}
                >
                  <span className="group-hover:text-[#39ff14]">SELECT {meta.symbol}</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
