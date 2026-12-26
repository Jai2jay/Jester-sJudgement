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

function getCardCoordinateSnapshot(buttons: HTMLButtonElement[]): string[] {
  return buttons.map((btn) => {
    const slot = btn.closest('.scatter-card-slot') as HTMLElement | null;
    return `${slot?.style.left ?? ''}|${slot?.style.top ?? ''}`;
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

function typeWord(word: string, target: Window | Document | Node | Element = window): void {
  for (const ch of word) {
    fireEvent.keyDown(target, { key: ch });
  }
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

    let severeOverlaps = 0;
    for (let i = 0; i < deck.length; i++) {
      for (let j = i + 1; j < deck.length; j++) {
        const dx = Math.abs(deck[i].scatter.landscape.x - deck[j].scatter.landscape.x);
        const dy = Math.abs(deck[i].scatter.landscape.y - deck[j].scatter.landscape.y);
        if (dx < 3.4 && dy < 7.5) {
          severeOverlaps++;
        }
      }
    }
    expect(severeOverlaps).toBe(0);
  });
});

describe("Joker's Wild Memory — Partial Reset, Mistakes & Scatter Persistence", () => {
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
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => { });
    vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => { });
  });

  afterEach(() => {
    stopCircusMusic();
    stopGameplayMusic(true);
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

  it('keeps Ace, 2, 3 face-up after a wrong pick + Retry, preserves target at 4, increments Mistakes from 0, and keeps timer/positions fixed', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Play with Hearts/i }));

    const buttons = getGridCardButtons();
    expect(buttons).toHaveLength(54);
    expect(within(screen.getByRole('banner')).getByText('0')).toBeInTheDocument();

    const orderBeforeRetry = getCardOrderSnapshot(buttons);
    const coordsBeforeRetry = getCardCoordinateSnapshot(buttons);

    const aceIdx = findCardIndexByRankAndSuit(buttons, 'A', SUIT_META.hearts.symbol);
    const twoIdx = findCardIndexByRankAndSuit(buttons, '2', SUIT_META.hearts.symbol);
    const threeIdx = findCardIndexByRankAndSuit(buttons, '3', SUIT_META.hearts.symbol);
    const fourIdx = findCardIndexByRankAndSuit(buttons, '4', SUIT_META.hearts.symbol);
    const wrongIdx = findCardIndexByRankAndSuit(buttons, '5', SUIT_META.hearts.symbol);

    // Pick Ace, 2, 3 correctly
    fireEvent.click(buttons[aceIdx]);
    fireEvent.click(buttons[twoIdx]);
    fireEvent.click(buttons[threeIdx]);
    expect(screen.getByText('3/14')).toBeInTheDocument();
    expect(screen.getByText('4 of Hearts')).toBeInTheDocument();

    advanceTime(2400);
    expect(screen.getByText('00:02.4')).toBeInTheDocument();

    // Pick wrong card (5 of Hearts when 4 is needed)
    fireEvent.click(buttons[wrongIdx]);

    expect(screen.getByText('HA HA HA!')).toBeInTheDocument();
    expect(buttons[wrongIdx]).toHaveAttribute('aria-pressed', 'true');
    expect(within(screen.getByRole('banner')).getByText('1')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /^RETRY$/i });
    expect(retryBtn).toBeInTheDocument();

    // Board is locked while Retry is showing
    fireEvent.click(buttons[fourIdx]);
    expect(buttons[fourIdx]).toHaveAttribute('aria-pressed', 'false');

    // Click Retry -> ONLY the wrong card flips back; Ace, 2, 3 stay face-up; target stays 4 of Hearts
    advanceTime(1100);
    fireEvent.click(retryBtn);

    expect(screen.getByText('Try again, my friend...')).toBeInTheDocument();
    expect(buttons[aceIdx]).toHaveAttribute('aria-pressed', 'true');
    expect(buttons[twoIdx]).toHaveAttribute('aria-pressed', 'true');
    expect(buttons[threeIdx]).toHaveAttribute('aria-pressed', 'true');
    expect(buttons[wrongIdx]).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('3/14')).toBeInTheDocument();
    expect(screen.getByText('4 of Hearts')).toBeInTheDocument();

    // Deck order and scatter positions unchanged
    expect(getCardOrderSnapshot(buttons)).toEqual(orderBeforeRetry);
    expect(getCardCoordinateSnapshot(buttons)).toEqual(coordsBeforeRetry);

    // Timer continued without resetting
    advanceTime(500);
    expect(screen.getByText('00:04.0')).toBeInTheDocument();

    // Now pick 4 and then 5 (the previously wrong card) -> works normally
    fireEvent.click(buttons[fourIdx]);
    expect(screen.getByText('4/14')).toBeInTheDocument();
    fireEvent.click(buttons[wrongIdx]);
    expect(screen.getByText('5/14')).toBeInTheDocument();
    expect(buttons[wrongIdx]).toHaveAttribute('aria-pressed', 'true');
  });

  it('completes with first Joker, shows Total Mistakes, and Play Again reshuffles and regenerates scatter', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Play with Spades/i }));

    const buttons = getGridCardButtons();
    const initialOrder = getCardOrderSnapshot(buttons);
    const initialPos = getCardPositionSnapshot(buttons);

    for (let i = 0; i < TARGET_RANKS.length; i++) {
      const rank = TARGET_RANKS[i];
      const idx = findCardIndexByRankAndSuit(buttons, rank, SUIT_META.spades.symbol);
      fireEvent.click(buttons[idx]);
      expect(screen.getByText(`${i + 1}/14`)).toBeInTheDocument();
    }

    const jokerIndices = findJokerIndices(buttons);
    expect(jokerIndices).toHaveLength(2);

    advanceTime(5200);
    fireEvent.click(buttons[jokerIndices[0]]);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector('img[src*="win-gotham-bg"]')).not.toBeNull();
    expect(dialog.querySelectorAll('.burning-confetti-card').length).toBeGreaterThan(0);
    expect(screen.getByText('JOKER OUTSMARTED!')).toBeInTheDocument();
    expect(screen.getByText(/SELECTED FOR THE NEXT ROUND/i)).toBeInTheDocument();
    expect(screen.getByAltText('Joker Smile comic abstract')).toBeInTheDocument();
    expect(screen.getByText('Total Mistakes')).toBeInTheDocument();
    expect(screen.queryByText('ADMIN RUN')).not.toBeInTheDocument();
    expect(screen.getAllByText('00:05.2')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: /PLAY AGAIN/i }));
    fireEvent.click(screen.getByRole('button', { name: /Play with Diamonds/i }));

    const nextButtons = getGridCardButtons();
    expect(getCardOrderSnapshot(nextButtons)).not.toEqual(initialOrder);
    expect(getCardPositionSnapshot(nextButtons)).not.toEqual(initialPos);
  });

  it('completes with the second Joker and swaps to portrait layout on orientation resize', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Play with Clubs/i }));

    const buttons = getGridCardButtons();
    const landscapePos = getCardPositionSnapshot(buttons);
    const orderBeforeResize = getCardOrderSnapshot(buttons);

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

