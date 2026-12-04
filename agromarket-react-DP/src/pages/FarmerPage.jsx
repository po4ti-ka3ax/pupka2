// src/pages/FarmerPage.jsx — страница фермера: профиль, его категории, товары и отзывы (ЛР14)
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Rating from '../components/Rating.jsx';
import ReviewForm from '../components/ReviewForm.jsx';
import FarmerProfileForm from '../components/FarmerProfileForm.jsx';

// key={id}: при переходе к другому фермеру всё состояние создаётся заново
export default function FarmerPage() {
  const { id } = useParams();
  return <FarmerDetails key={id} id={id} />;
}

// средняя оценка после добавления/удаления отзыва — без лишнего запроса к серверу
const average = (list) =>
  list.length ? Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10 : null;

function FarmerDetails({ id }) {
  const { user } = useAuth();
  const [farmer, setFarmer] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');

  const [category, setCategory] = useState(''); // '' — все категории
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');

  // профиль и отзывы — один раз
  useEffect(() => {
    let cancelled = false;
    Promise.all([apiFetch(`/farmers/${id}`), apiFetch(`/farmers/${id}/reviews`)])
      .then(([profile, list]) => {
        if (cancelled) return;
        setFarmer(profile);
        setReviews(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.status === 404 ? 'Фермер не найден' : 'Не удалось загрузить страницу фермера');
      });
    return () => { cancelled = true; };
  }, [id]);

  // товары — заново при смене категории; фильтрует сервер (?category=…)
  useEffect(() => {
    let cancelled = false;
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    apiFetch(`/farmers/${id}/products${query}`)
      .then((data) => { if (!cancelled) { setProducts(Array.isArray(data) ? data : []); setProductsError(''); } })
      .catch(() => { if (!cancelled) setProductsError('Не удалось загрузить товары'); })
      .finally(() => { if (!cancelled) setProductsLoading(false); });
    return () => { cancelled = true; };
  }, [id, category]);

  function selectCategory(name) {
    if (name === category) return;
    setProductsLoading(true);
    setCategory(name);
  }

  function updateReviews(next) {
    setReviews(next);
    setFarmer((f) => ({ ...f, rating: average(next), reviewsCount: next.length }));
  }

  async function handleDelete(review) {
    try {
      await apiFetch(`/farmers/${id}/reviews/${review.id}`, { method: 'DELETE' });
      updateReviews(reviews.filter((r) => r.id !== review.id));
    } catch {
      setError('Не удалось удалить отзыв');
    }
  }

  if (error && !farmer) {
    return (
      <section className="farmer-page">
        <Link to="/farmers">← Все фермеры</Link>
        <p role="alert" className="error">{error}</p>
      </section>
    );
  }
  if (!farmer) return <section className="farmer-page"><p>Загрузка...</p></section>;

  const isMe = user?.id === farmer.id;
  const myReview = user && reviews.some((r) => r.buyerId === user.id);

  return (
    <section className="farmer-page">
      <Link to="/farmers">← Все фермеры</Link>
      <h1>{farmer.name}</h1>
      {farmer.region && <p className="category">{farmer.region}</p>}
      <Rating value={farmer.rating} count={farmer.reviewsCount} />
      {farmer.bio && <p className="farmer-bio">{farmer.bio}</p>}
      {error && <p role="alert" className="error">{error}</p>}

      {isMe && <FarmerProfileForm farmer={farmer} onSaved={(u) => setFarmer((f) => ({ ...f, ...u }))} />}

      <h2>Категории</h2>
      {farmer.categories.length === 0 ? (
        <p>Фермер пока ничего не продаёт</p>
      ) : (
        <div className="category-filter" role="group" aria-label="Категории фермера">
          <button type="button" aria-pressed={category === ''} onClick={() => selectCategory('')}>
            Все
          </button>
          {farmer.categories.map((c) => (
            <button key={c.name} type="button" aria-pressed={category === c.name} onClick={() => selectCategory(c.name)}>
              {c.name} ({c.count})
            </button>
          ))}
        </div>
      )}

      <h2>Товары</h2>
      {productsLoading && <p>Загрузка товаров...</p>}
      {productsError && <p role="alert" className="error">{productsError}</p>}
      {!productsLoading && !productsError && products.length === 0 && <p>Товаров пока нет</p>}
      <div className="product-grid">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>

      <h2>Отзывы</h2>
      {reviews.length === 0 && <p>Отзывов пока нет</p>}
      <ul className="review-list">
        {reviews.map((r) => (
          <li key={r.id} className="review" data-testid="review">
            <b>{r.buyerName}</b> <span aria-label={`Оценка ${r.rating} из 5`}>{'★'.repeat(r.rating)}</span>
            {r.created_at && <small> {new Date(r.created_at).toLocaleDateString('ru-RU')}</small>}
            {r.text && <p>{r.text}</p>}
            {/* кнопка — удобство; что отзыв свой, проверяет сервер (чужой → 404) */}
            {user && (user.id === r.buyerId || user.role === 'admin') && (
              <button type="button" className="danger" onClick={() => handleDelete(r)}>Удалить отзыв</button>
            )}
          </li>
        ))}
      </ul>

      {!user && <p><Link to="/login">Войдите</Link>, чтобы оставить отзыв.</p>}
      {user && !isMe && !myReview && (
        <ReviewForm
          farmerId={farmer.id}
          onCreated={(r) => updateReviews([{ ...r, buyerName: user.name }, ...reviews])}
        />
      )}
    </section>
  );
}
