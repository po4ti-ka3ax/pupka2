// src/orders.js — общее для страниц заказов
export const money = (n) => `${Number(n).toLocaleString('ru-RU')} ₸`;

export const STATUS_LABELS = {
  new: 'Новый',
  confirmed: 'Подтверждён',
  shipped: 'Отправлен',
  cancelled: 'Отменён',
};
