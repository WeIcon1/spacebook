import { findSpacesWithinBudget } from '../domain/budget.js';
import { isCalendarDate } from '../domain/validation.js';
import { element, money, roomTypes } from './content.js';
import { card } from './templates.js';

function spaceCard(room, total) {
  const item = card();
  if (total !== undefined) item.classList.add('budget-match');
  item.querySelector('.thumb').textContent = roomTypes[room.type];
  item.querySelector('h2').textContent = room.name;
  const caption = item.querySelector('.muted');
  const hourly = `${money(room.hourlyRate)} / час`;
  caption.textContent = total === undefined
    ? `До ${room.capacity} чел.` : `До ${room.capacity} чел. · ${hourly}`;
  const price = item.querySelector('.price');
  price.textContent = total === undefined ? hourly : `${money(total)} за бронирование`;
  const link = item.querySelector('a');
  link.href = `/spaces/${room.id}`;
  link.setAttribute('aria-label', `Подробнее: ${room.name}`);
  return item;
}

export function renderCatalog(app, { spaces, services, tariffs, today }) {
  const form = app.querySelector('#budget-form');
  const { budget, date, hours, people } = form.elements;
  const options = form.querySelector('#budget-services');
  const count = app.querySelector('#catalog-count');
  const empty = app.querySelector('#catalog-empty');
  const list = app.querySelector('#space-list');

  date.min = today;
  date.defaultValue = today;
  date.addEventListener('input', () => date.setCustomValidity(''));
  hours.min = tariffs.minHours;
  hours.max = tariffs.maxHours;

  for (const service of services) {
    const label = element('label', '', 'check');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'service';
    input.value = service.id;
    label.append(input, document.createTextNode(`${service.name} (+${money(service.price)})`));
    options.append(label);
  }

  function showAll() {
    count.textContent = `Всего помещений: ${spaces.length}`;
    empty.hidden = true;
    list.replaceChildren(...spaces.map(room => spaceCard(room)));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!isCalendarDate(date.value)) {
      date.setCustomValidity('Укажите дату в пределах календаря.');
      date.reportValidity();
      return;
    }

    const criteria = {
      budget: budget.valueAsNumber,
      date: date.value,
      hours: hours.valueAsNumber,
      people: people.valueAsNumber,
      serviceIds: new FormData(form).getAll('service'),
    };
    const matches = findSpacesWithinBudget(spaces, criteria, services, tariffs);
    count.textContent = `Подходящих помещений: ${matches.length}`;
    empty.hidden = matches.length > 0;
    list.replaceChildren(...matches.map(({ room, total }) => spaceCard(room, total)));
  });

  form.addEventListener('reset', () => {
    date.setCustomValidity('');
    showAll();
  });
  showAll();
}
