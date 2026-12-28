export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

export function validateStep(step, draft, room, { today, tariffs }) {
  const errors = {};
  if (step === 1 && (!room || draft.spaceId !== room.id)) {
    errors.spaceId = 'Выберите помещение.';
  }
  if (step === 2) {
    const { date, startHour, hours, people } = draft;
    const { openHour, closeHour, minHours, maxHours } = tariffs;
    if (!isCalendarDate(date) || date < today) errors.date = 'Укажите дату не раньше сегодняшней.';
    if (!Number.isInteger(startHour) || startHour < openHour || startHour >= closeHour) {
      errors.startHour = `Введите целый час от ${openHour} до ${closeHour - 1}.`;
    }
    if (!Number.isInteger(hours) || hours < minHours || hours > maxHours) {
      errors.hours = `Введите целое число от ${minHours} до ${maxHours}.`;
    } else if (!errors.startHour && startHour + hours > closeHour) {
      errors.hours = `Бронирование должно закончиться к ${closeHour}:00.`;
    }
    if (!room || !Number.isInteger(people) || people < 1 || people > room.capacity) {
      errors.people = room ? `Введите число участников от 1 до ${room.capacity}.` : 'Выберите помещение.';
    }
  }
  if (step === 3 && (!Array.isArray(draft.serviceIds) ||
      new Set(draft.serviceIds).size !== draft.serviceIds.length ||
      draft.serviceIds.some(id => !room?.services.includes(id)))) {
    errors.serviceIds = 'Выберите доступные услуги без повторов.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function firstIncompleteStep(draft, room, rules) {
  return [1, 2, 3].find(step => !validateStep(step, draft, room, rules).valid);
}

export function firstAvailableHour(bookings, hours, { openHour, closeHour }) {
  for (let start = openHour; start + hours <= closeHour; start++) {
    if (bookings.every(b => start >= b.startHour + b.hours || b.startHour >= start + hours)) {
      return start;
    }
  }
  return null;
}
