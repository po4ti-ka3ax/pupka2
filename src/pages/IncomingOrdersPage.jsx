// src/pages/IncomingOrdersPage.jsx — «Заказы на мои товары» для фермера (ЛР13)
import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { money, STATUS_LABELS } from '../orders.js';

export default function IncomingOrdersPage() {
  const { user } = useAuth();
  const isFarmer = user?.role === 'farmer';

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(isFarmer);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFarmer) return;
    let cancelled = false;
    apiFetch('/orders/incoming')
      .then((data) => {
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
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
  }, [isFarmer]);

  if (!isFarmer) {
    // права всё равно проверяет сервер (403), здесь — просто понятное сообщение
    return (
      <section className="orders-page">
        <h1>Заказы на мои товары</h1>
        <p>Страница доступна только фермерам.</p>
      </section>
    );
  }

  return (
    <section className="orders-page">
      <h1>Заказы на мои товары</h1>
      {loading && <p>Загрузка заказов...</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {!loading && !error && rows.length === 0 && <p>Заказов на ваши товары пока нет</p>}

      {rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Заказ</th><th>Дата</th><th>Покупатель</th><th>Товар</th>
              <th>Количество</th><th>Сумма</th><th>Статус</th><th>Адрес</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.orderId}-${r.product}`}>
                <td>№{r.orderId}</td>
                <td>{r.created_at ? new Date(r.created_at).toLocaleDateString('ru-RU') : ''}</td>
                <td>{r.buyerName}</td>
                <td>{r.product}</td>
                <td>{r.quantity}</td>
                <td>{money(r.price * r.quantity)}</td>
                <td>{STATUS_LABELS[r.status] ?? r.status}</td>
                <td>{r.address}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
