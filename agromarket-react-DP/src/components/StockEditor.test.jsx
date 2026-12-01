// src/components/StockEditor.test.jsx
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../test/server';
import { renderWithProviders } from '../test/utils';
import StockEditor from './StockEditor';

const honey = { id: 1, name: 'Мёд гречишный', price: 3500, category: 'Мёд', unit: 'кг', stock: 0, farmer_id: 7 };

describe('StockEditor', () => {
  test('сохраняет остаток: PUT с числом stock и полями товара', async () => {
    let sent;
    server.use(http.put('*/api/products/:id', async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ ...honey, ...sent });
    }));
    const onSaved = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<StockEditor product={honey} onSaved={onSaved} />);

    const input = screen.getByLabelText(/остаток/i);
    await user.clear(input);
    await user.type(input, '25');
    await user.click(screen.getByRole('button', { name: 'Сохранить остаток' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(sent).toEqual({ name: 'Мёд гречишный', price: 3500, category: 'Мёд', unit: 'кг', stock: 25 });
    expect(onSaved.mock.calls[0][0].stock).toBe(25);
  });

  test('null-поля товара не отправляются', async () => {
    let sent;
    server.use(http.put('*/api/products/:id', async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ ...honey, ...sent });
    }));
    const user = userEvent.setup();
    renderWithProviders(<StockEditor product={{ ...honey, category: null }} />);

    await user.click(screen.getByRole('button', { name: 'Сохранить остаток' }));

    await waitFor(() => expect(sent).toBeDefined());
    expect(sent).not.toHaveProperty('category');
  });

  test('чужой товар (404) — сообщение об ошибке', async () => {
    server.use(http.put('*/api/products/:id', () =>
      HttpResponse.json({ error: 'Товар не найден' }, { status: 404 })));
    const onSaved = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<StockEditor product={honey} onSaved={onSaved} />);

    await user.click(screen.getByRole('button', { name: 'Сохранить остаток' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Товар не найден');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
