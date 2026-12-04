// src/pages/FarmersPage.test.jsx — список фермеров (MSW, ЛР14)
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/server';
import { renderWithProviders } from '../test/utils';
import FarmersPage from './FarmersPage';

describe('FarmersPage', () => {
  test('список фермеров со ссылками на их страницы', async () => {
    renderWithProviders(<FarmersPage />);
    expect(screen.getByText('Загрузка фермеров...')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Айгерим' })).toHaveAttribute('href', '/farmers/7');
    expect(screen.getAllByTestId('farmer-card')).toHaveLength(2);
    expect(screen.getByText('Оценок пока нет')).toBeInTheDocument(); // у Болата отзывов нет
  });

  test('фермеров нет — сообщение', async () => {
    server.use(http.get('*/api/farmers', () => HttpResponse.json([])));
    renderWithProviders(<FarmersPage />);
    expect(await screen.findByText('Фермеров пока нет')).toBeInTheDocument();
  });

  test('ошибка сервера — role="alert"', async () => {
    server.use(http.get('*/api/farmers', () => HttpResponse.json({ error: 'boom' }, { status: 500 })));
    renderWithProviders(<FarmersPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить фермеров');
  });
});
