// src/components/Rating.jsx — «★ 4.5 (2 отзыва)» или «Оценок пока нет»
export default function Rating({ value, count }) {
  if (!count) return <span className="rating rating--empty">Оценок пока нет</span>;
  return (
    <span className="rating" aria-label={`Рейтинг ${value} из 5, отзывов: ${count}`}>
      ★ {value} <small>({count})</small>
    </span>
  );
}
