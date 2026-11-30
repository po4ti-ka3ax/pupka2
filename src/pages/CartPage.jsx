// src/pages/CartPage.jsx — корзина и оформление заказа
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { API_URL } from '../api.js'; // API_URL уже оканчивается на /api
const money = (n) => `${n.toLocaleString('ru-RU')} ₸`;

export default function CartPage() {
  const { items, setQuantity, clear, total } = useCart();
  const [address, setAddress] = useState('');
  const [error, setError] = useState(null); // { message, details: [] }
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem('token'); // ключ — как в ЛР7

  if (items.length === 0) {
    return (
      <main>
        <h1>Корзина</h1>
        <p>Корзина пуста. <Link to="/">Перейти в каталог</Link></p>
      </main>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        // отправляем только id и количество: цену и сумму считает сервер
        body: JSON.stringify({ address, items: items.map(({ productId, quantity }) => ({ productId, quantity })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        navigate('/login');
        return;
      }
      if (!res.ok) {
        setError({ message: data.error ?? 'Не удалось оформить заказ', details: data.details ?? [] });
        return;
      }
      clear();
      navigate(`/orders?created=${data.id}`);
    } catch {
      setError({ message: 'Нет связи с сервером. Попробуйте ещё раз', details: [] });
    } finally {
      setSending(false);
    }
  }

  return (
    <main>
      <h1>Корзина</h1>
      <table>
        <thead>
          <tr><th>Товар</th><th>Цена</th><th>Количество</th><th>Сумма</th><th></th></tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.productId}>
              <td>{i.name}</td>
              <td>{money(i.price)}</td>
              <td>
                <button type="button" aria-label={`Меньше: ${i.name}`} disabled={i.quantity <= 1}
                  onClick={() => setQuantity(i.productId, i.quantity - 1)}>−</button>
                <span> {i.quantity} </span>
                <button type="button" aria-label={`Больше: ${i.name}`}
                  onClick={() => setQuantity(i.productId, i.quantity + 1)}>+</button>
              </td>
              <td>{money(i.price * i.quantity)}</td>
              <td>
                <button type="button" onClick={() => setQuantity(i.productId, 0)}>Удалить {i.name}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Итого: <strong data-testid="cart-total">{money(total)}</strong></p>

      {error && (
        <div role="alert">
          <p>{error.message}</p>
          <ul>
            {error.details.map((d) => (
              <li key={d.productId ?? d.field}>
                {d.message ?? `${d.name}: в наличии ${d.available} шт.`}
              </li>
            ))}
          </ul>
        </div>
      )}

      {token ? (
        <form onSubmit={handleSubmit}>
          <label htmlFor="address">Адрес доставки</label>
          <input id="address" value={address} onChange={(e) => setAddress(e.target.value)} required minLength={5} />
          <button type="submit" disabled={sending}>{sending ? 'Отправляем…' : 'Оформить заказ'}</button>
        </form>
      ) : (
        <p><Link to="/login">Войдите</Link>, чтобы оформить заказ.</p>
      )}
    </main>
  );
}
