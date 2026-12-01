// src/components/Header.test.jsx — ссылки на заказы зависят от роли
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/server';
import { farmer } from '../test/handlers';
import { renderWithProviders } from '../test/utils';
import Header from './Header';

const buyer = { id: 8, name: 'Данияр', role: 'buyer' };

function loginAs(user) {
  localStorage.setItem('token', 'test-token');
  localStorage.setItem('user', JSON.stringify(user));
  server.use(http.get('*/api/auth/me', () => HttpResponse.json(user)));
}

describe('Header', () => {
  test('фермер видит ссылку «Заказы на мои товары»', () => {
    loginAs(farmer);
    renderWithProviders(<Header />);
    expect(screen.getByRole('link', { name: 'Заказы на мои товары' })).toHaveAttribute('href', '/farmer/orders');
    expect(screen.getByRole('link', { name: 'Мои заказы' })).toHaveAttribute('href', '/orders');
  });

  test('покупателю ссылка на заказы фермера не показывается', () => {
    loginAs(buyer);
    renderWithProviders(<Header />);
    expect(screen.getByRole('link', { name: 'Мои заказы' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Заказы на мои товары' })).not.toBeInTheDocument();
  });

  test('гость не видит ссылок на заказы, но видит корзину', () => {
    renderWithProviders(<Header />);
    expect(screen.queryByRole('link', { name: /заказ/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Корзина (0)' })).toBeInTheDocument();
  });
});
