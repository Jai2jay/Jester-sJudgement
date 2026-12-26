import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { Suit } from '../types/game';
import { SUIT_META, formatElapsed } from '../utils/deck';
import winSmileImg from '../assets/win-smile.jpg';
import winGothamBg from '../assets/win-gotham-bg.jpg';

interface WinScreenProps {
  selectedSuit: Suit;
  elapsedMs: number;
  mistakes: number;
  adminUsed: boolean;
  onPlayAgain: () => void;
}

const CONFETTI_CARDS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 4.3 + (i % 3) * 2) % 95}%`,
  delay: (i % 8) * 0.22,
  duration: 3.2 + (i % 5) * 0.5,
  drift: (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 8),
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
  mistakes,
  adminUsed,
  onPlayAgain,
}) => {
  const suitMeta = SUIT_META[selectedSuit];
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-heading"
      className="fixed inset-0 z-[180] flex items-center justify-center overflow-hidden bg-[#07040d] p-4"
    >
      {/* Full-screen Gotham skyline & smoke background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.img
          src={winGothamBg}
          alt=""
          className="h-full w-full object-cover object-center will-change-transform"
          initial={shouldReduceMotion ? false : { scale: 1.06, opacity: 0 }}
          animate={
            shouldReduceMotion
              ? { scale: 1, opacity: 1 }
              : { scale: [1.04, 1.09, 1.04], opacity: 1 }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0.2 }
              : {
                opacity: { duration: 0.5 },
                scale: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
              }
          }
        />
        <div className="comic-halftone absolute inset-0 opacity-45" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(7,4,13,0.35) 0%, rgba(7,4,13,0.72) 100%)',
          }}
        />
      </div>
      {/* Burning confetti of falling cards turning to embers & ash */}
      {!shouldReduceMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {CONFETTI_CARDS.map((item) => (
            <motion.div
              key={item.id}
              initial={{
                y: '-14vh',
                x: 0,
                opacity: 0.95,
                scale: 1,
                rotate: item.rotateStart,
              }}
              animate={{
                y: '108vh',
                x: [0, item.drift, -item.drift * 0.65, item.drift * 0.4],
                opacity: [0.95, 1, 0.9, 0],
                scale: [1, 0.96, 0.78, 0.32],
                rotate: item.rotateEnd,
              }}
              transition={{
                duration: item.duration,
                delay: item.delay,
                repeat: Infinity,
                ease: 'easeIn',
                times: [0, 0.32, 0.72, 1],
              }}
              style={{ left: item.left }}
              className="burning-confetti-card absolute top-0 h-12 w-9"
            >
              {/* Flickering fire & ember glow trailing behind the falling card */}
              <div
                className="animate-flame-flicker pointer-events-none absolute -inset-x-1.5 -top-3 bottom-1 rounded-full blur-[5px]"
                style={{
                  background:
                    'radial-gradient(ellipse at bottom, rgba(255,220,90,0.85) 0%, rgba(255,95,0,0.75) 45%, rgba(220,20,60,0.35) 75%, transparent 100%)',
                }}
              />

              {/* Rising ember sparks */}
              <span
                className="animate-flame-flicker absolute -top-3 left-1.5 h-1.5 w-1.5 rounded-full bg-[#ffe066] shadow-[0_0_6px_#ff6a00]"
                style={{ animationDelay: '70ms' }}
              />
              <span
                className="animate-flame-flicker absolute -top-4 right-1.5 h-1 w-1 rounded-full bg-[#ff7b00] shadow-[0_0_5px_#ff2a00]"
                style={{ animationDelay: '150ms' }}
              />

              {/* Card body charring from cream paper -> glowing ember -> ash */}
              <motion.div
                animate={{
                  backgroundColor: ['#faf5e8', '#f4c77b', '#47150a', '#120705'],
                  borderColor: [item.color, '#ff7b00', '#ff2a00', '#2b1008'],
                }}
                transition={{
                  duration: item.duration,
                  delay: item.delay,
                  repeat: Infinity,
                  ease: 'easeIn',
                  times: [0, 0.3, 0.7, 1],
                }}
                className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-md border-2 shadow-[0_0_14px_rgba(255,90,0,0.75)]"
              >
                <span className="relative z-10 font-serif text-lg" style={{ color: item.color }}>
                  {item.symbol}
                </span>

                {/* Progressive bottom-to-top char & flame line consuming the card */}
                <motion.div
                  initial={{ scaleY: 0.12 }}
                  animate={{ scaleY: [0.12, 0.45, 0.88, 1.15] }}
                  transition={{
                    duration: item.duration,
                    delay: item.delay,
                    repeat: Infinity,
                    ease: 'easeIn',
                    times: [0, 0.3, 0.7, 1],
                  }}
                  style={{ transformOrigin: 'bottom center' }}
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0403] via-[#ff4500]/90 to-[#ffe066]/45"
                />
              </motion.div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Win card modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 290, damping: 20 }}
        className="relative z-10 w-full max-w-md rounded-2xl border-4 border-[#07040d] bg-gradient-to-b from-[#23103d] to-[#110820] p-5 text-center shadow-[8px_8px_0_#07040d,0_0_45px_rgba(57,255,20,0.45)] sm:p-6"
      >
        {/* Subtle abstract background texture from the Joker Smile artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[12px]"
        >
          <img
            src={winSmileImg}
            alt=""
            className="h-full w-full scale-110 object-cover object-[55%_32%] opacity-[0.14] contrast-125 saturate-150 mix-blend-screen"
          />
          <div className="comic-halftone absolute inset-0 opacity-65" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#1a0b30]/45 via-[#110820]/75 to-[#0b0516]/90" />
        </div>

        {adminUsed && (
          <div className="pointer-events-none absolute -right-3 -top-3 z-20 rotate-12 rounded-lg border-[3px] border-[#07040d] bg-[#dc143c] px-3 py-1 font-comic text-base tracking-widest text-white shadow-[3px_3px_0_#07040d]">
            CHEATER!
          </div>
        )}

        <div className="relative z-10">
          <div className="mb-2 inline-block -rotate-2 rounded-full border-2 border-[#07040d] bg-[#39ff14] px-3 py-0.5 font-comic text-sm tracking-wider text-[#07040d] shadow-[2px_2px_0_#07040d]">
            &ldquo;SMILE! NOT BAD, KID!&rdquo;
          </div>

          <h2
            id="win-heading"
            className="joker-title-shadow font-comic text-4xl tracking-wider text-[#39ff14] sm:text-5xl"
          >
            JOKER OUTSMARTED!
          </h2>

          {/* Abstract framed Joker camera + Smile comic crop */}
          <div className="relative mx-auto my-3 h-28 w-full overflow-hidden rounded-xl border-[3px] border-[#07040d] shadow-[4px_4px_0_#07040d] sm:h-32">
            <img
              src={winSmileImg}
              alt="Joker Smile comic abstract"
              className="h-full w-full object-cover object-[54%_38%] contrast-125 saturate-125"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#5b2a86]/45 via-transparent to-[#39ff14]/25 mix-blend-color"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07040d]/85 via-transparent to-transparent"
            />
            <div className="absolute bottom-1.5 left-1/2 w-max -translate-x-1/2 rounded-full border-2 border-[#07040d] bg-[#f5d76e] px-3 py-0.5 font-comic text-xs tracking-wider text-[#07040d] shadow-[2px_2px_0_#07040d] sm:text-sm">
              ★ SELECTED FOR THE NEXT ROUND ★
            </div>
          </div>

          <p className="mt-1.5 text-sm text-zinc-200">
            You cleared Ace through King of{' '}
            <span className="font-semibold text-white">
              {suitMeta.symbol} {suitMeta.name}
            </span>{' '}
            plus a Joker in exact order — you&apos;re moving on to the next round!
          </p>

          <div className="my-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border-2 border-[#07040d] bg-black/60 p-3 shadow-[3px_3px_0_#07040d]">
              <div className="flex items-center justify-center gap-1.5 text-xs tracking-wider text-zinc-400 uppercase">
                <span>Total Time</span>
                {adminUsed && (
                  <span className="rounded border border-[#39ff14]/60 bg-[#39ff14]/15 px-1.5 py-0.5 font-comic text-[10px] tracking-wider text-[#39ff14]">
                    ADMIN RUN
                  </span>
                )}
              </div>
              <div className="font-hud mt-1 text-2xl font-bold tabular-nums text-[#00bfff]">
                {formatElapsed(elapsedMs)}
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#07040d] bg-black/60 p-3 shadow-[3px_3px_0_#07040d]">
              <div className="text-xs tracking-wider text-zinc-400 uppercase">
                Total Mistakes
              </div>
              <div className="font-hud mt-1 text-2xl font-bold text-[#ff8fa3]">
                {mistakes}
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
        </div>
      </motion.div>
    </div>
  );
};