describe("Joker's Wild Memory — Secret Admin Mode & Auto-Complete", () => {
  beforeEach(() => {
    vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => { });
  });

  afterEach(() => {
    vi.useRealTimers();
    stopCircusMusic();
    stopGameplayMusic(true);
    cleanup();
    vi.restoreAllMocks();
  });

  it('does nothing on suit selection, toggles x-ray vision on "hallaja", ignores wrong clicks, auto-completes, and resets on Play Again', () => {
    vi.useFakeTimers();
    render(<App />);

    // Typing on suit selection screen does nothing
    typeWord('hallaja');
    expect(screen.queryByText(/ADMIN MODE/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Play with Hearts/i }));

    // Typing inside an input is ignored
    const tempInput = document.createElement('input');
    document.body.appendChild(tempInput);
    typeWord('hallaja', tempInput);
    document.body.removeChild(tempInput);
    expect(screen.queryByText('ADMIN')).not.toBeInTheDocument();

    // Activate admin mode
    act(() => {
      typeWord('HALLAJA');
    });
    expect(screen.getByText('ADMIN MODE: THE JOKER SEES ALL!')).toBeInTheDocument();
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /AUTO-COMPLETE/i })).toBeInTheDocument();

    // All 54 face-down cards show ghost x-ray overlays
    const board = getBoardContainer();
    expect(board.querySelectorAll('.card-xray-overlay')).toHaveLength(54);

    // Next target card has pulsing gold/green outline
    expect(board.querySelectorAll('.animate-admin-target')).toHaveLength(1);

    // Wrong click in admin mode adds no mistakes and does not reveal the card
    const buttons = getGridCardButtons();
    const aceIdx = findCardIndexByRankAndSuit(buttons, 'A', SUIT_META.hearts.symbol);
    const wrongIdx = aceIdx === 0 ? 1 : 0;
    fireEvent.click(buttons[wrongIdx]);
    expect(buttons[wrongIdx]).toHaveAttribute('aria-pressed', 'false');
    expect(within(screen.getByRole('banner')).getByText('0')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^RETRY$/i })).not.toBeInTheDocument();

    // Toggle off and back on
    act(() => {
      typeWord('hallaja');
    });
    expect(screen.getByText('Back to the game, kid.')).toBeInTheDocument();
    expect(board.querySelectorAll('.card-xray-overlay')).toHaveLength(0);

    act(() => {
      typeWord('hallaja');
    });
    expect(board.querySelectorAll('.card-xray-overlay')).toHaveLength(54);

    // Auto-complete flips remaining 14 cards with ~250ms stagger and wins
    fireEvent.click(screen.getByRole('button', { name: /AUTO-COMPLETE/i }));
    act(() => {
      vi.advanceTimersByTime(14 * 250 + 50);
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector('img[src*="win-gotham-bg"]')).not.toBeNull();
    expect(dialog.querySelectorAll('.burning-confetti-card').length).toBeGreaterThan(0);
    expect(screen.getByText('JOKER OUTSMARTED!')).toBeInTheDocument();
    expect(screen.getByText('ADMIN RUN')).toBeInTheDocument();
    expect(screen.getByText('CHEATER!')).toBeInTheDocument();

    // Play Again resets mistakes to 0 and turns admin mode off
    fireEvent.click(screen.getByRole('button', { name: /PLAY AGAIN/i }));
    fireEvent.click(screen.getByRole('button', { name: /Play with Spades/i }));
    expect(screen.queryByText('ADMIN')).not.toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByText('0')).toBeInTheDocument();
    expect(getBoardContainer().querySelectorAll('.card-xray-overlay')).toHaveLength(0);
  });

  it('clears the rolling cheat buffer after 2 seconds of inactivity', () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Play with Hearts/i }));

    act(() => {
      typeWord('halla');
      vi.advanceTimersByTime(2100);
      typeWord('ja');
    });

    expect(screen.queryByText('ADMIN')).not.toBeInTheDocument();
  });
});

