import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import App from './App';
import {
  createDeck,
  createShuffledDeck,
  formatElapsed,
  LANDSCAPE_SCATTER_CONFIG,
  PORTRAIT_SCATTER_CONFIG,
  SUIT_META,
  TARGET_RANKS,
} from './utils/deck';
import {
  isCircusMusicPlaying,
  isGameplayMusicPlaying,
  stopCircusMusic,
  stopGameplayMusic,
} from './utils/sound';

function getBoardContainer(): HTMLElement {
  return screen.getByRole('region', { name: /54-card scattered memory table/i });
}

function getGridCardButtons(): HTMLButtonElement[] {
  const board = getBoardContainer();
  return Array.from(board.querySelectorAll('button'));
}

function getCardOrderSnapshot(buttons: HTMLButtonElement[]): string[] {
  return buttons.map((btn) => {
    const front = btn.querySelector('.card-face-front');
    return (front?.textContent ?? '').replace(/\s+/g, ' ').trim();
  });
}

function getCardPositionSnapshot(buttons: HTMLButtonElement[]): string[] {
  return buttons.map((btn) => {
    const slot = btn.closest('.scatter-card-slot') as HTMLElement | null;
    return `${slot?.style.left ?? ''}|${slot?.style.top ?? ''}|${slot?.style.zIndex ?? ''}`;
  });
}

function findCardIndexByRankAndSuit(
  buttons: HTMLButtonElement[],
  rank: string,
  symbol: string,
): number {
  return buttons.findIndex((btn) => {
    const front = btn.querySelector('.card-face-front');
    const text = (front?.textContent ?? '').replace(/\s+/g, '');
    return text.startsWith(`${rank}${symbol}`);
  });
}

function findJokerIndices(buttons: HTMLButtonElement[]): number[] {
  const indices: number[] = [];
  buttons.forEach((btn, idx) => {
    const front = btn.querySelector('.card-face-front');
    const text = (front?.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (text.includes('JOKER')) {
      indices.push(idx);
    }
  });
  return indices;
}

describe("Joker's Wild Memory — Deck, Scatter Geometry & Timer Utilities", () => {
  it('creates a 54-card deck with 52 standard cards and 2 distinct Jokers', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(54);
    const ids = new Set(deck.map((c) => c.id));
    expect(ids.size).toBe(54);
    const jokers = deck.filter((c) => c.kind === 'joker');
    expect(jokers).toHaveLength(2);
    expect(jokers.map((j) => j.jokerVariant).sort()).toEqual([
      'green-purple',
      'red-blue',
    ]);
  });

  it('formats elapsed milliseconds as mm:ss.t', () => {
    expect(formatElapsed(0)).toBe('00:00.0');
    expect(formatElapsed(2340)).toBe('00:02.3');
    expect(formatElapsed(65490)).toBe('01:05.4');
  });

  it('generates valid jittered scatter layouts within safe bounds with minimal overlap', () => {
    const deck = createShuffledDeck();
    expect(deck).toHaveLength(54);
    expect(new Set(deck.map((c) => c.id)).size).toBe(54);

    // Z-indices must be a complete permutation of 1..54
    const zs = deck.map((c) => c.scatter.z).sort((a, b) => a - b);
    expect(zs[0]).toBe(1);
    expect(zs[53]).toBe(54);
    expect(new Set(zs).size).toBe(54);

    for (const card of deck) {
      const { landscape, portrait, rot, scale } = card.scatter;
      expect(rot).toBeGreaterThanOrEqual(-18);
      expect(rot).toBeLessThanOrEqual(18);
      expect(scale).toBeGreaterThanOrEqual(0.94);
      expect(scale).toBeLessThanOrEqual(1.04);

      expect(landscape.x).toBeGreaterThanOrEqual(LANDSCAPE_SCATTER_CONFIG.minX);
      expect(landscape.x).toBeLessThanOrEqual(LANDSCAPE_SCATTER_CONFIG.maxX);
      expect(landscape.y).toBeGreaterThanOrEqual(LANDSCAPE_SCATTER_CONFIG.minY);
      expect(landscape.y).toBeLessThanOrEqual(LANDSCAPE_SCATTER_CONFIG.maxY);

      expect(portrait.x).toBeGreaterThanOrEqual(PORTRAIT_SCATTER_CONFIG.minX);
      expect(portrait.x).toBeLessThanOrEqual(PORTRAIT_SCATTER_CONFIG.maxX);
      expect(portrait.y).toBeGreaterThanOrEqual(PORTRAIT_SCATTER_CONFIG.minY);
      expect(portrait.y).toBeLessThanOrEqual(PORTRAIT_SCATTER_CONFIG.maxY);
    }

    // Check relaxation: no two cards should overlap significantly (card width ~5.8% / height ~13.8% in landscape)
    let severeOverlaps = 0;
    for (let i = 0; i < deck.length; i++) {
      for (let j = i + 1; j < deck.length; j++) {
        const dx = Math.abs(deck[i].scatter.landscape.x - deck[j].scatter.landscape.x);
        const dy = Math.abs(deck[i].scatter.landscape.y - deck[j].scatter.landscape.y);
        // If both axes are closer than half a card, center or corner index could be hidden
        if (dx < 3.4 && dy < 7.5) {
          severeOverlaps++;
        }
      }
    }
    expect(severeOverlaps).toBe(0);
  });
});

