import { expect, test } from '@playwright/test';

async function fixture(request) {
  return (await (await request.get('/api/meta')).json()).fixtureDates;
}

async function reachServices(page, date, start = '9') {
  await page.goto('/booking/2/1');
  await page.getByRole('button', { name: 'Продолжить' }).click();
  await page.getByLabel('Дата', { exact: true }).fill(date);
  await page.getByLabel('Начало (час)').fill(start);
  await page.getByLabel('Продолжительность (ч)').fill('2');
  await page.getByLabel('Количество участников').fill('2');
  await page.getByRole('button', { name: 'Продолжить' }).click();
}

test('Восстанавливает время и проектор после F5 на шаге услуг', async ({ page, request }) => {
  const { weekday } = await fixture(request);
  await reachServices(page, weekday);
  await page.getByRole('checkbox', { name: /Проектор/ }).check();
  await expect(page.locator('#total')).toHaveText(/2\s900/);
  await page.reload();
  await expect(page).toHaveURL(/\/booking\/2\/3$/);
  await expect(page.getByRole('checkbox', { name: /Проектор/ })).toBeChecked();
  await expect(page.locator('#total')).toHaveText(/2\s900/);
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page.getByLabel('Дата', { exact: true })).toHaveValue(weekday);
  await expect(page.getByLabel('Продолжительность (ч)')).toHaveValue('2');
  await expect(page.getByLabel('Количество участников')).toHaveValue('2');
});

test('Прямой вход на проверку и время 19:00–21:00 блокируются', async ({ page, request }) => {
  const { weekday } = await fixture(request);
  await page.goto('/booking/2/4');
  await expect(page).toHaveURL(/\/booking\/2\/1$/);
  await page.getByRole('button', { name: 'Продолжить' }).click();
  await page.getByLabel('Дата', { exact: true }).fill(weekday);
  await page.getByLabel('Начало (час)').fill('19');
  await page.getByLabel('Продолжительность (ч)').fill('2');
  await page.getByRole('button', { name: 'Продолжить' }).click();
  await expect(page).toHaveURL(/\/booking\/2\/2$/);
  await expect(page.getByLabel('Продолжительность (ч)')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Продолжительность (ч)')).toBeFocused();
  await expect(page.getByText('Бронирование должно закончиться к 20:00.')).toBeVisible();
});

test('После 409 предлагает свободное время, отправляет и показывает бронь в истории', async ({ page, request }) => {
  const { weekday } = await fixture(request);
  await reachServices(page, weekday, '12');
  await page.getByRole('checkbox', { name: /Проектор/ }).check();
  await page.getByRole('button', { name: 'Продолжить' }).click();

  const conflict = page.waitForResponse(response => response.url().endsWith('/api/bookings') && response.status() === 409);
  await page.getByRole('button', { name: 'Подтвердить' }).click();
  await conflict;
  await expect(page).toHaveURL(/\/booking\/2\/2$/);
  await expect(page.getByRole('alert')).toHaveText(/уже занято/);
  await expect(page.getByLabel('Дата', { exact: true })).toHaveValue(weekday);
  await expect(page.getByLabel('Начало (час)')).toHaveValue('12');
  await page.getByRole('button', { name: 'Выбрать 09:00–11:00' }).click();
  await page.getByRole('button', { name: 'Продолжить' }).click();
  await expect(page.getByRole('checkbox', { name: /Проектор/ })).toBeChecked();
  await page.getByRole('button', { name: 'Продолжить' }).click();

  const created = page.waitForResponse(response => response.url().endsWith('/api/bookings') && response.status() === 201);
  await page.getByRole('button', { name: 'Подтвердить' }).click();
  const record = await (await created).json();
  await expect(page).toHaveURL(`/confirmation/${record.id}`);
  await expect(page.getByRole('heading', { name: 'Бронирование оформлено' })).toBeVisible();
  expect(record.total).toBe(2900);
  expect(await page.evaluate(() => localStorage.getItem('spacebook:draft:v1'))).toBeNull();
  await page.reload();
  await expect(page.getByText(`Бронь № ${record.id}`, { exact: false })).toBeVisible();
  await page.goto('/my-bookings');
  await expect(page.getByRole('heading', { name: `Бронь № ${record.id}` })).toBeVisible();
  await expect(page.locator('#bookings-list article')).toHaveCount(1);
});
