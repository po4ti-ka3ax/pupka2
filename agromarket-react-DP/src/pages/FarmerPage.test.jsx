// src/pages/FarmerPage.test.jsx — страница фермера (MSW, ЛР14)
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../test/server';
import { farmerProfile } from '../test/handlers';
import { renderWithProviders } from '../test/utils';
import FarmerPage from './FarmerPage';

const buyer = { id: 20, name: 'Ерлан', role: 'buyer' };

function loginAs(user) {
  localStorage.setItem('token', 'test-token');
  localStorage.setItem('user', JSON.stringify(user));
  server.use(http.get('*/api/auth/me', () => HttpResponse.json(user)));
}

const renderPage = (id = 7) =>
  renderWithProviders(
    <Routes><Route path="/farmers/:id" element={<FarmerPage />} /></Routes>,
    { route: `/farmers/${id}` },
  );

describe('FarmerPage', () => {
  test('показывает профиль, категории фермера, его товары и отзывы', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Айгерим' })).toBeInTheDocument();
    expect(screen.getByText('Пасека в Бурабае с 1998 года')).toBeInTheDocument();
    expect(screen.getByLabelText('Рейтинг 4.5 из 5, отзывов: 2')).toBeInTheDocument();

    const categories = screen.getByRole('group', { name: 'Категории фермера' });
    expect(within(categories).getByRole('button', { name: 'Мёд (1)' })).toBeInTheDocument();
    expect(within(categories).getByRole('button', { name: 'Овощи (1)' })).toBeInTheDocument();

    expect(await screen.findAllByTestId('product-card')).toHaveLength(2);
    expect(screen.getAllByTestId('review')).toHaveLength(2);
    expect(screen.getByText('Отличный мёд!')).toBeInTheDocument();
  });

  test('клик по категории запрашивает ?category= и показывает только её товары', async () => {
    const urls = [];
    server.events.on('request:start', ({ request }) => urls.push(request.url));
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId('product-card');

    await user.click(screen.getByRole('button', { name: 'Мёд (1)' }));

    expect(await screen.findByRole('button', { name: 'Мёд (1)' })).toHaveAttribute('aria-pressed', 'true');
    await vi.waitFor(() => expect(screen.getAllByTestId('product-card')).toHaveLength(1));
    expect(screen.getByRole('link', { name: 'Мёд гречишный' })).toBeInTheDocument();
    expect(urls.some((u) => decodeURIComponent(u).includes('/farmers/7/products?category=Мёд'))).toBe(true);
    server.events.removeAllListeners();
  });

  test('фермер не найден (404) — понятное сообщение', async () => {
    server.use(http.get('*/api/farmers/:id', () => HttpResponse.json({ error: 'Фермер не найден' }, { status: 404 })));
    renderPage(999);
    expect(await screen.findByRole('alert')).toHaveTextContent('Фермер не найден');
  });

  test('ошибка сервера — сообщение, а не пустая страница', async () => {
    server.use(http.get('*/api/farmers/:id/reviews', () => HttpResponse.json({ error: 'boom' }, { status: 500 })));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить страницу фермера');
  });

  test('пусто: нет товаров и отзывов; пока грузится — «Загрузка...»', async () => {
    server.use(
      http.get('*/api/farmers/:id', () => HttpResponse.json({ ...farmerProfile, categories: [], rating: null, reviewsCount: 0 })),
      http.get('*/api/farmers/:id/products', () => HttpResponse.json([])),
      http.get('*/api/farmers/:id/reviews', () => HttpResponse.json([])),
    );
    renderPage();
    expect(screen.getByText('Загрузка...')).toBeInTheDocument();
    expect(await screen.findByText('Фермер пока ничего не продаёт')).toBeInTheDocument();
    expect(await screen.findByText('Товаров пока нет')).toBeInTheDocument();
    expect(screen.getByText('Отзывов пока нет')).toBeInTheDocument();
    expect(screen.getByText('Оценок пока нет')).toBeInTheDocument();
  });

  test('гость не видит формы отзыва, покупатель — видит', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Айгерим' });
    expect(screen.queryByRole('button', { name: 'Оставить отзыв' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Войдите' })).toBeInTheDocument();
  });

  test('покупатель оставляет отзыв — он появляется сверху, рейтинг пересчитан', async () => {
    loginAs(buyer);
    // сервер кладёт в buyerId автора из токена — подставляем id вошедшего покупателя
    server.use(http.post('*/api/farmers/:id/reviews', async ({ request }) => {
      const { rating, text } = await request.json();
      return HttpResponse.json({ id: 12, rating, text, created_at: '2026-12-04T10:00:00Z', buyerId: buyer.id }, { status: 201 });
    }));
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(await screen.findByLabelText('Оценка'), '3');
    await user.type(screen.getByLabelText('Отзыв'), 'Картофель мелковат');
    await user.click(screen.getByRole('button', { name: 'Оставить отзыв' }));

    await vi.waitFor(() => expect(screen.getAllByTestId('review')).toHaveLength(3));
    const first = screen.getAllByTestId('review')[0];
    expect(within(first).getByText('Ерлан')).toBeInTheDocument();
    expect(within(first).getByText('Картофель мелковат')).toBeInTheDocument();
    expect(screen.getByLabelText('Рейтинг 4 из 5, отзывов: 3')).toBeInTheDocument(); // (5+4+3)/3
    // второй отзыв тому же фермеру оставить нельзя — формы больше нет
    expect(screen.queryByRole('button', { name: 'Оставить отзыв' })).not.toBeInTheDocument();
  });
});