describe("Joker's Wild Memory — Game Flow & Scatter Persistence", () => {
  let fakeNow = 1000;
  let rafCallbacks: FrameRequestCallback[] = [];

  beforeEach(() => {
    fakeNow = 1000;
    rafCallbacks = [];
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1440 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 900 });
    vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const advanceTime = (ms: number) => {
    fakeNow += ms;
    const pending = [...rafCallbacks];
    rafCallbacks = [];
    act(() => {
      pending.forEach((cb) => cb(fakeNow));
    });
  };

  it('(1) keeps identical deck & scatter positions after Retry, (2) never resets timer, and (3) fails on wrong first click', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Play with Hearts/i }));

    const buttonsBefore = getGridCardButtons();
    expect(buttonsBefore).toHaveLength(54);
    expect(buttonsBefore[0]).toHaveAttribute('aria-label', 'Face-down card 1 of 54');
    expect(buttonsBefore[16]).toHaveAttribute('aria-label', 'Face-down card 17 of 54');

    const orderBeforeRetry = getCardOrderSnapshot(buttonsBefore);
    const posBeforeRetry = getCardPositionSnapshot(buttonsBefore);

    const aceIdx = findCardIndexByRankAndSuit(buttonsBefore, 'A', SUIT_META.hearts.symbol);
    expect(aceIdx).toBeGreaterThanOrEqual(0);

    const wrongIdx = aceIdx === 0 ? 1 : 0;
    const anotherIdx = wrongIdx === 1 ? 2 : 1;

    advanceTime(2400);
    expect(screen.getByText('00:02.4')).toBeInTheDocument();

    // Wrong first click fails immediately
    fireEvent.click(buttonsBefore[wrongIdx]);

    expect(screen.getByText('HA HA HA!')).toBeInTheDocument();
    expect(buttonsBefore[wrongIdx]).toHaveAttribute('aria-pressed', 'true');
    const retryBtn = screen.getByRole('button', { name: /RETRY \(KEEP POSITIONS\)/i });
    expect(retryBtn).toBeInTheDocument();

    // Board is locked: clicking another card must be ignored
    fireEvent.click(buttonsBefore[anotherIdx]);
    expect(buttonsBefore[anotherIdx]).toHaveAttribute('aria-pressed', 'false');

    // Click Retry
    advanceTime(1100);
    fireEvent.click(retryBtn);

    expect(screen.getByText('Try again, my friend...')).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByText('2')).toBeInTheDocument();
    expect(screen.getByText('Ace of Hearts')).toBeInTheDocument();

    const buttonsAfterRetry = getGridCardButtons();
    buttonsAfterRetry.forEach((btn) => {
      expect(btn).toHaveAttribute('aria-pressed', 'false');
    });

    // Exact same deck order AND exact same scatter positions/z-index after Retry
    expect(getCardOrderSnapshot(buttonsAfterRetry)).toEqual(orderBeforeRetry);
    expect(getCardPositionSnapshot(buttonsAfterRetry)).toEqual(posBeforeRetry);

    // Timer continued without resetting
    advanceTime(500);
    expect(screen.getByText('00:04.0')).toBeInTheDocument();
  });

  it('(4) completes with first Joker and (5) Play Again reshuffles and generates a new scatter layout', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Play with Spades/i }));

    const buttons = getGridCardButtons();
    const initialOrder = getCardOrderSnapshot(buttons);
    const initialPos = getCardPositionSnapshot(buttons);

    for (let i = 0; i < TARGET_RANKS.length; i++) {
      const rank = TARGET_RANKS[i];
      const idx = findCardIndexByRankAndSuit(buttons, rank, SUIT_META.spades.symbol);
      expect(idx).toBeGreaterThanOrEqual(0);
      fireEvent.click(buttons[idx]);
      expect(screen.getByText(`${i + 1}/14`)).toBeInTheDocument();
    }

    const jokerIndices = findJokerIndices(buttons);
    expect(jokerIndices).toHaveLength(2);

    advanceTime(5200);
    fireEvent.click(buttons[jokerIndices[0]]);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('JOKER OUTSMARTED!')).toBeInTheDocument();
    expect(screen.getAllByText('00:05.2')).toHaveLength(2);

    // Play Again returns to suit selection and generates a fresh shuffle & scatter layout
    fireEvent.click(screen.getByRole('button', { name: /PLAY AGAIN/i }));
    fireEvent.click(screen.getByRole('button', { name: /Play with Diamonds/i }));

    const nextButtons = getGridCardButtons();
    expect(getCardOrderSnapshot(nextButtons)).not.toEqual(initialOrder);
    expect(getCardPositionSnapshot(nextButtons)).not.toEqual(initialPos);
  });

  it('(4b) completes the game with the second Joker and swaps to portrait layout on orientation resize', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Play with Clubs/i }));

    const buttons = getGridCardButtons();
    const landscapePos = getCardPositionSnapshot(buttons);
    const orderBeforeResize = getCardOrderSnapshot(buttons);

    // Resize to mobile portrait (390x844) -> swaps to stored portrait scatter without reshuffling
    act(() => {
      window.innerWidth = 390;
      window.innerHeight = 844;
      window.dispatchEvent(new Event('resize'));
    });

    const portraitButtons = getGridCardButtons();
    expect(getCardOrderSnapshot(portraitButtons)).toEqual(orderBeforeResize);
    expect(getCardPositionSnapshot(portraitButtons)).not.toEqual(landscapePos);

    for (const rank of TARGET_RANKS) {
      const idx = findCardIndexByRankAndSuit(portraitButtons, rank, SUIT_META.clubs.symbol);
      fireEvent.click(portraitButtons[idx]);
    }

    const jokerIndices = findJokerIndices(portraitButtons);
    fireEvent.click(portraitButtons[jokerIndices[1]]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe("Joker's Wild Memory — Card Back & Music Switching", () => {
  const originalAudioContext = window.AudioContext;

  afterEach(() => {
    stopCircusMusic();
    stopGameplayMusic(true);
    cleanup();
    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: originalAudioContext,
    });
    vi.restoreAllMocks();
  });

  it('plays eerie circus music on Suit Selection, switches to uploaded gameplay music in-game, and renders custom card-back image', () => {
    const createOsc = vi.fn(() => ({
      type: 'sine',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      detune: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      disconnect: vi.fn(),
    }));

    const createGain = vi.fn(() => ({
      gain: {
        value: 0.16,
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    }));

    const createFilter = vi.fn(() => ({
      type: 'lowpass',
      frequency: { setValueAtTime: vi.fn() },
      Q: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
    }));

    class MockAudioContext {
      state = 'running';
      currentTime = 0;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createOscillator = createOsc;
      createGain = createGain;
      createBiquadFilter = createFilter;
    }

    const mockPlay = vi
      .spyOn(window.HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined);
    const mockPause = vi
      .spyOn(window.HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});

    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: MockAudioContext,
    });

    render(<App />);

    // Selection screen -> eerie circus music active, gameplay track off
    expect(isCircusMusicPlaying()).toBe(true);
    expect(isGameplayMusicPlaying()).toBe(false);
    expect(createOsc).toHaveBeenCalled();

    // Mute & unmute on SuitSelect
    fireEvent.click(
      screen.getByRole('button', { name: /Mute circus music and sound effects/i }),
    );
    expect(isCircusMusicPlaying()).toBe(false);
    expect(screen.getByText('Muted')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Enable circus music and sound effects/i }),
    );
    expect(isCircusMusicPlaying()).toBe(true);

    // Start gameplay -> switches to uploaded gameplay track and stops eerie selection music
    fireEvent.click(screen.getByRole('button', { name: /Play with Hearts/i }));
    expect(isCircusMusicPlaying()).toBe(false);
    expect(isGameplayMusicPlaying()).toBe(true);
    expect(mockPlay).toHaveBeenCalled();

    // Card backs render the uploaded card-back image
    const buttons = getGridCardButtons();
    const cardBackImgEl = buttons[0].querySelector('.card-face img') as HTMLImageElement | null;
    expect(cardBackImgEl).not.toBeNull();
    expect(cardBackImgEl?.getAttribute('src')).toBeTruthy();

    // Mute from HUD stops gameplay music
    fireEvent.click(
      screen.getByRole('button', { name: /Mute circus music and sound effects/i }),
    );
    expect(isGameplayMusicPlaying()).toBe(false);
    expect(mockPause).toHaveBeenCalled();
  });

  it('requests browser fullscreen when starting a game and toggles via fullscreen buttons', () => {
    let fsElement: Element | null = null;
    const requestFs = vi.fn(() => {
      fsElement = document.documentElement;
      document.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    });
    const exitFs = vi.fn(() => {
      fsElement = null;
      document.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    });

    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => fsElement,
    });
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: requestFs,
    });
    Object.defineProperty(document, 'exitFullscreen', {
      configurable: true,
      value: exitFs,
    });

    render(<App />);

    // Selecting a suit triggers fullscreen
    fireEvent.click(screen.getByRole('button', { name: /Play with Spades/i }));
    expect(requestFs).toHaveBeenCalledTimes(1);

    // HUD button reflects active fullscreen and exits on click
    const exitBtn = screen.getByRole('button', { name: /Exit fullscreen/i });
    fireEvent.click(exitBtn);
    expect(exitFs).toHaveBeenCalledTimes(1);

    // Can re-enter fullscreen via HUD toggle
    const enterBtn = screen.getByRole('button', { name: /Enter fullscreen/i });
    fireEvent.click(enterBtn);
    expect(requestFs).toHaveBeenCalledTimes(2);
  });
});
