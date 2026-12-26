import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type {
  CardData,
  ComicToast,
  GamePhase,
  SmokePulse,
  Suit,
} from './types/game';
import {
  TOTAL_TARGETS,
  createShuffledDeck,
  isCorrectCardForTarget,
} from './utils/deck';
import {
  playErrorSting,
  playFlipSound,
  playWinJingle,
} from './utils/sound';
import { SmokeBackground } from './components/SmokeBackground';
import { SuitSelect } from './components/SuitSelect';
import { HUD } from './components/HUD';
import { Board } from './components/Board';
import { RetryButton } from './components/RetryButton';
import { WinScreen } from './components/WinScreen';
import { ComicToastBanner } from './components/ComicToastBanner';

export function App() {
  const [phase, setPhase] = useState<GamePhase>('select-suit');
  const [gameId, setGameId] = useState<number>(0);
  const [deck, setDeck] = useState<CardData[]>(() => createShuffledDeck());
  const [selectedSuit, setSelectedSuit] = useState<Suit | null>(null);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [targetIndex, setTargetIndex] = useState<number>(0);
  const [attempts, setAttempts] = useState<number>(1);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const [wrongCardId, setWrongCardId] = useState<string | null>(null);
  const [justMatchedId, setJustMatchedId] = useState<string | null>(null);
  const [smokePulse, setSmokePulse] = useState<SmokePulse>('idle');
  const [toast, setToast] = useState<ComicToast | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  const startTimestampRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const matchTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, tone: ComicToast['tone'], durationMs = 2200) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now() + Math.random(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, durationMs);
    },
    [],
  );

  // Live continuous timer across playing + failed phases; stops only on win or new game
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'failed') {
      return;
    }
    if (startTimestampRef.current === null) {
      return;
    }

    let rafId = 0;
    const tick = () => {
      if (startTimestampRef.current !== null) {
        setElapsedMs(performance.now() - startTimestampRef.current);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (matchTimerRef.current !== null) window.clearTimeout(matchTimerRef.current);
    };
  }, []);

  const handleSelectSuit = useCallback((suit: Suit) => {
    setGameId((id) => id + 1);
    setDeck(createShuffledDeck());
    setSelectedSuit(suit);
    setRevealedIds(new Set());
    setTargetIndex(0);
    setAttempts(1);
    setWrongCardId(null);
    setJustMatchedId(null);
    setSmokePulse('idle');
    setToast(null);
    startTimestampRef.current = performance.now();
    setElapsedMs(0);
    setPhase('playing');
  }, []);

  const handleCardClick = useCallback(
    (card: CardData) => {
      if (phase !== 'playing' || !selectedSuit) return;
      if (revealedIds.has(card.id)) return;

      const isMatch = isCorrectCardForTarget(card, selectedSuit, targetIndex);

      if (isMatch) {
        const nextRevealed = new Set(revealedIds);
        nextRevealed.add(card.id);
        setRevealedIds(nextRevealed);
        playFlipSound(soundEnabled, targetIndex);

        if (matchTimerRef.current !== null) {
          window.clearTimeout(matchTimerRef.current);
        }
        setJustMatchedId(card.id);
        matchTimerRef.current = window.setTimeout(() => {
          setJustMatchedId(null);
        }, 750);

        const nextTargetIndex = targetIndex + 1;
        setTargetIndex(nextTargetIndex);

        if (nextTargetIndex >= TOTAL_TARGETS) {
          if (startTimestampRef.current !== null) {
            setElapsedMs(performance.now() - startTimestampRef.current);
          }
          setPhase('won');
          setSmokePulse('win');
          showToast('Not bad, kid!', 'win', 3200);
          playWinJingle(soundEnabled);
        }
      } else {
        // Reveal wrong card briefly so player can memorize its position, and lock board
        const nextRevealed = new Set(revealedIds);
        nextRevealed.add(card.id);
        setRevealedIds(nextRevealed);
        setWrongCardId(card.id);
        setPhase('failed');

        if (pulseTimerRef.current !== null) {
          window.clearTimeout(pulseTimerRef.current);
        }
        setSmokePulse('error');
        pulseTimerRef.current = window.setTimeout(() => {
          setSmokePulse('idle');
        }, 850);

        showToast('HA HA HA!', 'error', 2400);
        playErrorSting(soundEnabled);
      }
    },
    [phase, selectedSuit, revealedIds, targetIndex, soundEnabled, showToast],
  );

  const handleRetry = useCallback(() => {
    if (phase !== 'failed') return;
    // CRUCIAL: Keep exact deck order & timer; only flip cards face-down, reset target to Ace, increment attempts
    setRevealedIds(new Set());
    setWrongCardId(null);
    setJustMatchedId(null);
    setTargetIndex(0);
    setAttempts((prev) => prev + 1);
    setPhase('playing');
    showToast('Try again, my friend...', 'retry', 2000);
  }, [phase, showToast]);

  const handlePlayAgain = useCallback(() => {
    startTimestampRef.current = null;
    setDeck(createShuffledDeck());
    setSelectedSuit(null);
    setRevealedIds(new Set());
    setTargetIndex(0);
    setAttempts(1);
    setElapsedMs(0);
    setWrongCardId(null);
    setJustMatchedId(null);
    setSmokePulse('idle');
    setToast(null);
    setPhase('select-suit');
  }, []);

  const wrongCardLabel =
    wrongCardId !== null
      ? deck.find((c) => c.id === wrongCardId)?.label ?? null
      : null;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative flex w-full flex-col overflow-x-hidden ${
          phase === 'select-suit'
            ? 'min-h-dvh md:h-dvh md:overflow-hidden'
            : 'h-dvh overflow-hidden'
        }`}
      >
        <SmokeBackground pulse={smokePulse} />
        <ComicToastBanner toast={toast} />

        {phase === 'select-suit' && (
          <SuitSelect
            onSelectSuit={handleSelectSuit}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
          />
        )}

        {phase !== 'select-suit' && selectedSuit && (
          <>
            <HUD
              selectedSuit={selectedSuit}
              targetIndex={targetIndex}
              attempts={attempts}
              elapsedMs={elapsedMs}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              onNewGame={handlePlayAgain}
            />

            <Board
              key={gameId}
              deck={deck}
              revealedIds={revealedIds}
              wrongCardId={wrongCardId}
              justMatchedId={justMatchedId}
              isLocked={phase !== 'playing'}
              onCardClick={handleCardClick}
            />

            <RetryButton
              visible={phase === 'failed'}
              wrongCardLabel={wrongCardLabel}
              onRetry={handleRetry}
            />

            {phase === 'won' && (
              <WinScreen
                selectedSuit={selectedSuit}
                elapsedMs={elapsedMs}
                attempts={attempts}
                onPlayAgain={handlePlayAgain}
              />
            )}
          </>
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
