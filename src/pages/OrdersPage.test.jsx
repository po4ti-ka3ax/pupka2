// src/pages/OrdersPage.test.jsx — «Мои заказы»: загрузка, пусто, ошибка, отмена (MSW)
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';
import { http, HttpResponse, delay } from 'msw';
import { server } from '../test/server';
import { renderWithProviders } from '../test/utils';
import OrdersPage from './OrdersPage';

const orders = [
  {
    id: 42, status: 'new', total: 8000, address: 'Астана, ул. Женис, 62', created_at: '2026-11-30T10:00:00Z',
    items: [
      { productId: 1, name: 'Мёд гречишный', quantity: 2, price: 3500 },
      { productId: 2, name: 'Картофель молодой', quantity: 4, price: 250 },
    ],
  },
  {
    id: 41, status: 'shipped', total: 3500, address: 'Астана, ул. Кенесары, 1', created_at: '2026-11-29T10:00:00Z',
    items: [{ productId: 1, name: 'Мёд гречишный', quantity: 1, price: 3500 }],
  },
];

function renderOrders(route = '/orders') {
  localStorage.setItem('token', 'test-token');
  return renderWithProviders(
    <Routes>
      <Route path="/orders" element={<OrdersPage />} />
    </Routes>,
    { route },
  );
}

describe('OrdersPage', () => {
  test('сначала загрузка, потом список заказов; ?created=42 — сообщение об оформлении', async () => {
    server.use(http.get('*/api/orders/my', async () => {
      await delay(50);
      return HttpResponse.json(orders);
    }));
    renderOrders('/orders?created=42');

    expect(screen.getByText(/загрузка заказов/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Заказ №42 оформлен');

    expect(await screen.findByRole('heading', { name: 'Заказ №42' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Заказ №41' })).toBeInTheDocument();
    expect(screen.queryByText(/загрузка заказов/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Картофель молодой — 4 шт\./)).toBeInTheDocument();
  });

  test('кнопка «Отменить» есть только у заказа со статусом new', async () => {
    server.use(http.get('*/api/orders/my', () => HttpResponse.json(orders)));
    renderOrders();

    const [newOrder, shippedOrder] = await screen.findAllByTestId('order');
    expect(within(newOrder).getByRole('button', { name: 'Отменить заказ №42' })).toBeInTheDocument();
    expect(within(shippedOrder).queryByRole('button', { name: /отменить/i })).not.toBeInTheDocument();
  });

  test('отмена: POST /api/orders/42/cancel, статус меняется на «Отменён»', async () => {
    let cancelledId;
    server.use(
      http.get('*/api/orders/my', () => HttpResponse.json(orders)),
      http.post('*/api/orders/:id/cancel', ({ params }) => {
        cancelledId = params.id;
        return HttpResponse.json({ id: Number(params.id), status: 'cancelled' });
      }),
    );
    const user = userEvent.setup();
    renderOrders();

    await user.click(await screen.findByRole('button', { name: 'Отменить заказ №42' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Отменить заказ №42' })).not.toBeInTheDocument());
    expect(cancelledId).toBe('42');
    const [first] = screen.getAllByTestId('order');
    expect(first).toHaveTextContent('Статус: Отменён');
  });

  test('сервер не дал отменить (409) — показываем его сообщение', async () => {
    server.use(
      http.get('*/api/orders/my', () => HttpResponse.json(orders)),
      http.post('*/api/orders/:id/cancel', () =>
        HttpResponse.json({ error: 'Заказ уже нельзя отменить' }, { status: 409 })),
    );
    const user = userEvent.setup();
    renderOrders();

    await user.click(await screen.findByRole('button', { name: 'Отменить заказ №42' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Заказ уже нельзя отменить');
  });

  test('заказов нет — сообщение и ссылка в каталог', async () => {
    server.use(http.get('*/api/orders/my', () => HttpResponse.json([])));
    renderOrders();

    expect(await screen.findByText(/заказов пока нет/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /в каталог/i })).toHaveAttribute('href', '/');
  });

  test('ошибка сервера — сообщение об ошибке', async () => {
    server.use(http.get('*/api/orders/my', () => HttpResponse.json({ error: 'boom' }, { status: 500 })));
    renderOrders();

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить заказы');
  });
});
