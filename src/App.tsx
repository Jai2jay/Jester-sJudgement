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
  TARGET_RANKS,
  TOTAL_TARGETS,
  createShuffledDeck,
  isCorrectCardForTarget,
} from './utils/deck';
import {
  playErrorSting,
  playFlipSound,
  playWinJingle,
  startCircusMusic,
  startGameplayMusic,
  stopCircusMusic,
  stopGameplayMusic,
} from './utils/sound';
import { useCheatCode } from './hooks/useCheatCode';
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
  const [mistakes, setMistakes] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const [wrongCardId, setWrongCardId] = useState<string | null>(null);
  const [justMatchedId, setJustMatchedId] = useState<string | null>(null);
  const [adminWrongNudgeId, setAdminWrongNudgeId] = useState<string | null>(null);
  const [adminMode, setAdminMode] = useState<boolean>(false);
  const [adminUsed, setAdminUsed] = useState<boolean>(false);
  const [isAutoCompleting, setIsAutoCompleting] = useState<boolean>(false);

  const [smokePulse, setSmokePulse] = useState<SmokePulse>('idle');
  const [toast, setToast] = useState<ComicToast | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  const startTimestampRef = useRef<number | null>(null);
  const userExitedFullscreenRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const matchTimerRef = useRef<number | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);
  const autoCompleteTimersRef = useRef<number[]>([]);

  const clearAutoCompleteTimers = useCallback(() => {
    autoCompleteTimersRef.current.forEach((id) => window.clearTimeout(id));
    autoCompleteTimersRef.current = [];
  }, []);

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

  const triggerSmokePulse = useCallback((pulse: SmokePulse, durationMs = 850) => {
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    setSmokePulse(pulse);
    if (pulse !== 'win') {
      pulseTimerRef.current = window.setTimeout(() => {
        setSmokePulse('idle');
      }, durationMs);
    }
  }, []);

  const triggerWin = useCallback(() => {
    if (startTimestampRef.current !== null) {
      setElapsedMs(performance.now() - startTimestampRef.current);
    }
    setPhase('won');
    setIsAutoCompleting(false);
    triggerSmokePulse('win');
    showToast('Not bad, kid!', 'win', 3200);
    playWinJingle(soundEnabled);
  }, [soundEnabled, showToast, triggerSmokePulse]);

  // Secret admin toggle sequence
  const handleToggleAdmin = useCallback(() => {
    setAdminMode((prev) => {
      const next = !prev;
      if (next) {
        setAdminUsed(true);
        triggerSmokePulse('admin', 900);
        showToast('ADMIN MODE: THE JOKER SEES ALL!', 'admin', 2400);
      } else {
        showToast('Back to the game, kid.', 'retry', 1800);
      }
      return next;
    });
  }, [showToast, triggerSmokePulse]);

  useCheatCode(
    'hallaja',
    phase === 'playing' && !isAutoCompleting,
    handleToggleAdmin,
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

  // Cleanup timeouts and audio on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (matchTimerRef.current !== null) window.clearTimeout(matchTimerRef.current);
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
      clearAutoCompleteTimers();
      stopCircusMusic();
      stopGameplayMusic(true);
    };
  }, [clearAutoCompleteTimers]);

  // Suit selection page -> eerie circus music; Gameplay phases -> uploaded gameplay track.
  // Unlock playback on first user interaction if browser blocks pre-gesture autoplay.
  useEffect(() => {
    if (!soundEnabled) {
      stopCircusMusic();
      stopGameplayMusic(false);
      return;
    }

    const syncTrack = () => {
      if (phase === 'select-suit') {
        stopGameplayMusic(true);
        startCircusMusic();
      } else {
        stopCircusMusic();
        startGameplayMusic();
      }
    };

    syncTrack();

    window.addEventListener('pointerdown', syncTrack, { passive: true });
    window.addEventListener('keydown', syncTrack, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', syncTrack);
      window.removeEventListener('keydown', syncTrack);
    };
  }, [soundEnabled, phase]);

  // Sync fullscreen state with browser fullscreenchange (e.g. Esc key)
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const enterFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) return;
    const root = document.documentElement;
    if (typeof root.requestFullscreen === 'function') {
      try {
        const res = root.requestFullscreen();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore if blocked by browser policy
      }
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      userExitedFullscreenRef.current = true;
      if (typeof document.exitFullscreen === 'function') {
        try {
          const res = document.exitFullscreen();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        } catch {
          // Ignore
        }
      }
    } else {
      userExitedFullscreenRef.current = false;
      enterFullscreen();
    }
  }, [enterFullscreen]);

  const handleSelectSuit = useCallback(
    (suit: Suit) => {
      if (!userExitedFullscreenRef.current) {
        enterFullscreen();
      }
      clearAutoCompleteTimers();
      setGameId((id) => id + 1);
      setDeck(createShuffledDeck());
      setSelectedSuit(suit);
      setRevealedIds(new Set());
      setTargetIndex(0);
      setMistakes(0);
      setWrongCardId(null);
      setJustMatchedId(null);
      setAdminWrongNudgeId(null);
      setAdminMode(false);
      setAdminUsed(false);
      setIsAutoCompleting(false);
      setSmokePulse('idle');
      setToast(null);
      startTimestampRef.current = performance.now();
      setElapsedMs(0);
      setPhase('playing');
    },
    [enterFullscreen, clearAutoCompleteTimers],
  );

  const handleCardClick = useCallback(
    (card: CardData) => {
      if (phase !== 'playing' || isAutoCompleting || !selectedSuit) return;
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
          triggerWin();
        }
      } else if (adminMode) {
        // Admin clicks never fail: ignore with a subtle shake, no mistake, no reveal
        if (nudgeTimerRef.current !== null) {
          window.clearTimeout(nudgeTimerRef.current);
        }
        setAdminWrongNudgeId(card.id);
        nudgeTimerRef.current = window.setTimeout(() => {
          setAdminWrongNudgeId(null);
        }, 360);
      } else {
        // Partial-reset mistake: reveal wrong card, increment mistakes, show Retry pill
        const nextRevealed = new Set(revealedIds);
        nextRevealed.add(card.id);
        setRevealedIds(nextRevealed);
        setWrongCardId(card.id);
        setMistakes((prev) => prev + 1);
        setPhase('failed');

        triggerSmokePulse('error', 850);
        showToast('HA HA HA!', 'error', 2400);
        playErrorSting(soundEnabled);
      }
    },
    [
      phase,
      isAutoCompleting,
      selectedSuit,
      revealedIds,
      targetIndex,
      adminMode,
      soundEnabled,
      showToast,
      triggerSmokePulse,
      triggerWin,
    ],
  );

  const handleRetry = useCallback(() => {
    if (phase !== 'failed') return;
    // Partial reset: flip ONLY the wrong card back face-down; keep all correct cards and targetIndex
    setRevealedIds((prev) => {
      if (!wrongCardId) return prev;
      const next = new Set(prev);
      next.delete(wrongCardId);
      return next;
    });
    setWrongCardId(null);
    setPhase('playing');
    showToast('Try again, my friend...', 'retry', 2000);
  }, [phase, wrongCardId, showToast]);

  const handleAutoComplete = useCallback(() => {
    if (!adminMode || phase !== 'playing' || isAutoCompleting || !selectedSuit) {
      return;
    }

    const remainingCards: CardData[] = [];
    for (let step = targetIndex; step < TOTAL_TARGETS; step++) {
      const match =
        step < TARGET_RANKS.length
          ? deck.find(
              (c) =>
                c.kind === 'standard' &&
                c.suit === selectedSuit &&
                c.rank === TARGET_RANKS[step],
            )
          : deck.find((c) => c.kind === 'joker');
      if (match && !revealedIds.has(match.id)) {
        remainingCards.push(match);
      }
    }

    if (remainingCards.length === 0) {
      triggerWin();
      return;
    }

    setIsAutoCompleting(true);
    clearAutoCompleteTimers();

    remainingCards.forEach((card, i) => {
      const stepBefore = targetIndex + i;
      const timerId = window.setTimeout(() => {
        setRevealedIds((prev) => {
          const next = new Set(prev);
          next.add(card.id);
          return next;
        });
        setJustMatchedId(card.id);
        playFlipSound(soundEnabled, stepBefore);
        const nextTarget = stepBefore + 1;
        setTargetIndex(nextTarget);

        if (i === remainingCards.length - 1) {
          triggerWin();
        }
      }, i * 250);
      autoCompleteTimersRef.current.push(timerId);
    });
  }, [
    adminMode,
    phase,
    isAutoCompleting,
    selectedSuit,
    targetIndex,
    deck,
    revealedIds,
    soundEnabled,
    clearAutoCompleteTimers,
    triggerWin,
  ]);

  const handlePlayAgain = useCallback(() => {
    clearAutoCompleteTimers();
    startTimestampRef.current = null;
    setDeck(createShuffledDeck());
    setSelectedSuit(null);
    setRevealedIds(new Set());
    setTargetIndex(0);
    setMistakes(0);
    setElapsedMs(0);
    setWrongCardId(null);
    setJustMatchedId(null);
    setAdminWrongNudgeId(null);
    setAdminMode(false);
    setAdminUsed(false);
    setIsAutoCompleting(false);
    setSmokePulse('idle');
    setToast(null);
    setPhase('select-suit');
  }, [clearAutoCompleteTimers]);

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
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
        )}

        {phase !== 'select-suit' && selectedSuit && (
          <>
            <HUD
              selectedSuit={selectedSuit}
              targetIndex={targetIndex}
              mistakes={mistakes}
              elapsedMs={elapsedMs}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              adminMode={adminMode}
              isAutoCompleting={isAutoCompleting}
              onAutoComplete={handleAutoComplete}
              onNewGame={handlePlayAgain}
            />

            <Board
              key={gameId}
              deck={deck}
              selectedSuit={selectedSuit}
              targetIndex={targetIndex}
              revealedIds={revealedIds}
              wrongCardId={wrongCardId}
              justMatchedId={justMatchedId}
              adminWrongNudgeId={adminWrongNudgeId}
              adminMode={adminMode}
              isLocked={phase !== 'playing' || isAutoCompleting}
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
                mistakes={mistakes}
                adminUsed={adminUsed}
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
