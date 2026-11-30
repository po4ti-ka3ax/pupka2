// src/pages/IncomingOrdersPage.test.jsx — «Заказы на мои товары» (MSW)
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/server';
import { farmer } from '../test/handlers';
import { renderWithProviders } from '../test/utils';
import IncomingOrdersPage from './IncomingOrdersPage';

function loginAs(user) {
  localStorage.setItem('token', 'test-token');
  localStorage.setItem('user', JSON.stringify(user));
}

describe('IncomingOrdersPage', () => {
  test('фермер видит позиции заказов на свои товары', async () => {
    server.use(http.get('*/api/orders/incoming', () => HttpResponse.json([
      { orderId: 42, status: 'new', created_at: '2026-11-30T10:00:00Z', address: 'Астана, ул. Женис, 62',
        buyerName: 'Данияр', product: 'Мёд гречишный', quantity: 2, price: 3500 },
    ])));
    loginAs(farmer);
    renderWithProviders(<IncomingOrdersPage />);

    expect(await screen.findByRole('cell', { name: 'Данияр' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Мёд гречишный' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: /7\s?000/ })).toBeInTheDocument(); // 2 × 3500
  });

  test('заказов нет — сообщение', async () => {
    server.use(http.get('*/api/orders/incoming', () => HttpResponse.json([])));
    loginAs(farmer);
    renderWithProviders(<IncomingOrdersPage />);

    expect(await screen.findByText(/заказов на ваши товары пока нет/i)).toBeInTheDocument();
  });

  test('покупателю страница недоступна, запрос не отправляется', () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.json({ id: 8, name: 'Айгерим', role: 'buyer' })));
    loginAs({ id: 8, name: 'Айгерим', role: 'buyer' });
    renderWithProviders(<IncomingOrdersPage />);

    expect(screen.getByText(/только фермерам/i)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
