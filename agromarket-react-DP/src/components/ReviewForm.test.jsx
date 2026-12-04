// src/components/ReviewForm.test.jsx — форма отзыва о фермере (MSW, ЛР14)
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { server } from '../test/server';
import { renderWithProviders } from '../test/utils';
import ReviewForm from './ReviewForm';

describe('ReviewForm', () => {
  test('успех: на сервер уходят только rating и text, вызывается onCreated', async () => {
    let sent;
    server.use(http.post('*/api/farmers/7/reviews', async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ id: 1, ...sent, buyerId: 8 }, { status: 201 });
    }));
    const onCreated = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm farmerId={7} onCreated={onCreated} />);

    await user.selectOptions(screen.getByLabelText('Оценка'), '4');
    await user.type(screen.getByLabelText('Отзыв'), 'Свежие овощи');
    await user.click(screen.getByRole('button', { name: 'Оставить отзыв' }));

    await vi.waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(sent).toEqual({ rating: 4, text: 'Свежие овощи' }); // ни buyerId, ни farmerId — их решает сервер
    expect(onCreated.mock.calls[0][0]).toMatchObject({ id: 1, rating: 4 });
    expect(screen.getByLabelText('Отзыв')).toHaveValue('');
  });

  test('403 «не покупал» — сообщение сервера в role="alert"', async () => {
    server.use(http.post('*/api/farmers/:id/reviews', () => HttpResponse.json(
      { error: 'Отзыв может оставить только покупатель, заказывавший товары этого фермера' }, { status: 403 })));
    const onCreated = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm farmerId={7} onCreated={onCreated} />);

    await user.click(screen.getByRole('button', { name: 'Оставить отзыв' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/только покупатель/);
    expect(onCreated).not.toHaveBeenCalled();
  });

  test('400 с details — показываются сообщения полей', async () => {
    server.use(http.post('*/api/farmers/:id/reviews', () => HttpResponse.json(
      { error: 'Ошибка валидации', details: [{ field: 'text', message: 'Отзыв — не длиннее 1000 символов' }] },
      { status: 400 })));
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm farmerId={7} />);

    await user.click(screen.getByRole('button', { name: 'Оставить отзыв' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Отзыв — не длиннее 1000 символов');
  });

  test('пока запрос идёт, кнопка неактивна — двойной клик не создаст два отзыва', async () => {
    let calls = 0;
    server.use(http.post('*/api/farmers/:id/reviews', async () => {
      calls += 1;
      await delay(100);
      return HttpResponse.json({ id: 1, rating: 5, text: '' }, { status: 201 });
    }));
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm farmerId={7} />);

    await user.click(screen.getByRole('button', { name: 'Оставить отзыв' }));
    expect(screen.getByRole('button', { name: 'Отправляем…' })).toBeDisabled();
    await screen.findByRole('button', { name: 'Оставить отзыв' });
    expect(calls).toBe(1);
  });
});
