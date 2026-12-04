import { test, expect } from '@playwright/test';

// @smoke — только чтение: можно запускать и против продакшена (ЛР14)
test('@smoke из каталога фермеров открывается страница фермера с категориями и отзывами', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Фермеры' }).click();
  await expect(page).toHaveURL(/\/farmers$/);
  await expect(page.getByRole('heading', { name: 'Фермеры' })).toBeVisible();

  const first = page.getByTestId('farmer-card').first();
  const link = first.getByRole('link');
  const name = await link.innerText();
  await link.click();

  await expect(page).toHaveURL(/\/farmers\/\d+$/);
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Категории' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Отзывы' })).toBeVisible();
});