describe("Joker's Wild Memory — Card Back, Music Switching & Fullscreen", () => {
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
      .mockImplementation(() => { });

    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: MockAudioContext,
    });

    render(<App />);

    expect(isCircusMusicPlaying()).toBe(true);
    expect(isGameplayMusicPlaying()).toBe(false);
    expect(createOsc).toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('button', { name: /Mute circus music and sound effects/i }),
    );
    expect(isCircusMusicPlaying()).toBe(false);
    expect(screen.getByText('Muted')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Enable circus music and sound effects/i }),
    );
    expect(isCircusMusicPlaying()).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Play with Hearts/i }));
    expect(isCircusMusicPlaying()).toBe(false);
    expect(isGameplayMusicPlaying()).toBe(true);
    expect(mockPlay).toHaveBeenCalled();

    const buttons = getGridCardButtons();
    const cardBackImgEl = buttons[0].querySelector('.card-face img') as HTMLImageElement | null;
    expect(cardBackImgEl).not.toBeNull();
    expect(cardBackImgEl?.getAttribute('src')).toBeTruthy();

    // Both Joker card faces render the Batman & Joker and Harley Quinn reference images
    const jokerIndices = findJokerIndices(buttons);
    expect(jokerIndices).toHaveLength(2);
    const jokerImgs = jokerIndices.map((idx) =>
      buttons[idx].querySelector('.card-face-front img')?.getAttribute('alt'),
    );
    expect(jokerImgs.sort()).toEqual([
      'Batman and Joker card',
      'Harley Quinn Joker card',
    ]);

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

    fireEvent.click(screen.getByRole('button', { name: /Play with Spades/i }));
    expect(requestFs).toHaveBeenCalledTimes(1);

    const exitBtn = screen.getByRole('button', { name: /Exit fullscreen/i });
    fireEvent.click(exitBtn);
    expect(exitFs).toHaveBeenCalledTimes(1);

    const enterBtn = screen.getByRole('button', { name: /Enter fullscreen/i });
    fireEvent.click(enterBtn);
    expect(requestFs).toHaveBeenCalledTimes(2);
  });
});
