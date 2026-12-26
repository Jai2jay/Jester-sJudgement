import React, { useEffect, useState } from 'react';
import type { CardData } from '../types/game';
import { Card } from './Card';

interface BoardProps {
  deck: CardData[];
  revealedIds: Set<string>;
  wrongCardId: string | null;
  justMatchedId: string | null;
  isLocked: boolean;
  onCardClick: (card: CardData) => void;
}

function getViewportMetrics(): {
  isPortrait: boolean;
  width: number;
  height: number;
} {
  if (typeof window === 'undefined') {
    return { isPortrait: false, width: 1280, height: 760 };
  }
  const w = window.innerWidth || 1280;
  const h = window.innerHeight || 760;
  return {
    isPortrait: h > w,
    width: w,
    height: Math.max(320, h - 76),
  };
}

export const Board: React.FC<BoardProps> = ({
  deck,
  revealedIds,
  wrongCardId,
  justMatchedId,
  isLocked,
  onCardClick,
}) => {
  const [viewport, setViewport] = useState(getViewportMetrics);

  useEffect(() => {
    const handleResize = () => {
      setViewport(getViewportMetrics());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <main className="relative z-10 flex-1 w-full overflow-hidden">
      <div
        role="region"
        aria-label="54-card scattered memory table"
        className="relative h-full w-full"
      >
        {deck.map((card, index) => {
          const isRevealed = revealedIds.has(card.id);
          const isWrong = wrongCardId === card.id;
          const isJustMatched = justMatchedId === card.id;
          const position = viewport.isPortrait
            ? card.scatter.portrait
            : card.scatter.landscape;

          return (
            <Card
              key={card.id}
              card={card}
              index={index}
              totalCards={deck.length}
              position={position}
              playAreaSize={{ width: viewport.width, height: viewport.height }}
              isRevealed={isRevealed}
              isWrong={isWrong}
              isJustMatched={isJustMatched}
              isLocked={isLocked}
              onSelect={onCardClick}
            />
          );
        })}
      </div>
    </main>
  );
};
