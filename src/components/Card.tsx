import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { CardData, JokerVariant, Rank, ScatterPoint, Suit } from '../types/game';
import { SUIT_META } from '../utils/deck';
import cardBackImg from '../assets/card-back.jpg';
import jokerBatmanImg from '../assets/joker-batman.jpg';
import jokerHarleyImg from '../assets/joker-harley.jpg';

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
  adminMode: boolean;
  isAdminTarget: boolean;
  isAdminWrongNudge: boolean;
  onSelect: (card: CardData) => void;
}

const CardBackArt: React.FC = () => (
  <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[9px] border-2 border-[#d4af37] bg-black shadow-[inset_0_0_10px_rgba(0,0,0,0.65),0_4px_10px_rgba(0,0,0,0.55)]">
    <img
      src={cardBackImg}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="pointer-events-none h-full w-full scale-115 object-contain select-none"
    />

    {/* Inner gold hairline frame */}
    <div className="pointer-events-none absolute inset-[3px] rounded-[6px] border border-[#f5d76e]/55" />

    {/* Subtle diagonal glossy sheen */}
    <div
      className="pointer-events-none absolute inset-0 opacity-20"
      style={{
        background:
          'linear-gradient(125deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.06) 32%, transparent 55%)',
      }}
    />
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
  const isBatmanJoker = variant === 'green-purple';
  const imgSrc = isBatmanJoker ? jokerBatmanImg : jokerHarleyImg;
  const imgAlt = isBatmanJoker ? 'Batman and Joker card' : 'Harley Quinn Joker card';

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[9px] border-2 border-[#07040d] bg-white"
      style={{
        boxShadow: isBatmanJoker
          ? 'inset 0 0 8px rgba(57,255,20,0.3), 0 0 14px rgba(168,85,247,0.55)'
          : 'inset 0 0 8px rgba(220,20,60,0.28), 0 0 14px rgba(30,144,255,0.55)',
      }}
    >
      <img
        src={imgSrc}
        alt={imgAlt}
        draggable={false}
        className="pointer-events-none h-full w-full object-contain select-none"
      />
      <span
        className={`pointer-events-none absolute top-1 rounded border border-[#07040d] px-1 py-[1px] font-comic leading-none tracking-wider shadow-[1px_1px_0_#07040d] ${
          isBatmanJoker
            ? 'right-1 bg-[#5b2a86]/90 text-[#39ff14]'
            : 'left-1 bg-[#dc143c]/90 text-white'
        }`}
        style={{ fontSize: 'clamp(0.42rem, 0.72vw, 0.62rem)' }}
      >
        JOKER ★
      </span>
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
    adminMode,
    isAdminTarget,
    isAdminWrongNudge,
    onSelect,
  }) => {
    const shouldReduceMotion = useReducedMotion();
    const canClick = !isRevealed && !isLocked;

    const ariaLabel = isRevealed
      ? `${card.label}, revealed, card ${index + 1} of ${totalCards}`
      : `Face-down card ${index + 1} of ${totalCards}`;

    // Bring revealed cards, wrong card, and admin target to the front for clear visibility
    const baseZ = isWrong
      ? 120
      : isJustMatched
        ? 105
        : adminMode && !isRevealed && isAdminTarget
          ? 96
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
            <div
              className={`h-full w-full ${isWrong ? 'animate-wrong-shake' : ''} ${
                isAdminWrongNudge ? 'animate-subtle-shake' : ''
              }`}
            >
              <div
                className={`card-inner rounded-[9px] ${isRevealed ? 'is-flipped' : ''} ${
                  canClick
                    ? 'group-hover:shadow-[0_0_20px_rgba(57,255,20,0.6),0_12px_22px_rgba(0,0,0,0.8)] group-focus-visible:shadow-[0_0_20px_rgba(57,255,20,0.6),0_12px_22px_rgba(0,0,0,0.8)]'
                    : ''
                } ${
                  isWrong
                    ? 'ring-2 ring-[#dc143c] shadow-[0_0_26px_rgba(220,20,60,0.95)]'
                    : ''
                } ${isJustMatched ? 'animate-correct-pulse ring-2 ring-[#39ff14]' : ''} ${
                  adminMode && !isRevealed && isAdminTarget
                    ? 'animate-admin-target ring-2 ring-[#f5d76e]'
                    : ''
                }`}
              >
                {/* Card Back (face-down) + optional Admin X-ray ghost */}
                <div className="card-face">
                  <CardBackArt />
                  {adminMode && !isRevealed && (
                    <div
                      aria-hidden="true"
                      className={`card-xray-overlay pointer-events-none absolute inset-0 overflow-hidden rounded-[9px] opacity-55 saturate-75 ${
                        shouldReduceMotion ? '' : 'blur-[0.4px]'
                      }`}
                    >
                      {card.kind === 'joker' ? (
                        <JokerFaceArt variant={card.jokerVariant ?? 'green-purple'} />
                      ) : (
                        <StandardFaceArt suit={card.suit!} rank={card.rank!} />
                      )}
                    </div>
                  )}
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
