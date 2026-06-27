import { useState } from 'react';

type Props = {
  rating: number;
  count?: number;
  interactive?: boolean;
  selected?: number;
  onSelect?: (rating: number) => void;
};

function RatingStars({ rating, count, interactive = false, selected, onSelect }: Props) {
  const [hovered, setHovered] = useState(0);
  const value = interactive && hovered ? hovered : selected ?? rating;

  return (
    <div className="rating-stars" aria-label={`Calificación ${rating} de 5`}>
      <div className="rating-stars-icons">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = value >= star;

          if (interactive) {
            return (
              <button
                type="button"
                key={star}
                className={filled ? 'is-filled' : ''}
                onMouseEnter={() => setHovered(star)}
                onMouseLeave={() => setHovered(0)}
                onFocus={() => setHovered(star)}
                onBlur={() => setHovered(0)}
                onClick={() => onSelect?.(star)}
                aria-label={`Calificar con ${star} estrella${star === 1 ? '' : 's'}`}
              >
                ★
              </button>
            );
          }

          return (
            <span key={star} className={filled ? 'is-filled' : ''} aria-hidden="true">
              ★
            </span>
          );
        })}
      </div>
      {typeof count === 'number' ? (
        <span className="rating-stars-meta">
          {rating > 0 ? rating.toFixed(1) : 'Sin calificar'} · {count} {count === 1 ? 'opinión' : 'opiniones'}
        </span>
      ) : null}
    </div>
  );
}

export default RatingStars;
