import { expect, test } from '@playwright/test';

async function openSearch(page, request, day) {
  const meta = await (await request.get('/api/meta')).json();
  await page.goto('/spaces');
  const form = page.getByRole('form', { name: 'Подбор по бюджету' });
  await form.getByLabel('Дата', { exact: true }).fill(meta.fixtureDates[day]);
  return form;
}

test('Подбор показывает полную цену и меняет результаты при снижении бюджета с 5000 до 2000 ₽', async ({ page, request }) => {
  const form = await openSearch(page, request, 'weekday');
  await form.getByLabel('Длительность, ч').fill('2');
  await form.getByLabel('Участники').fill('2');
  const budget = form.getByLabel('Бюджет, ₽');
  const submit = form.getByRole('button', { name: 'Подобрать помещения' });
  const roomList = page.getByRole('region', { name: 'Помещения', exact: true });
  const cards = roomList.getByRole('article');
  const prices = cards.locator('.price');

  await budget.fill('5000');
  await submit.click();
  await expect(cards).toHaveCount(15);
  await expect(cards.first().getByRole('heading')).toHaveText('Кабинет «Север»');
  await expect(prices).toHaveText([
    ...Array(5).fill(/1\s600 ₽ за бронирование/),
    ...Array(5).fill(/2\s400 ₽ за бронирование/),
    ...Array(5).fill(/5\s000 ₽ за бронирование/),
  ]);

  await budget.fill('2000');
  await submit.click();
  await expect(cards).toHaveCount(5);
  await expect(prices).toHaveText(Array(5).fill(/1\s600 ₽ за бронирование/));
  await expect(roomList.getByRole('heading', { name: /Переговорная|Конференц-зал|Рабочее место/ })).toHaveCount(0);

  await form.getByRole('button', { name: 'Сбросить фильтры' }).click();
  await expect(cards).toHaveCount(20);
  await expect(budget).toHaveValue('5000');
});

test('Подбор учитывает проектор, выходную наценку и скидку, а при превышении бюджета показывает пустой список', async ({ page, request }) => {
  const form = await openSearch(page, request, 'weekend');
  await form.getByLabel('Длительность, ч').fill('4');
  await form.getByLabel('Участники').fill('1');
  await form.getByRole('checkbox', { name: /Проектор/ }).check();
  const budget = form.getByLabel('Бюджет, ₽');
  const submit = form.getByRole('button', { name: 'Подобрать помещения' });
  const cards = page.getByRole('region', { name: 'Помещения', exact: true }).getByRole('article');

  await budget.fill('5684');
  await submit.click();
  await expect(cards).toHaveCount(5);
  await expect(cards.first().getByRole('heading')).toHaveText('Переговорная «Север»');
  await expect(cards.locator('.price')).toHaveText(Array(5).fill(/5\s684 ₽ за бронирование/));

  await budget.fill('5683');
  await submit.click();
  await expect(cards).toHaveCount(0);
  await expect(page.getByText(/По этим параметрам ничего не найдено/)).toBeVisible();
});
