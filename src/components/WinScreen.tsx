import React from 'react';
import { motion } from 'framer-motion';
import type { Suit } from '../types/game';
import { SUIT_META, formatElapsed } from '../utils/deck';

interface WinScreenProps {
  selectedSuit: Suit;
  elapsedMs: number;
  attempts: number;
  onPlayAgain: () => void;
}

const CONFETTI_CARDS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 4.7 + (i % 3) * 2) % 96}%`,
  delay: (i % 7) * 0.14,
  duration: 2.8 + (i % 5) * 0.45,
  rotateStart: (i % 2 === 0 ? 1 : -1) * (15 + (i % 4) * 20),
  rotateEnd: (i % 2 === 0 ? -1 : 1) * (160 + (i % 3) * 70),
  symbol: ['♠', '♥', '♦', '♣', '★'][i % 5],
  color:
    i % 4 === 0
      ? '#39ff14'
      : i % 4 === 1
        ? '#dc143c'
        : i % 4 === 2
          ? '#00bfff'
          : '#a855f7',
}));

export const WinScreen: React.FC<WinScreenProps> = ({
  selectedSuit,
  elapsedMs,
  attempts,
  onPlayAgain,
}) => {
  const suitMeta = SUIT_META[selectedSuit];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-heading"
      className="fixed inset-0 z-[180] flex items-center justify-center overflow-hidden bg-[#07040d]/78 p-4 backdrop-blur-sm"
    >
      {/* Confetti of falling cards */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI_CARDS.map((item) => (
          <motion.div
            key={item.id}
            initial={{ y: '-12vh', opacity: 0.95, rotate: item.rotateStart }}
            animate={{ y: '112vh', opacity: [0.95, 1, 0.7], rotate: item.rotateEnd }}
            transition={{
              duration: item.duration,
              delay: item.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{ left: item.left, borderColor: item.color }}
            className="absolute top-0 flex h-12 w-9 items-center justify-center rounded-md border-2 bg-[#faf5e8] shadow-lg"
          >
            <span className="font-serif text-lg" style={{ color: item.color }}>
              {item.symbol}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Win card modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 290, damping: 20 }}
        className="relative z-10 w-full max-w-md rounded-2xl border-4 border-[#07040d] bg-gradient-to-b from-[#23103d] to-[#110820] p-6 text-center shadow-[8px_8px_0_#07040d,0_0_45px_rgba(57,255,20,0.45)]"
      >
        <div className="mb-2 inline-block -rotate-2 rounded-full border-2 border-[#07040d] bg-[#39ff14] px-3 py-0.5 font-comic text-sm tracking-wider text-[#07040d] shadow-[2px_2px_0_#07040d]">
          &ldquo;NOT BAD, KID!&rdquo;
        </div>

        <h2
          id="win-heading"
          className="joker-title-shadow font-comic text-4xl tracking-wider text-[#39ff14] sm:text-5xl"
        >
          JOKER OUTSMARTED!
        </h2>

        <p className="mt-2 text-sm text-zinc-200">
          You cleared Ace through King of{' '}
          <span className="font-semibold text-white">
            {suitMeta.symbol} {suitMeta.name}
          </span>{' '}
          plus a Joker in exact order!
        </p>

        <div className="my-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border-2 border-[#07040d] bg-black/50 p-3 shadow-[3px_3px_0_#07040d]">
            <div className="text-xs tracking-wider text-zinc-400 uppercase">
              Total Time
            </div>
            <div className="font-hud mt-1 text-2xl font-bold tabular-nums text-[#00bfff]">
              {formatElapsed(elapsedMs)}
            </div>
          </div>

          <div className="rounded-xl border-2 border-[#07040d] bg-black/50 p-3 shadow-[3px_3px_0_#07040d]">
            <div className="text-xs tracking-wider text-zinc-400 uppercase">
              Total Attempts
            </div>
            <div className="font-hud mt-1 text-2xl font-bold text-[#f5d76e]">
              {attempts}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlayAgain}
          autoFocus
          className="joker-btn w-full rounded-xl bg-[#39ff14] px-6 py-3 font-comic text-2xl tracking-wider text-[#07040d] hover:bg-[#7CFC00]"
        >
          PLAY AGAIN
        </button>
      </motion.div>
    </div>
  );
};
