// src/pages/OrdersPage.jsx — «Мои заказы» (ЛР13)
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { money, STATUS_LABELS } from '../orders.js';

export default function OrdersPage() {
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const created = searchParams.get('created'); // ?created=42 — сюда нас отправила корзина

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(null); // id заказа, который сейчас отменяем

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    apiFetch('/orders/my')
      .then((data) => {
        if (!cancelled) setOrders(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setError('Не удалось загрузить заказы');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleCancel(id) {
    setCancelling(id);
    setCancelError('');
    try {
      await apiFetch(`/orders/${id}/cancel`, { method: 'POST' });
      // сервер вернул остатки и сменил статус — обновляем только этот заказ
      setOrders((list) => list.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o)));
    } catch (err) {
      setCancelError(err.message || 'Не удалось отменить заказ');
    } finally {
      setCancelling(null);
    }
  }

  if (!token) {
    return (
      <section className="orders-page">
        <h1>Мои заказы</h1>
        <p><Link to="/login">Войдите</Link>, чтобы увидеть свои заказы.</p>
      </section>
    );
  }

  return (
    <section className="orders-page">
      <h1>Мои заказы</h1>

      {created && <p role="status" className="success">Заказ №{created} оформлен</p>}
      {loading && <p>Загрузка заказов...</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {cancelError && <p role="alert" className="error">{cancelError}</p>}

      {!loading && !error && orders.length === 0 && (
        <p>Заказов пока нет. <Link to="/">Перейти в каталог</Link></p>
      )}

      {orders.map((order) => (
        <article key={order.id} className="order" data-testid="order">
          <h2>Заказ №{order.id}</h2>
          <p>
            Статус: <b>{STATUS_LABELS[order.status] ?? order.status}</b>
            {order.created_at && ` · ${new Date(order.created_at).toLocaleDateString('ru-RU')}`}
          </p>
          <p>Адрес: {order.address}</p>
          <ul>
            {(order.items ?? []).map((item) => (
              <li key={item.productId}>
                {item.name} — {item.quantity} шт. × {money(item.price)}
              </li>
            ))}
          </ul>
          <p>Итого: <b>{money(order.total)}</b></p>
          {order.status === 'new' && (
            <button
              type="button"
              aria-label={`Отменить заказ №${order.id}`}
              disabled={cancelling === order.id}
              onClick={() => handleCancel(order.id)}
            >
              {cancelling === order.id ? 'Отменяем…' : 'Отменить'}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
