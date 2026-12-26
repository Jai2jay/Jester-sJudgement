import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { CardData, JokerVariant, Rank, ScatterPoint, Suit } from '../types/game';
import { SUIT_META } from '../utils/deck';

interface CardProps {
  card: CardData;
  index: number;
  totalCards: number;
  position: ScatterPoint;
  playAreaSize: { width: number; height: number };
  isRevealed: boolean;
  isWrong: boolean;
  isJustMatched: boolean;
  isLocked: boolean;
  onSelect: (card: CardData) => void;
}

const CardBackArt: React.FC = () => (
  <div className="harlequin-back relative flex h-full w-full items-center justify-center overflow-hidden rounded-[9px] border-2 border-[#d4af37] shadow-[inset_0_0_10px_rgba(0,0,0,0.65),0_4px_10px_rgba(0,0,0,0.55)]">
    {/* Inner gold hairline frame */}
    <div className="pointer-events-none absolute inset-[3px] rounded-[6px] border border-[#f5d76e]/55" />

    {/* Subtle diagonal glossy sheen */}
    <div
      className="pointer-events-none absolute inset-0 opacity-25"
      style={{
        background:
          'linear-gradient(125deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.06) 32%, transparent 55%)',
      }}
    />

    {/* Bold Joker grin / laughing-mouth emblem */}
    <svg
      viewBox="0 0 80 80"
      className="h-[58%] w-[58%] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="32" fill="#1b0b2e" stroke="#d4af37" strokeWidth="2.5" />
      <path d="M21 29 L33 34 L23 36 Z" fill="#39ff14" />
      <path d="M59 29 L47 34 L57 36 Z" fill="#39ff14" />
      <path
        d="M16 42 C24 62, 56 62, 64 42 C57 48, 48 51, 40 51 C32 51, 23 48, 16 42 Z"
        fill="#dc143c"
        stroke="#07040d"
        strokeWidth="2"
      />
      <path
        d="M23 47 C30 55, 50 55, 57 47 C50 50, 30 50, 23 47 Z"
        fill="#fdf7e7"
      />
      <path
        d="M30 49 L30 53 M36 50 L36 54 M44 50 L44 54 M50 49 L50 53"
        stroke="#07040d"
        strokeWidth="1.2"
      />
    </svg>
  </div>
);

