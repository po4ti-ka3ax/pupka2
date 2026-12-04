// src/pages/FarmersPage.jsx — список фермеров (ЛР14)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api.js';
import Rating from '../components/Rating.jsx';

export default function FarmersPage() {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiFetch('/farmers')
      .then((data) => { if (!cancelled) setFarmers(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) setError('Не удалось загрузить фермеров'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="farmers-page">
      <h1>Фермеры</h1>
      {loading && <p>Загрузка фермеров...</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {!loading && !error && farmers.length === 0 && <p>Фермеров пока нет</p>}
      <ul className="farmer-list">
        {farmers.map((f) => (
          <li key={f.id} className="card" data-testid="farmer-card">
            <h3><Link to={`/farmers/${f.id}`}>{f.name}</Link></h3>
            {f.region && <p className="category">{f.region}</p>}
            <p>Товаров: {f.productsCount}</p>
            <Rating value={f.rating} count={f.reviewsCount} />
          </li>
        ))}
      </ul>
    </section>
  );
}
