export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export type JokerVariant = 'green-purple' | 'red-blue';

export interface ScatterPoint {
  /** Horizontal center as percentage (0-100) of the play area */
  x: number;
  /** Vertical center as percentage (0-100) of the play area */
  y: number;
}

export interface CardScatter {
  landscape: ScatterPoint;
  portrait: ScatterPoint;
  rot: number;
  scale: number;
  z: number;
}

export interface CardData {
  id: string;
  kind: 'standard' | 'joker';
  suit?: Suit;
  rank?: Rank;
  jokerVariant?: JokerVariant;
  label: string;
  scatter: CardScatter;
}

export type GamePhase = 'select-suit' | 'playing' | 'failed' | 'won';

export type SmokePulse = 'idle' | 'error' | 'win' | 'admin';

export interface ComicToast {
  id: number;
  text: string;
  tone: 'error' | 'retry' | 'win' | 'admin';
}
