import React from 'react';
import type { Suit } from '../types/game';
import {
  SUIT_META,
  TOTAL_TARGETS,
  formatElapsed,
  getTargetDisplay,
} from '../utils/deck';

interface HUDProps {
  selectedSuit: Suit;
  targetIndex: number;
  mistakes: number;
  elapsedMs: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  adminMode: boolean;
  isAutoCompleting: boolean;
  onAutoComplete: () => void;
  onNewGame: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  selectedSuit,
  targetIndex,
  mistakes,
  elapsedMs,
  soundEnabled,
  onToggleSound,
  isFullscreen,
  onToggleFullscreen,
  adminMode,
  isAutoCompleting,
  onAutoComplete,
  onNewGame,
}) => {
  const suitMeta = SUIT_META[selectedSuit];
  const progressCount = Math.min(targetIndex, TOTAL_TARGETS);
  const nextTarget = getTargetDisplay(selectedSuit, targetIndex);

  return (
    <header
      aria-label="Game status"
      className="relative z-[155] w-full border-b-2 border-[#39ff14]/35 bg-[#0c0617]/88 px-3 py-2 backdrop-blur-md md:px-5"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2 md:flex-nowrap md:gap-4">
        {/* Brand + Target Suit + Admin badge */}
        <div className="flex items-center gap-2">
          <span className="font-comic hidden text-xl tracking-wider text-[#39ff14] drop-shadow-[2px_2px_0_#07040d] lg:inline">
            JOKER&apos;S WILD
          </span>
          <div
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm font-semibold ${suitMeta.badgeBg}`}
          >
            <span className="font-serif text-base leading-none" aria-hidden="true">
              {suitMeta.symbol}
            </span>
            <span>{suitMeta.name}</span>
          </div>
          {adminMode && (
            <span className="rounded-md border-2 border-[#07040d] bg-[#39ff14] px-2 py-0.5 font-comic text-xs tracking-wider text-[#07040d] shadow-[2px_2px_0_#07040d]">
              ADMIN
            </span>
          )}
        </div>

        {/* Next Card Needed + 14-pip progress */}
        <div className="order-last flex w-full flex-col items-center gap-1 md:order-none md:w-auto md:flex-1">
          <div className="flex items-center gap-2 text-sm md:text-base">
            <span className="text-xs tracking-wider text-zinc-400 uppercase">
              Next Needed:
            </span>
            <span
              className={`rounded-md border border-[#07040d] px-2 py-0.5 font-comic text-base tracking-wide shadow-[2px_2px_0_#07040d] md:text-lg ${
                nextTarget.isJoker
                  ? 'bg-[#39ff14] text-[#07040d]'
                  : 'bg-[#5b2a86] text-white'
              }`}
            >
              {!nextTarget.isJoker && (
                <span className="mr-1 font-serif" aria-hidden="true">
                  {nextTarget.symbol}
                </span>
              )}
              {nextTarget.text}
            </span>
            <span className="font-hud text-sm font-semibold text-[#39ff14]">
              {progressCount}/{TOTAL_TARGETS}
            </span>
          </div>

          {/* 14 pips progress row */}
          <div
            className="flex items-center gap-1"
            role="progressbar"
            aria-valuenow={progressCount}
            aria-valuemin={0}
            aria-valuemax={TOTAL_TARGETS}
            aria-label={`Sequence progress: ${progressCount} of ${TOTAL_TARGETS} cards`}
          >
            {Array.from({ length: TOTAL_TARGETS }).map((_, idx) => {
              const filled = idx < progressCount;
              const isCurrent = idx === progressCount;
              const isJokerPip = idx === TOTAL_TARGETS - 1;
              return (
                <span
                  key={idx}
                  title={isJokerPip ? 'Joker' : `Step ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    isJokerPip ? 'w-3.5' : 'w-2 md:w-2.5'
                  } ${
                    filled
                      ? 'bg-[#39ff14] shadow-[0_0_6px_rgba(57,255,20,0.85)]'
                      : isCurrent
                        ? 'bg-[#f5d76e] ring-1 ring-[#f5d76e]/70'
                        : 'bg-white/15'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Mistakes + Live Timer + Controls */}
        <div className="flex items-center gap-2 md:gap-2.5">
          {adminMode && (
            <button
              type="button"
              onClick={onAutoComplete}
              disabled={isAutoCompleting}
              className="joker-btn rounded-full bg-[#39ff14] px-3 py-1 font-comic text-xs tracking-wider text-[#07040d] hover:bg-[#7CFC00] disabled:opacity-60 sm:text-sm"
            >
              {isAutoCompleting ? 'DEALING...' : 'AUTO-COMPLETE'}
            </button>
          )}

          <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-black/45 px-2.5 py-1">
            <div className="flex flex-col items-center leading-tight">
              <span className="text-[10px] tracking-wider text-zinc-400 uppercase">
                Mistakes
              </span>
              <span className="font-hud text-sm font-bold text-[#ff8fa3] md:text-base">
                {mistakes}
              </span>
            </div>
            <div className="h-5 w-px bg-white/15" />
            <div className="flex flex-col items-center leading-tight">
              <span className="text-[10px] tracking-wider text-zinc-400 uppercase">
                Time
              </span>
              <span
                className="font-hud min-w-[62px] text-center text-sm font-bold tabular-nums text-[#00bfff] md:text-base"
                aria-live="off"
              >
                {formatElapsed(elapsedMs)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={
              soundEnabled
                ? 'Mute circus music and sound effects'
                : 'Enable circus music and sound effects'
            }
            title={soundEnabled ? 'Mute audio' : 'Enable audio'}
            className="joker-btn rounded-lg bg-[#1e0f33] px-2.5 py-1.5 text-xs font-bold text-[#39ff14]"
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="joker-btn rounded-lg bg-[#1e0f33] px-2.5 py-1.5 text-xs font-bold text-[#00bfff]"
          >
            {isFullscreen ? '🗗' : '⛶'}
          </button>

          <button
            type="button"
            onClick={onNewGame}
            className="joker-btn rounded-lg bg-[#5b2a86] px-2.5 py-1.5 font-comic text-sm tracking-wider text-white hover:text-[#39ff14]"
          >
            NEW
          </button>
        </div>
      </div>
    </header>
  );
};
