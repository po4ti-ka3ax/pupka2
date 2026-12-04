// src/components/ReviewForm.jsx — отзыв о фермере (ЛР14).
// Кто может оставить отзыв, решает СЕРВЕР (заказ у этого фермера, один отзыв) — здесь только показываем его ответ
import { useState } from 'react';
import { apiFetch, errorMessages } from '../api.js';

export default function ReviewForm({ farmerId, onCreated }) {
  const [rating, setRating] = useState('5');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState([]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSending(true);
    setErrors([]);
    try {
      const review = await apiFetch(`/farmers/${farmerId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: Number(rating), text }),
      });
      setText('');
      onCreated?.(review);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h3>Оставить отзыв</h3>
      <label htmlFor="review-rating">Оценка</label>
      <select id="review-rating" value={rating} onChange={(e) => setRating(e.target.value)}>
        {[5, 4, 3, 2, 1].map((n) => (
          <option key={n} value={n}>{'★'.repeat(n)} {n}</option>
        ))}
      </select>
      <label htmlFor="review-text">Отзыв</label>
      <textarea
        id="review-text"
        maxLength={1000}
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" disabled={sending}>{sending ? 'Отправляем…' : 'Оставить отзыв'}</button>
      {errors.length > 0 && (
        <div role="alert" className="error">
          {errors.map((m) => <p key={m}>{m}</p>)}
        </div>
      )}
    </form>
  );
}
