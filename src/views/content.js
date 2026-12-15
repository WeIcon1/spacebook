const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const day = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

export const money = value => `${number.format(value)} ₽`;
export const time = hour => `${String(hour).padStart(2, '0')}:00`;
export const interval = ({ startHour, hours }) => `${time(startHour)}–${time(startHour + hours)}`;
export const dateLabel = value => day.format(new Date(value + 'T12:00:00Z'));
export const roomTypes = { desk: 'Рабочее место', meeting: 'Переговорная', office: 'Кабинет', hall: 'Конференц-зал' };

export function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

export function bookingDetails(booking, room, services) {
  const selected = services.filter(service => booking.serviceIds.includes(service.id));
  const names = selected.map(service => `${service.name} (${money(service.price)})`).join(', ');
  return [
    element('p', room.name),
    element('p', `${dateLabel(booking.date)}, ${interval(booking)}`),
    element('p', `Участников: ${booking.people}`),
    element('p', names ? `Услуги: ${names}` : 'Без дополнительных услуг'),
  ];
}