const FaceCardEmblem: React.FC<{
  rank: Rank;
  symbol: string;
  inkColor: string;
  accentColor: string;
}> = ({ rank, symbol, inkColor, accentColor }) => (
  <div className="relative flex h-[62%] w-[72%] flex-col items-center justify-center rounded-[5px] border-2 border-[#07040d] bg-gradient-to-b from-[#fffdf7] to-[#efe4cc] shadow-[2px_2px_0_#07040d]">
    <div
      className="pointer-events-none absolute inset-0 opacity-20"
      style={{
        backgroundImage: `radial-gradient(${accentColor} 1px, transparent 1px)`,
        backgroundSize: '4px 4px',
      }}
    />
    <svg viewBox="0 0 48 34" className="relative z-10 h-[44%] w-[64%]" aria-hidden="true">
      {rank === 'K' && (
        <path
          d="M6 27 L9 10 L18 18 L24 6 L30 18 L39 10 L42 27 Z"
          fill={accentColor}
          stroke="#07040d"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {rank === 'Q' && (
        <path
          d="M8 27 L12 12 L20 19 L24 7 L28 19 L36 12 L40 27 Z"
          fill={accentColor}
          stroke="#07040d"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {rank === 'J' && (
        <path
          d="M7 26 C10 14, 17 12, 24 18 C31 12, 38 14, 41 26 Z"
          fill={accentColor}
          stroke="#07040d"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      <circle cx="24" cy="6" r="2.6" fill="#ffd700" stroke="#07040d" strokeWidth="1.4" />
    </svg>
    <div
      className="relative z-10 flex items-center gap-0.5 font-comic leading-none"
      style={{ color: inkColor, fontSize: 'clamp(0.7rem, 1.35vw, 1.1rem)' }}
    >
      <span>{rank}</span>
      <span className="font-serif text-[0.85em]">{symbol}</span>
    </div>
  </div>
);

const JokerFaceArt: React.FC<{ variant: JokerVariant }> = ({ variant }) => {
  const isGreenPurple = variant === 'green-purple';
  const primary = isGreenPurple ? '#39ff14' : '#dc143c';
  const secondary = isGreenPurple ? '#5b2a86' : '#1e90ff';
  const hatAccent = isGreenPurple ? '#7CFC00' : '#00bfff';
  const bgGradient = isGreenPurple
    ? 'from-[#f4ffe8] via-[#f8f3ff] to-[#e9d8fd]'
    : 'from-[#fff2f4] via-[#f4f9ff] to-[#dbeafe]';

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[9px] border-2 border-[#07040d] bg-gradient-to-br ${bgGradient} p-1`}
      style={{
        boxShadow: isGreenPurple
          ? 'inset 0 0 12px rgba(57,255,20,0.4), 0 0 14px rgba(168,85,247,0.5)'
          : 'inset 0 0 12px rgba(220,20,60,0.35), 0 0 14px rgba(30,144,255,0.5)',
      }}
    >
      <div className="flex w-full items-center justify-between px-0.5">
        <span
          className="font-comic leading-none tracking-wider"
          style={{
            color: secondary,
            fontSize: 'clamp(0.48rem, 0.85vw, 0.7rem)',
            textShadow: `1px 1px 0 ${primary}`,
          }}
        >
          JOKER
        </span>
        <span
          className="leading-none"
          style={{ color: primary, fontSize: 'clamp(0.48rem, 0.85vw, 0.68rem)' }}
        >
          ★
        </span>
      </div>

      <svg
        viewBox="0 0 80 84"
        className="h-[66%] w-[86%] drop-shadow-[1px_2px_0_rgba(7,4,13,0.45)]"
        aria-hidden="true"
      >
        <path
          d="M16 30 C14 14, 26 8, 40 20 C54 8, 66 14, 64 30 Z"
          fill="#5b2a86"
          stroke="#07040d"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="25" r="4" fill={hatAccent} stroke="#07040d" strokeWidth="1.8" />
        <circle cx="65" cy="25" r="4" fill={hatAccent} stroke="#07040d" strokeWidth="1.8" />
        <path
          d="M14 34 L9 26 L20 29 L24 22 L32 28 L40 20 L48 28 L56 22 L60 29 L71 26 L66 34 Z"
          fill="#39ff14"
          stroke="#07040d"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M21 31 C21 26, 59 26, 59 31 L57 57 C55 71, 47 77, 40 77 C33 77, 25 71, 23 57 Z"
          fill="#fcfaf5"
          stroke="#07040d"
          strokeWidth="2.5"
        />
        <polygon points="30,38 35,44 30,50 25,44" fill={secondary} stroke="#07040d" strokeWidth="1.3" />
        <polygon points="50,38 55,44 50,50 45,44" fill={secondary} stroke="#07040d" strokeWidth="1.3" />
        <circle cx="30" cy="44" r="1.8" fill="#ffffff" />
        <circle cx="50" cy="44" r="1.8" fill="#ffffff" />
        <circle cx="40" cy="51" r="3" fill={primary} stroke="#07040d" strokeWidth="1.5" />
        <path
          d="M24 56 C30 71, 50 71, 56 56 C51 61, 45 63, 40 63 C35 63, 29 61, 24 56 Z"
          fill="#dc143c"
          stroke="#07040d"
          strokeWidth="2"
        />
        <path
          d="M28 59 C33 66, 47 66, 52 59 C47 62, 33 62, 28 59 Z"
          fill="#fffef7"
        />
      </svg>

      <div className="flex w-full rotate-180 items-center justify-between px-0.5">
        <span
          className="font-comic leading-none tracking-wider"
          style={{
            color: secondary,
            fontSize: 'clamp(0.48rem, 0.85vw, 0.7rem)',
            textShadow: `1px 1px 0 ${primary}`,
          }}
        >
          JOKER
        </span>
        <span
          className="leading-none"
          style={{ color: primary, fontSize: 'clamp(0.48rem, 0.85vw, 0.68rem)' }}
        >
          ★
        </span>
      </div>
    </div>
  );
};

const StandardFaceArt: React.FC<{ suit: Suit; rank: Rank }> = ({ suit, rank }) => {
  const meta = SUIT_META[suit];
  const inkColor = meta.isRed ? '#c8102e' : '#111118';
  const accentColor = meta.isRed ? '#dc143c' : '#2b6cb0';
  const isCourt = rank === 'J' || rank === 'Q' || rank === 'K';

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[9px] border-2 border-[#07040d] bg-[#faf5e8] p-[4px] md:p-[5px]"
      style={{
        boxShadow: meta.isRed
          ? 'inset 0 0 10px rgba(220,20,60,0.18), 0 0 12px rgba(220,20,60,0.32)'
          : 'inset 0 0 10px rgba(0,191,255,0.14), 0 0 12px rgba(57,255,20,0.22)',
      }}
    >
      <div
        className="flex flex-col items-center self-start leading-[0.95] font-hud font-bold"
        style={{ color: inkColor }}
      >
        <span style={{ fontSize: 'clamp(0.66rem, 1.25vw, 0.98rem)' }}>{rank}</span>
        <span
          className="font-serif"
          style={{ fontSize: 'clamp(0.55rem, 1.05vw, 0.82rem)' }}
        >
          {meta.symbol}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center">
        {isCourt ? (
          <FaceCardEmblem
            rank={rank}
            symbol={meta.symbol}
            inkColor={inkColor}
            accentColor={accentColor}
          />
        ) : (
          <span
            className="font-serif leading-none select-none drop-shadow-[0_1px_0_rgba(0,0,0,0.12)]"
            style={{
              color: inkColor,
              fontSize:
                rank === 'A'
                  ? 'clamp(1.35rem, 2.7vw, 2.2rem)'
                  : 'clamp(1.1rem, 2.1vw, 1.75rem)',
            }}
          >
            {meta.symbol}
          </span>
        )}
      </div>

      <div
        className="flex rotate-180 flex-col items-center self-end leading-[0.95] font-hud font-bold"
        style={{ color: inkColor }}
      >
        <span style={{ fontSize: 'clamp(0.66rem, 1.25vw, 0.98rem)' }}>{rank}</span>
        <span
          className="font-serif"
          style={{ fontSize: 'clamp(0.55rem, 1.05vw, 0.82rem)' }}
        >
          {meta.symbol}
        </span>
      </div>
    </div>
  );
};

export const Card: React.FC<CardProps> = React.memo(
  ({
    card,
    index,
    totalCards,
    position,
    playAreaSize,
    isRevealed,
    isWrong,
    isJustMatched,
    isLocked,
    onSelect,
  }) => {
    const shouldReduceMotion = useReducedMotion();
    const canClick = !isRevealed && !isLocked;

    const ariaLabel = isRevealed
      ? `${card.label}, revealed, card ${index + 1} of ${totalCards}`
      : `Face-down card ${index + 1} of ${totalCards}`;

    // Bring revealed cards and wrong card to the front for clear visibility
    const baseZ = isWrong
      ? 120
      : isJustMatched
        ? 105
        : isRevealed
          ? 70 + (card.scatter.z % 25)
          : card.scatter.z;

    // Deal-in offset from center of play area to final scattered position
    const startDx = ((50 - position.x) / 100) * playAreaSize.width;
    const startDy = ((50 - position.y) / 100) * playAreaSize.height;

    return (
      <div
        className="scatter-card-slot pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
        style={{
          left: `${position.x}%`,
          top: `${position.y}%`,
          zIndex: baseZ,
        }}
      >
        <motion.div
          className="pointer-events-none h-full w-full will-change-transform"
          initial={
            shouldReduceMotion
              ? false
              : {
                  x: startDx,
                  y: startDy,
                  scale: 0.4,
                  opacity: 0,
                  rotate: 0,
                }
          }
          animate={{
            x: 0,
            y: 0,
            scale: card.scatter.scale,
            opacity: 1,
            rotate: card.scatter.rot,
          }}
          transition={{
            type: 'spring',
            stiffness: 220,
            damping: 22,
            delay: shouldReduceMotion ? 0 : index * 0.015,
          }}
        >
          <button
            type="button"
            onClick={() => {
              if (canClick) onSelect(card);
            }}
            disabled={!canClick}
            aria-label={ariaLabel}
            aria-pressed={isRevealed}
            className={`card-perspective pointer-events-auto group relative h-full w-full rounded-[9px] transition-transform duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07040d] ${
              canClick
                ? 'cursor-pointer hover:scale-[1.08] focus-visible:scale-[1.08]'
                : 'cursor-default'
            }`}
          >
            <div className={`h-full w-full ${isWrong ? 'animate-wrong-shake' : ''}`}>
              <div
                className={`card-inner rounded-[9px] ${isRevealed ? 'is-flipped' : ''} ${
                  canClick
                    ? 'group-hover:shadow-[0_0_20px_rgba(57,255,20,0.6),0_12px_22px_rgba(0,0,0,0.8)] group-focus-visible:shadow-[0_0_20px_rgba(57,255,20,0.6),0_12px_22px_rgba(0,0,0,0.8)]'
                    : ''
                } ${
                  isWrong
                    ? 'ring-2 ring-[#dc143c] shadow-[0_0_26px_rgba(220,20,60,0.95)]'
                    : ''
                } ${isJustMatched ? 'animate-correct-pulse ring-2 ring-[#39ff14]' : ''}`}
              >
                {/* Card Back (face-down) */}
                <div className="card-face">
                  <CardBackArt />
                </div>

                {/* Card Front (face-up) */}
                <div className="card-face card-face-front">
                  {card.kind === 'joker' ? (
                    <JokerFaceArt variant={card.jokerVariant ?? 'green-purple'} />
                  ) : (
                    <StandardFaceArt suit={card.suit!} rank={card.rank!} />
                  )}
                </div>
              </div>
            </div>
          </button>
        </motion.div>
      </div>
    );
  },
);

Card.displayName = 'Card';
