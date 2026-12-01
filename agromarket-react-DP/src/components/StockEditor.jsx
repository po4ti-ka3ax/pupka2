// src/components/StockEditor.jsx — фермер (или админ) меняет остаток товара (ЛР13)
import { useState } from 'react';
import { apiFetch, errorMessages } from '../api.js';

export default function StockEditor({ product, onSaved }) {
  const [stock, setStock] = useState(String(product.stock ?? 0));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const inputId = `stock-${product.id}`;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    // PUT заменяет товар целиком: отправляем его текущие поля + новый остаток.
    // null не шлём — zod ждёт строку, а не null (пустая категория и т.п.)
    const body = { name: product.name, price: Number(product.price), stock: Number(stock) };
    if (product.category) body.category = product.category;
    if (product.unit) body.unit = product.unit;
    try {
      const updated = await apiFetch(`/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      onSaved?.(updated);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="stock-editor" onSubmit={handleSubmit}>
      <label htmlFor={inputId}>Остаток, шт.</label>
      <input
        id={inputId}
        type="number"
        min="0"
        step="1"
        required
        value={stock}
        onChange={(e) => setStock(e.target.value)}
      />
      <button type="submit" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить остаток'}</button>
      {errors.length > 0 && (
        <div role="alert" className="error">
          {errors.map((m) => <p key={m}>{m}</p>)}
        </div>
      )}
    </form>
  );
}
