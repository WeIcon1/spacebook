import { startRouter } from './router.js';
import { api } from './services/api.js';
import { renderBooking } from './views/booking.js';
import { bookingDetails, element, money, roomTypes } from './views/content.js';
import * as view from './views/templates.js';

const app = document.querySelector('#app');

function show(template, title) {
  app.innerHTML = template;
  document.title = `${title} | SpaceBook`;
  const heading = app.querySelector('h1') ?? app;
  heading.tabIndex = -1;
  heading.focus();
  window.scrollTo(0, 0);
}

function showError(error, route, context) {
  if (error.status === 404) {
    show(view.notFound, 'Страница не найдена');
    return;
  }
  show('<section class="panel"><h1>Не удалось загрузить страницу</h1><p role="alert"></p><button>Повторить</button></section>', 'Ошибка загрузки');
  app.querySelector('p').textContent = error.status
    ? error.message : 'Проверьте подключение и повторите попытку.';
  app.querySelector('button').onclick = () => render(route, context);
}

async function render(route, context) {
  const { name, id } = route;
  if (name === 'home') return show(view.home, 'Бронирование помещений');
  if (name === 'notFound') return show(view.notFound, 'Страница не найдена');

  app.innerHTML = '<p role="status">Загрузка…</p>';
  try {
    if (name === 'catalog') {
      const spaces = await api.spaces();
      if (!context.isCurrent()) return;
      show(view.catalog, 'Каталог помещений');
      app.querySelector('#catalog-count').textContent = `Всего помещений: ${spaces.length}`;
      const cards = spaces.map(room => {
        const card = view.card();
        card.querySelector('.thumb').textContent = roomTypes[room.type];
        card.querySelector('h2').textContent = room.name;
        card.querySelector('.muted').textContent = `До ${room.capacity} чел.`;
        card.querySelector('.price').textContent = `${money(room.hourlyRate)} / час`;
        const link = card.querySelector('a');
        link.href = `/spaces/${room.id}`;
        link.setAttribute('aria-label', `Подробнее: ${room.name}`);
        return card;
      });
      app.querySelector('#space-list').replaceChildren(...cards);
    }
    if (name === 'detail') {
      const [room, services] = await Promise.all([api.space(id), api.services()]);
      if (!context.isCurrent()) return;
      show(view.detail, room.name);
      app.querySelector('.thumb').textContent = roomTypes[room.type];
      app.querySelector('#space-name').textContent = room.name;
      app.querySelector('#space-description').textContent = room.description;
      app.querySelector('#space-capacity').textContent = `Вместимость: до ${room.capacity} чел.`;
      const names = services.filter(service => room.services.includes(service.id)).map(service => service.name);
      app.querySelector('#space-services').textContent = names.length
        ? `Доступные услуги: ${names.join(', ')}` : 'Без дополнительных услуг';
      app.querySelector('#space-rate').textContent = `${money(room.hourlyRate)} / час`;
      app.querySelector('#start-booking').href = `/booking/${id}/1`;
    }
    if (name === 'booking') await renderBooking(app, show, route, context);
    if (name === 'confirmation') {
      const record = await api.booking(id);
      const [room, services] = await Promise.all([api.space(record.spaceId), api.services()]);
      if (!context.isCurrent()) return;
      show(view.confirmation, `Бронь № ${id}`);
      app.querySelector('#booking-result').append(
        element('p', `Бронь № ${record.id} · ${money(record.total)}`, 'price'),
        ...bookingDetails(record, room, services),
      );
    }
    if (name === 'history') {
      const [records, rooms, services] = await Promise.all([api.bookings(), api.spaces(), api.services()]);
      if (!context.isCurrent()) return;
      show(view.history, 'Мои бронирования');
      const list = app.querySelector('#bookings-list');
      for (const record of records.filter(item => item.seed === false).reverse()) {
        const room = rooms.find(item => item.id === record.spaceId);
        const card = element('article', '', 'space-card');
        const link = element('a', `Открыть бронь № ${record.id}`);
        link.href = `/confirmation/${record.id}`;
        link.setAttribute('data-route', '');
        card.append(element('h2', `Бронь № ${record.id}`), ...bookingDetails(record, room, services),
          element('p', money(record.total), 'price'), link);
        list.append(card);
      }
      if (!list.childElementCount) list.append(element('p', 'Здесь появятся оформленные бронирования.'));
    }
  } catch (error) {
    if (context.isCurrent()) showError(error, route, context);
  }
}

startRouter(render);
