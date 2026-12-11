import type { RefObject } from 'react';
import backCardArt from '../assets/back-card.webp';
import frontCardArt from '../assets/front-card-1.png';

export type CardSide = 'front' | 'back';

export interface CardViewModel {
  row: string;
  seatNumber: string;
  seatId: string;
}

interface Props {
  card: CardViewModel;
  side?: CardSide;
  cardRef?: RefObject<HTMLDivElement | null>;
}

export function KingCard({ card, side = 'front', cardRef }: Props) {
  const seatLabel = `${card.row}${card.seatNumber}`;
  const isFront = side === 'front';

  return (
    <div
      ref={cardRef}
      className={`king-card${isFront ? '' : ' back'}`}
      role="img"
      aria-label={`KING FDFS ${side} card for seat ${seatLabel}`}
    >
      <img
        src={isFront ? frontCardArt : backCardArt}
        alt=""
        className="king-card-art"
        decoding="async"
        draggable={false}
      />

      {isFront ? (
        <div className="king-card-seat-fill">
          <span>{seatLabel}</span>
        </div>
      ) : null}
    </div>
  );
}
