import { http, HttpResponse } from 'msw';

export const products = [
  { id: 1, name: 'Мёд гречишный', price: 3500, category: 'Мёд' },
  { id: 2, name: 'Картофель молодой', price: 250, category: 'Овощи' },
];

export const farmer = { id: 7, name: 'Айгерим', email: 'farmer@agro.kz', role: 'farmer' };

// '*' в начале — подходит любой адрес API (localhost:3000, Render ...)
export const handlers = [
  http.get('*/api/products', () => HttpResponse.json(products)),

  http.post('*/api/products', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ id: 100, ...body }, { status: 201 });
  }),

  http.post('*/api/auth/login', async ({ request }) => {
    const { email, password } = await request.json();
    if (password === 'secret123') {
      return HttpResponse.json({ token: 'test-token', user: { ...farmer, email } });
    }
    return HttpResponse.json({ error: 'Неверный e-mail или пароль' }, { status: 401 });
  }),

  http.post('*/api/auth/register', async ({ request }) => {
    const { name, email } = await request.json();
    return HttpResponse.json(
      { token: 'new-token', user: { id: 8, name, email, role: 'buyer' } },
      { status: 201 },
    );
  }),

  http.get('*/api/auth/me', () => HttpResponse.json(farmer)),
];

// ===== ЛР14: страница фермера — успешные ответы ровно по API-контракту =====
export const farmerProfile = {
  id: 7, name: 'Айгерим', bio: 'Пасека в Бурабае с 1998 года', region: 'Акмолинская обл.',
  created_at: '2026-09-01T10:00:00Z', rating: 4.5, reviewsCount: 2,
  categories: [{ name: 'Мёд', count: 1 }, { name: 'Овощи', count: 1 }],
};

export const farmerProducts = [
  { id: 1, name: 'Мёд гречишный', price: 3500, category: 'Мёд', unit: 'кг', stock: 10, farmer_id: 7 },
  { id: 2, name: 'Картофель молодой', price: 250, category: 'Овощи', unit: 'кг', stock: 1, farmer_id: 7 },
];

export const farmerReviews = [
  { id: 11, rating: 5, text: 'Отличный мёд!', created_at: '2026-11-30T10:00:00Z', buyerId: 8, buyerName: 'Данияр' },
  { id: 10, rating: 4, text: '', created_at: '2026-11-20T10:00:00Z', buyerId: 9, buyerName: 'Асель' },
];

handlers.push(
  http.get('*/api/farmers', () => HttpResponse.json([
    { id: 7, name: 'Айгерим', region: 'Акмолинская обл.', productsCount: 2, rating: 4.5, reviewsCount: 2 },
    { id: 12, name: 'Болат', region: null, productsCount: 0, rating: null, reviewsCount: 0 },
  ])),
  http.get('*/api/farmers/:id', () => HttpResponse.json(farmerProfile)),
  http.get('*/api/farmers/:id/products', ({ request }) => {
    const category = new URL(request.url).searchParams.get('category');
    return HttpResponse.json(category ? farmerProducts.filter((p) => p.category === category) : farmerProducts);
  }),
  http.get('*/api/farmers/:id/reviews', () => HttpResponse.json(farmerReviews)),
  http.post('*/api/farmers/:id/reviews', async ({ request }) => {
    const { rating, text = '' } = await request.json();
    return HttpResponse.json(
      { id: 12, rating, text, created_at: '2026-12-04T10:00:00Z', buyerId: 8 },
      { status: 201 },
    );
  }),
);
