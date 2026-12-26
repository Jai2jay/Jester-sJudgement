# Joker's Wild Memory

A 54-card suit memorization game themed around Gotham's Clown Prince of Crime, built with **React + Vite + TypeScript + Tailwind CSS + Framer Motion**. All card illustrations, Joker jester art, harlequin card backs, toxic smoke layers, and Web Audio sound effects are self-contained with zero external image or audio assets.

## Getting Started

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

## Game Rules

1. **Choose Your Suit**: Pick **Spades (♠)**, **Hearts (♥)**, **Diamonds (♦)**, or **Clubs (♣)** to shuffle the 54-card deck (52 standard cards + 2 Jokers) and start the timer.
2. **Find the Sequence**: Uncover **14 cards in strict order**:
   - `Ace → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → Jack → Queen → King` of your chosen suit
   - Followed by **either** of the 2 Jokers.
3. **Memorize & Retry**: Clicking any card other than the exact next target counts as a mistake, briefly reveals that wrong card with a red glitch/shake, locks the board, and pops the **Retry** button in the center of the screen.
4. **Partial Reset & Fixed Positions**: All 54 cards are dealt from the center into a jittered-grid scattered layout across the table (with pre-generated landscape 9×6 and portrait 6×9 coordinates, random tilts between ±18°, and overlap relaxation). Clicking **Retry** flips **only** the wrong card back face-down while keeping all correctly uncovered cards face-up and keeping your current sequence target, exact card positions, and running timer intact.
5. **Win**: Complete all 14 steps to stop the timer and view your total time and mistakes. **Play Again** reshuffles a fresh deck and returns to suit selection.

## File Structure

```text
├── index.html                        # Entry HTML & Google Fonts (Bangers, Permanent Marker, Oswald)
├── package.json                      # Dependencies and scripts
├── vite.config.ts                    # Vite + React + Tailwind v4 plugin config
└── src/
    ├── index.css                     # Custom 3D flip, toxic smoke keyframes, comic outlines & reduced-motion rules
    ├── main.tsx                      # React root mount
    ├── App.tsx                       # Game state machine (select-suit -> playing -> failed -> won) & timer
    ├── assets/
    │   ├── card-back.jpg             # Custom Joker card-back emblem artwork
    │   ├── gameplay-music.mp3        # Looping gameplay soundtrack
    │   ├── joker-batman.jpg          # Batman & Joker card face artwork
    │   ├── joker-harley.jpg          # Harley Quinn Joker card face artwork
    │   ├── win-gotham-bg.jpg         # Congratulating screen Gotham skyline background
    │   └── win-smile.jpg             # Congratulating screen abstract artwork
    ├── types/
    │   └── game.ts                   # Suit, Rank, CardData, GamePhase, and toast types
    ├── utils/
    │   ├── deck.ts                   # 54-card creation, Fisher-Yates shuffle, target checking, mm:ss.t formatter
    │   └── sound.ts                  # Web Audio API eerie circus waltz loop & SFX synth (flip, error, win)
    └── components/
        ├── SmokeBackground.tsx       # GPU-accelerated layered Joker smoke, Ben-Day dots & reactive pulses
        ├── SuitSelect.tsx            # 4 glowing suit card tiles with Joker grin silhouette
        ├── HUD.tsx                   # Top bar with suit, next card needed, 14-pip progress, attempts & timer
        ├── Board.tsx                 # Full-viewport scattered table with landscape/portrait remapping
        ├── Card.tsx                  # 3D-flipping CSS/SVG cards with deal-in spring, tilt & hover lift
        ├── RetryButton.tsx           # Centered floating retry pill
        ├── ComicToastBanner.tsx      # Joker speech-bubble toasts
        └── WinScreen.tsx             # Falling-cards confetti modal & Play Again action
```
