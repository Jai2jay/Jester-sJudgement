import type { CardData, CardScatter, Rank, ScatterPoint, Suit } from '../types/game';

export const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export const TARGET_RANKS: Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export const TOTAL_TARGETS = 14; // A..K (13) + either Joker (1)

export interface SuitMeta {
  id: Suit;
  name: string;
  symbol: string;
  isRed: boolean;
  smokeGlow: string;
  accentHex: string;
  badgeBg: string;
  ringClass: string;
}

export const SUIT_META: Record<Suit, SuitMeta> = {
  spades: {
    id: 'spades',
    name: 'Spades',
    symbol: '♠',
    isRed: false,
    smokeGlow: 'rgba(57, 255, 20, 0.55)',
    accentHex: '#39ff14',
    badgeBg: 'bg-[#39ff14]/15 border-[#39ff14]/60 text-[#7CFC00]',
    ringClass: 'hover:border-[#39ff14] hover:shadow-[0_0_32px_rgba(57,255,20,0.55)]',
  },
  hearts: {
    id: 'hearts',
    name: 'Hearts',
    symbol: '♥',
    isRed: true,
    smokeGlow: 'rgba(220, 20, 60, 0.65)',
    accentHex: '#dc143c',
    badgeBg: 'bg-[#dc143c]/20 border-[#dc143c]/70 text-[#ff6b81]',
    ringClass: 'hover:border-[#dc143c] hover:shadow-[0_0_32px_rgba(220,20,60,0.6)]',
  },
  diamonds: {
    id: 'diamonds',
    name: 'Diamonds',
    symbol: '♦',
    isRed: true,
    smokeGlow: 'rgba(0, 191, 255, 0.6)',
    accentHex: '#00bfff',
    badgeBg: 'bg-[#00bfff]/15 border-[#00bfff]/60 text-[#67d8ff]',
    ringClass: 'hover:border-[#00bfff] hover:shadow-[0_0_32px_rgba(0,191,255,0.55)]',
  },
  clubs: {
    id: 'clubs',
    name: 'Clubs',
    symbol: '♣',
    isRed: false,
    smokeGlow: 'rgba(138, 63, 212, 0.7)',
    accentHex: '#a855f7',
    badgeBg: 'bg-[#5b2a86]/40 border-[#a855f7]/70 text-[#d8b4fe]',
    ringClass: 'hover:border-[#a855f7] hover:shadow-[0_0_32px_rgba(168,85,247,0.6)]',
  },
};

const RANK_FULL_NAME: Record<Rank, string> = {
  A: 'Ace',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  J: 'Jack',
  Q: 'Queen',
  K: 'King',
};

interface GridScatterConfig {
  cols: number;
  rows: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minRx: number;
  minRy: number;
}

export const LANDSCAPE_SCATTER_CONFIG: GridScatterConfig = {
  cols: 9,
  rows: 6,
  minX: 4.8,
  maxX: 95.2,
  minY: 8.8,
  maxY: 91.2,
  minRx: 6.6,
  minRy: 12.4,
};

export const PORTRAIT_SCATTER_CONFIG: GridScatterConfig = {
  cols: 6,
  rows: 9,
  minX: 8.6,
  maxX: 91.4,
  minY: 6.2,
  maxY: 93.8,
  minRx: 12.2,
  minRy: 8.9,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function shuffleNumbers(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates 54 percentage-based scatter coordinates inside a jittered grid,
 * adds edge/corner cluster variations, and runs a 20-iteration relaxation pass
 * so neighboring cards overlap slightly at most without hiding centers or corner indices.
 */
export function generateJitteredGridPoints(
  count: number,
  config: GridScatterConfig,
  cellOrder?: number[],
): ScatterPoint[] {
  const { cols, rows, minX, maxX, minY, maxY, minRx, minRy } = config;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const cellW = spanX / cols;
  const cellH = spanY / rows;

  const order = cellOrder ?? Array.from({ length: count }, (_, i) => i);

  const points: ScatterPoint[] = order.map((cellIndex) => {
    const col = cellIndex % cols;
    const row = Math.floor(cellIndex / cols);

    const cx = minX + (col + 0.5) * cellW;
    const cy = minY + (row + 0.5) * cellH;

    // Jitter up to ±33% of cell size on each axis
    let x = cx + (Math.random() * 2 - 1) * 0.33 * cellW;
    let y = cy + (Math.random() * 2 - 1) * 0.33 * cellH;

    // Cluster variation: nudge outer-ring cards slightly toward edges/corners
    const isLeftEdge = col === 0;
    const isRightEdge = col === cols - 1;
    const isTopEdge = row === 0;
    const isBottomEdge = row === rows - 1;

    if ((isLeftEdge || isRightEdge) && Math.random() < 0.65) {
      x += (isLeftEdge ? -1 : 1) * (0.12 + Math.random() * 0.14) * cellW;
    }
    if ((isTopEdge || isBottomEdge) && Math.random() < 0.65) {
      y += (isTopEdge ? -1 : 1) * (0.12 + Math.random() * 0.14) * cellH;
    }

    // Gentle organic drift for a few interior cards so grid lines dissolve
    if (!isLeftEdge && !isRightEdge && !isTopEdge && !isBottomEdge && Math.random() < 0.35) {
      x += (Math.random() * 2 - 1) * 0.16 * cellW;
      y += (Math.random() * 2 - 1) * 0.16 * cellH;
    }

    return {
      x: clamp(x, minX, maxX),
      y: clamp(y, minY, maxY),
    };
  });

  // Relaxation pass (20 iterations) to prevent excessive overlap
  const iterations = 20;
  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const dx = points[j].x - points[i].x;
        const dy = points[j].y - points[i].y;
        const nx = dx / minRx;
        const ny = dy / minRy;
        const dist = Math.hypot(nx, ny);

        if (dist < 1) {
          let ux: number;
          let uy: number;
          if (dist < 0.0001) {
            const angle = ((i * 7 + j * 13) % 360) * (Math.PI / 180);
            ux = Math.cos(angle);
            uy = Math.sin(angle);
          } else {
            ux = nx / dist;
            uy = ny / dist;
          }

          const push = (1 - dist) * 0.55;
          const shiftX = ux * push * minRx;
          const shiftY = uy * push * minRy;

          points[i].x -= shiftX;
          points[i].y -= shiftY;
          points[j].x += shiftX;
          points[j].y += shiftY;
        }
      }
    }

    for (let i = 0; i < points.length; i++) {
      points[i].x = clamp(points[i].x, minX, maxX);
      points[i].y = clamp(points[i].y, minY, maxY);
    }
  }

  return points;
}

export function generateDeckScatter(count = 54): CardScatter[] {
  const landscapeOrder = shuffleNumbers(count);
  const portraitOrder = shuffleNumbers(count);
  const zOrder = shuffleNumbers(count);

  const landscapePoints = generateJitteredGridPoints(
    count,
    LANDSCAPE_SCATTER_CONFIG,
    landscapeOrder,
  );
  const portraitPoints = generateJitteredGridPoints(
    count,
    PORTRAIT_SCATTER_CONFIG,
    portraitOrder,
  );

  return Array.from({ length: count }, (_, i) => ({
    landscape: landscapePoints[i],
    portrait: portraitPoints[i],
    rot: Number(((Math.random() * 2 - 1) * 18).toFixed(2)),
    scale: Number((0.94 + Math.random() * 0.1).toFixed(3)),
    z: zOrder[i] + 1,
  }));
}

export function createDeck(): CardData[] {
  const cards: CardData[] = [];
  const scatters = generateDeckScatter(54);
  let idx = 0;

  for (const suit of SUITS) {
    const meta = SUIT_META[suit];
    for (const rank of TARGET_RANKS) {
      cards.push({
        id: `${suit}-${rank}`,
        kind: 'standard',
        suit,
        rank,
        label: `${RANK_FULL_NAME[rank]} of ${meta.name}`,
        scatter: scatters[idx++],
      });
    }
  }

  cards.push({
    id: 'joker-green-purple',
    kind: 'joker',
    jokerVariant: 'green-purple',
    label: 'Chaos Joker (Batman & Joker)',
    scatter: scatters[idx++],
  });

  cards.push({
    id: 'joker-red-blue',
    kind: 'joker',
    jokerVariant: 'red-blue',
    label: 'Harlequin Joker (Harley Quinn)',
    scatter: scatters[idx++],
  });

  return cards;
}

/**
 * Fisher-Yates unbiased shuffle. Returns a brand new shuffled array.
 */
export function shuffleDeck(source: CardData[]): CardData[] {
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createShuffledDeck(): CardData[] {
  const scatters = generateDeckScatter(54);
  const shuffled = shuffleDeck(createDeck());
  return shuffled.map((card, i) => ({
    ...card,
    scatter: scatters[i],
  }));
}

export function isCorrectCardForTarget(
  card: CardData,
  selectedSuit: Suit,
  targetIndex: number,
): boolean {
  if (targetIndex < TARGET_RANKS.length) {
    return (
      card.kind === 'standard' &&
      card.suit === selectedSuit &&
      card.rank === TARGET_RANKS[targetIndex]
    );
  }
  if (targetIndex === TARGET_RANKS.length) {
    return card.kind === 'joker';
  }
  return false;
}

export function getTargetShortCode(targetIndex: number): string {
  if (targetIndex < TARGET_RANKS.length) {
    return TARGET_RANKS[targetIndex];
  }
  return 'JOKER';
}

export function getTargetDisplay(selectedSuit: Suit, targetIndex: number): {
  text: string;
  symbol: string;
  isJoker: boolean;
} {
  if (targetIndex >= TARGET_RANKS.length) {
    return {
      text: 'A JOKER',
      symbol: '★',
      isJoker: true,
    };
  }
  const rank = TARGET_RANKS[targetIndex];
  const meta = SUIT_META[selectedSuit];
  return {
    text: `${RANK_FULL_NAME[rank]} of ${meta.name}`,
    symbol: meta.symbol,
    isJoker: false,
  };
}

/**
 * Formats milliseconds into mm:ss.t (tenths of a second).
 */
export function formatElapsed(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalTenths = Math.floor(safeMs / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}
